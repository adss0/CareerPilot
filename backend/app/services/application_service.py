from sqlmodel import Session

from app.core.errors import BadRequestError, NotFoundError
from app.models import Application, ApplicationStatus, CvDocument, StatusHistory
from app.models.tables import utcnow
from app.repositories.application_repository import ApplicationRepository
from app.repositories.letter_repository import LetterRepository
from app.schemas.application import (
    ApplicationCreate,
    ApplicationRead,
    ApplicationUpdate,
    BulkApplicationAction,
    BulkApplicationResult,
    DuplicateJob,
    Stage,
    TrackerSummary,
)
from app.schemas.people import Person
from app.services import people as people_service
from app.services.excel_export import build_applications_workbook
from app.services.recycle_bin import RecycleBin
from app.services.sponsorship import detect_sponsorship
from app.services.tracker import (
    GROUPS,
    due_label,
    due_order,
    next_step,
    quiet_days,
    tracker_summary,
)

# Fields that may be cleared with null; null for any other field is ignored.
NULLABLE_FIELDS = {
    "contact_email",
    "applied_at",
    "last_contact_at",
    "follow_up_at",
    "interview_at",
    "cv_id",
}


def _same(text: str) -> str:
    """Company and role names compared without case or extra spaces."""
    return " ".join(text.casefold().split())


def _same_link(url: str) -> str:
    return url.strip().casefold().split("#")[0].rstrip("/")


