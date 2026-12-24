"""The tracker's "Next step" column, its due dates, and the totals above it.

Interview stages (online test, video interview, assessment centre...) drive most of it: the
next upcoming stage is what you do next, and its date is what's due.
"""

from collections.abc import Callable
from datetime import date

from app.models import Application, ApplicationStatus
from app.schemas.application import STAGE_LABELS, DueItem, Stage, TrackerSummary
from app.services.import_service import parse_day

NOT_APPLIED = {ApplicationStatus.IMPORTED, ApplicationStatus.DRAFTED, ApplicationStatus.READY}
WAITING = {ApplicationStatus.SENT, ApplicationStatus.FOLLOWED_UP, ApplicationStatus.REPLIED}
CLOSED = {ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN}
TESTS = {"online_test"}
INTERVIEWS = {"video", "phone", "technical", "assessment_centre", "final"}
DUE_DAYS = 7
FORGET_DAYS = 14  # a date missed longer ago than this no longer counts as due
QUIET_DAYS = 21  # this long without a word is worth chasing


def day_text(value: date) -> str:
    return f"{value.day} {value:%b}"


def stage_day(stage: Stage) -> str:
    """e.g. "25 Nov, 17:00" ("" when it has no date)."""
    if stage.date is None:
        return ""
    return day_text(stage.date) + (f", {stage.time}" if stage.time else "")


def stages(application: Application) -> list[Stage]:
    result = []
    for raw in application.stages or []:
        try:
            result.append(Stage.model_validate(raw))
        except ValueError:
            continue  # an unreadable stage never breaks the tracker
    return result


def stage_name(stage: Stage) -> str:
    return (
        stage.note.strip()
        if stage.kind == "other" and stage.note.strip()
        else (STAGE_LABELS[stage.kind])
    )


def next_stage(application: Application) -> Stage | None:
    upcoming = [s for s in stages(application) if s.result == "upcoming"]
    # Dated stages first, soonest first; undated ones after, in the order they were added.
    upcoming.sort(key=lambda s: (s.date is None, s.date or date.max, s.time or "24"))
    return upcoming[0] if upcoming else None


def _stage_step(stage: Stage, today: date) -> str:
    name = stage_name(stage)
    if stage.date is None:
        return (
            f"Do the {name.lower()}" if stage.kind in TESTS else f"Prepare for the {name.lower()}"
        )
    if stage.date < today:
        return f"{name} was due {day_text(stage.date)}: update it"
    if stage.kind in TESTS:
        return f"Do the {name.lower()} by {stage_day(stage)}"
    return f"{name} on {stage_day(stage)}"


def _reached_interview_stage(done: list[Stage]) -> bool:
    return any(s.kind in INTERVIEWS for s in done)


def next_step(application: Application, today: date | None = None) -> str:
    today = today or date.today()
    status = application.status
    if status in CLOSED:
        return ""
    if status == ApplicationStatus.OFFER:
        return "Reply to the offer"
    upcoming = next_stage(application)
    if upcoming:
        return _stage_step(upcoming, today)
    done = stages(application)
    if done and done[-1].result == "failed":
        return f"Didn't pass the {stage_name(done[-1]).lower()}: update the status"
    # An interview offered since then is what matters, not the test before it.
    interviewing = status == ApplicationStatus.INTERVIEW and not _reached_interview_stage(done)
    if done and done[-1].result == "done" and not interviewing:
        return f"Wait for the {stage_name(done[-1]).lower()} result"
    if status == ApplicationStatus.INTERVIEW:
        when = application.interview_at
        return (
            f"Prepare for the interview ({day_text(when.date())})"
            if when
            else ("Prepare for the interview")
        )
    if status in NOT_APPLIED:
        deadline = application.application_deadline.strip()
        closes = parse_day(deadline)
        if closes and closes < today:
            return f"Closed {day_text(closes)}: check if it's still open"
        if deadline and deadline.casefold() != "rolling":
            return f"Apply by {deadline}"
        return "Apply"
    if done and done[-1].result == "passed":
        return f"Wait for news after the {stage_name(done[-1]).lower()}"
    if status == ApplicationStatus.REPLIED:
        return "Read the reply"
    return "Wait for a reply"


def _in_progress(a: Application) -> bool:
    """Still alive and moving: a stage coming up or waiting for its result, a reply, or an
    interview."""
    return a.status not in CLOSED | NOT_APPLIED and (
        next_stage(a) is not None
        or any(s.result == "done" for s in stages(a))
        or a.status in {ApplicationStatus.REPLIED, ApplicationStatus.INTERVIEW}
    )


