"""LinkedIn people on each job: which reminders are due, and what an answer to one changes.

CareerPilot can't see LinkedIn (it bans tools that read your account), so it asks: has she
accepted? Has he replied? Your answer decides the next reminder.
"""

from datetime import date, timedelta
from typing import Literal

from app.models import Application
from app.schemas.people import Person, PersonReminder

Answer = Literal["yes", "later"]

NEXT_STATE = {
    "requested": "accepted",
    "accepted": "messaged",
    "messaged": "replied",
    "replied": "done",
}
# "Not yet": how many days until it asks again.
ASK_AGAIN = {"requested": 3, "accepted": 1, "messaged": 7, "replied": 1}
REMINDER_TEXT = {
    "requested": "Has {name} accepted your request?",
    "accepted": "Message {name}",
    "messaged": "Has {name} replied?",
    "replied": "Get back to {name}",
}
STATE_TEXT = {
    "requested": "request sent",
    "accepted": "accepted, to message",
    "messaged": "messaged",
    "replied": "replied, to answer",
    "done": "done",
}


def people(application: Application) -> list[Person]:
    result = []
    for raw in application.people or []:
        try:
            result.append(Person.model_validate(raw))
        except ValueError:
            continue
    return result


def answered(person: Person, answer: Answer, today: date | None = None) -> Person:
    """The person after you answer their reminder."""
    if person.state == "done":
        return person
    if answer == "yes":
        changes = {"state": NEXT_STATE[person.state], "remind_on": None}
    else:
        again = (today or date.today()) + timedelta(days=ASK_AGAIN[person.state])
        changes = {"remind_on": again}
    return Person.model_validate({**person.model_dump(), **changes})


def reminders(applications: list[Application], today: date | None = None) -> list[PersonReminder]:
    """Everyone to do something about today: first what's yours to do, then the questions."""
    today = today or date.today()
    due = [
        PersonReminder(
            application_id=a.id,
            company=a.company,
            role=a.role,
            person=person,
            text=REMINDER_TEXT[person.state].format(name=person.name),
        )
        for a in applications
        for person in people(a)
        if person.remind_on and person.remind_on <= today
    ]
    yours = {"accepted", "replied"}
    return sorted(due, key=lambda r: (r.person.state not in yours, r.person.remind_on))


def people_text(application: Application) -> str:
    """For the Excel export: "Sarah Jones (messaged): ask about the test"."""
    return " · ".join(
        f"{p.name} ({STATE_TEXT[p.state]})" + (f": {p.note.strip()}" if p.note.strip() else "")
        for p in people(application)
    )