class ApplicationService:
    def __init__(self, session: Session):
        self.session = session
        self.repo = ApplicationRepository(session)

    def search(self, *, group: str | None = None, **filters) -> tuple[list[Application], int]:
        """`group` is one of the totals above the tracker (applied, interviews...)."""
        by_due = filters.get("sort") == "due"  # worked out from the dates, not a column
        if not group and not by_due:
            return self.repo.search(**filters)
        limit, offset = filters.pop("limit", 50), filters.pop("offset", 0)
        if by_due:
            filters["sort"] = "created_at"
        matching, _ = self.repo.search(**filters, limit=100_000, offset=0)
        if group:
            matching = [a for a in matching if GROUPS[group](a)]
        if by_due:
            matching.sort(key=due_order)
        return matching[offset : offset + limit], len(matching)

    def duplicates(self, company: str, role: str, job_url: str) -> list[DuplicateJob]:
        """Jobs already in the tracker with the same link, or the same company and role."""
        link, name = _same_link(job_url), (_same(company), _same(role))
        found = []
        for job in self.repo.all():
            same_link = bool(link) and _same_link(job.job_url) == link
            if same_link or (all(name) and (_same(job.company), _same(job.role)) == name):
                found.append(
                    DuplicateJob(
                        id=job.id,
                        company=job.company,
                        role=job.role,
                        status=job.status,
                        same_link=same_link,
                    )
                )
        return found

    def to_read(self, applications: list[Application]) -> list[ApplicationRead]:
        """Read models including each application's letter count and match score."""
        summaries = LetterRepository(self.session).summaries([a.id for a in applications])
        reads = []
        for application in applications:
            count, score = summaries.get(application.id, (0, None))
            read = ApplicationRead.model_validate(application)
            due = due_label(application)
            reads.append(
                read.model_copy(
                    update={
                        "letter_count": count,
                        "match_score": score,
                        "next_step": next_step(application),
                        "due_label": due[0],
                        "due_level": due[1],
                        "quiet_days": quiet_days(application),
                    }
                )
            )
        return reads

    def export_workbook(self, *, status: ApplicationStatus | None = None) -> bytes:
        return build_applications_workbook(self.repo.all(status=status))

    def get(self, application_id: int) -> Application:
        application = self.repo.get(application_id)
        if application is None:
            raise NotFoundError("Application", application_id)
        return application

    def create(self, data: ApplicationCreate) -> Application:
        values = data.model_dump()
        values["contact_email"] = values["contact_email"] or ""
        values["stages"] = [stage.model_dump(mode="json") for stage in data.stages]
        values["people"] = [person.model_dump(mode="json") for person in data.people]
        values["sponsorship"] = data.sponsorship or detect_sponsorship(data.job_description)
        self._check_cv(values["cv_id"])
        application = self.repo.add(Application(**values))
        self._record_status(application, None, application.status)
        if application.status == ApplicationStatus.SENT and application.applied_at is None:
            application.applied_at = utcnow()
        self.session.commit()
        self.session.refresh(application)
        return application

    def update(self, application_id: int, data: ApplicationUpdate) -> Application:
        application = self.get(application_id)
        changes = {
            field: value
            for field, value in data.model_dump(exclude_unset=True).items()
            if value is not None or field in NULLABLE_FIELDS
        }
        if "contact_email" in changes:
            changes["contact_email"] = changes["contact_email"] or ""
        if "stages" in changes:
            changes["stages"] = [
                Stage.model_validate(s).model_dump(mode="json") for s in changes["stages"]
            ]
        if "people" in changes:
            changes["people"] = [
                Person.model_validate(p).model_dump(mode="json") for p in changes["people"]
            ]
        if "cv_id" in changes:
            self._check_cv(changes["cv_id"])

        # A new job ad may say what the old one didn't (the user's own choice is kept).
        if (
            "job_description" in changes
            and "sponsorship" not in changes
            and application.sponsorship == "unsure"
        ):
            changes["sponsorship"] = detect_sponsorship(changes["job_description"])

        old_status = application.status
        for field, value in changes.items():
            setattr(application, field, value)

        if application.status != old_status:
            self._record_status(application, old_status, application.status)
            if application.status == ApplicationStatus.SENT and application.applied_at is None:
                application.applied_at = utcnow()

        application.updated_at = utcnow()
        self.session.commit()
        self.session.refresh(application)
        return application

    def answer_person(
        self, application_id: int, person_id: str, answer: people_service.Answer
    ) -> Application:
        """Your answer to a LinkedIn reminder, e.g. "yes, she accepted"."""
        everyone = people_service.people(self.get(application_id))
        if not any(p.id == person_id for p in everyone):
            raise NotFoundError("Person", person_id)
        changed = [people_service.answered(p, answer) if p.id == person_id else p for p in everyone]
        return self.update(application_id, ApplicationUpdate(people=changed))

    def bulk(self, data: BulkApplicationAction) -> BulkApplicationResult:
        affected, missing = 0, []
        for application_id in dict.fromkeys(data.application_ids):
            try:
                if data.action == "delete":
                    self.delete(application_id)
                else:
                    self.update(application_id, ApplicationUpdate(status=data.status))
                affected += 1
            except NotFoundError:
                missing.append(application_id)
        return BulkApplicationResult(affected=affected, missing=missing)

    def delete(self, application_id: int) -> None:
        """Moves the job to the recycle bin (kept for 30 days)."""
        RecycleBin(self.session).throw_away(self.get(application_id))
        self.session.commit()

    def delete_all(self) -> int:
        bin_ = RecycleBin(self.session)
        applications = self.repo.all()
        for application in applications:
            bin_.throw_away(application)
        self.session.commit()
        return len(applications)

    def _check_cv(self, cv_id: int | None) -> None:
        if cv_id is not None and self.session.get(CvDocument, cv_id) is None:
            raise BadRequestError(f"CV {cv_id} not found.")

    def history(self, application_id: int) -> list[StatusHistory]:
        self.get(application_id)
        return self.repo.history(application_id)

    def _record_status(
        self,
        application: Application,
        old: ApplicationStatus | None,
        new: ApplicationStatus,
    ) -> None:
        self.repo.add_history(
            StatusHistory(application_id=application.id, from_status=old, to_status=new)
        )

    def tracker_summary(self) -> TrackerSummary:
        return tracker_summary(self.repo.all())
