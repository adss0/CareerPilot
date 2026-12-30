"""People you've contacted on LinkedIn about a job, and what to do next with each."""

from datetime import date, timedelta
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, Field, model_validator

# requested -> accepted -> messaged -> replied -> done
PersonState = Literal["requested", "accepted", "messaged", "replied", "done"]
# Days until the first reminder at each step: give them time to accept or reply, but what's
# yours to do is due now.
FIRST_REMINDER: dict[str, int] = {"requested": 2, "accepted": 0, "messaged": 7, "replied": 0}


class Person(BaseModel):
    id: str = Field(default_factory=lambda: uuid4().hex[:12], min_length=1, max_length=32)
    name: str = Field(min_length=1, max_length=100)
    link: str = Field(default="", max_length=500, pattern=r"^(https?://\S+)?$")
    note: str = Field(default="", max_length=1000)  # who they are, what to say or ask
    state: PersonState = "requested"
    remind_on: date | None = None  # None = work it out from the step

    @model_validator(mode="after")
    def _always_has_a_reminder(self):
        if self.state == "done":
            self.remind_on = None
        elif self.remind_on is None:
            self.remind_on = date.today() + timedelta(days=FIRST_REMINDER[self.state])
        return self


class PersonReminder(BaseModel):
    application_id: int
    company: str
    role: str
    person: Person
    text: str  # e.g. "Message Sarah Jones"