def _reached_interview(a: Application) -> bool:
    return a.status in {
        ApplicationStatus.INTERVIEW,
        ApplicationStatus.OFFER,
    } or _reached_interview_stage(stages(a))


# The totals above the tracker. Each is also a filter for the list underneath.
GROUPS: dict[str, Callable[[Application], bool]] = {
    "to_apply": lambda a: a.status in NOT_APPLIED,
    # Applied and still waiting (like a tracker's "Applied" column: rejections are separate).
    "applied": lambda a: a.status in WAITING,
    "in_progress": _in_progress,
    "assessments_done": lambda a: any(
        s.kind in TESTS and s.result != "upcoming" for s in stages(a)
    ),
    "interviews": _reached_interview,
    "offers": lambda a: a.status == ApplicationStatus.OFFER,
    "rejected": lambda a: a.status == ApplicationStatus.REJECTED,
}


def tracker_summary(applications: list[Application]) -> TrackerSummary:
    counts = {name: sum(map(rule, applications)) for name, rule in GROUPS.items()}
    return TrackerSummary(total=len(applications), **counts)


def _when(days: int) -> str:
    if days == 0:
        return "today"
    if days == 1:
        return "tomorrow"
    if days < 0:
        return f"{-days} day{'s' if days != -1 else ''} ago"
    return f"in {days} days"


def due_dates(application: Application, today: date | None = None) -> list[DueItem]:
    """The dates that matter for an open job: its closing date (until you apply) and every
    upcoming stage's date."""
    today = today or date.today()
    items: list[DueItem] = []
    if application.status in CLOSED:
        return items

    def item(kind: str, when: date, label: str) -> DueItem:
        return DueItem(
            application_id=application.id or 0,
            company=application.company,
            role=application.role,
            kind=kind,
            date=when,
            days_left=(when - today).days,
            label=label,
        )

    closes = parse_day(application.application_deadline)
    if closes and application.status in NOT_APPLIED:
        days = (closes - today).days
        items.append(
            item("deadline", closes, f"{'Closed' if days < 0 else 'Closes'} {_when(days)}")
        )
    for stage in stages(application):
        if stage.result != "upcoming" or stage.date is None:
            continue
        days = (stage.date - today).days
        name = stage_name(stage)
        if stage.kind in TESTS:
            label = f"{name} {'was due' if days < 0 else 'due'} {_when(days)}"
        else:
            label = f"{name} {_when(days)}" if days >= 0 else f"{name} was {_when(days)}"
        if stage.time and days >= 0:
            label += f" at {stage.time}"
        items.append(item("stage", stage.date, label))
    return items


def due_label(application: Application, today: date | None = None) -> tuple[str, str]:
    """The most urgent date within a week, as (label, level) for the tracker."""
    urgent = [d for d in due_dates(application, today) if d.days_left <= DUE_DAYS]
    if not urgent:
        return "", ""
    first = min(urgent, key=lambda d: d.days_left)
    return first.label, "overdue" if first.days_left < 0 else "soon"


def due_items(
    applications: list[Application], days: int = DUE_DAYS, today: date | None = None
) -> list[DueItem]:
    items = [
        item
        for application in applications
        for item in due_dates(application, today)
        if -FORGET_DAYS <= item.days_left <= days  # forget long-gone dates
    ]
    return sorted(items, key=lambda d: d.days_left)


def due_order(application: Application) -> int:
    """For sorting by what's due next: just missed, then soonest, then jobs with no date."""
    days = [d.days_left for d in due_dates(application) if d.days_left >= -FORGET_DAYS]
    if days:
        return min(days)
    return 100_001 if application.status in CLOSED else 100_000


def quiet_days(application: Application, today: date | None = None) -> int | None:
    """How long you've heard nothing, once that's a few weeks. None when a reply isn't what
    you're waiting for, or when it's not known when you applied."""
    if application.status not in {ApplicationStatus.SENT, ApplicationStatus.FOLLOWED_UP}:
        return None
    if next_stage(application):
        return None
    last_news = [s.done_on or s.date for s in stages(application)]
    last_news += [w and w.date() for w in (application.applied_at, application.last_contact_at)]
    known = [day for day in last_news if day]
    if not known:
        return None
    days = ((today or date.today()) - max(known)).days
    return days if days >= QUIET_DAYS else None
