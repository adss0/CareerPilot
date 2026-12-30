"""LinkedIn people on a job, and the reminders to message them and get back to them."""

from datetime import date, timedelta
from io import BytesIO

import pytest
from openpyxl import load_workbook

TODAY = date.today()


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


@pytest.fixture
def job(client, make_application):
    """A job with one person on it; returns helpers to answer reminders and read them."""

    class Job:
        def __init__(self):
            self.id = make_application(company="Accenture", status="sent")["id"]

        def save(self, *people):
            url = f"/api/applications/{self.id}"
            return client.patch(url, json={"people": list(people)})

        def answer(self, person_id, answer):
            url = f"/api/applications/{self.id}/people/{person_id}/{answer}"
            return client.post(url)

        def reminders(self):
            return client.get("/api/applications/people/reminders").json()

    return Job()


def test_from_request_to_getting_back_to_them(client, job):
    sarah = {"name": "Sarah Jones", "note": "Ask about the online test", "remind_on": day(0)}
    person = job.save(sarah).json()["people"][0]
    assert person["state"] == "requested"

    def due():
        return [r["text"] for r in job.reminders()]

    assert due() == ["Has Sarah Jones accepted your request?"]
    reminder = job.reminders()[0]
    assert (reminder["company"], reminder["person"]["note"]) == ("Accenture", sarah["note"])

    # Not yet: it stops asking for a few days.
    later = job.answer(person["id"], "later").json()["people"][0]
    assert (later["state"], later["remind_on"], due()) == ("requested", day(3), [])

    # Accepted: message them now, and it shows on every page.
    job.answer(person["id"], "yes")
    assert due() == ["Message Sarah Jones"]
    assert client.get("/api/notifications").json()["people"][0]["text"] == "Message Sarah Jones"

    # Messaged: a week for them to reply, then get back to them, then finished.
    messaged = job.answer(person["id"], "yes").json()["people"][0]
    assert (messaged["state"], messaged["remind_on"], due()) == ("messaged", day(7), [])
    job.answer(person["id"], "yes")
    assert due() == ["Get back to Sarah Jones"]
    finished = job.answer(person["id"], "yes").json()["people"][0]
    assert (finished["state"], finished["remind_on"], due()) == ("done", None, [])


def test_a_new_request_is_asked_about_after_two_days(job):
    person = job.save({"name": "Sam"}).json()["people"][0]
    assert person["remind_on"] == day(2)
    assert job.reminders() == []


def test_what_is_yours_to_do_comes_first(job):
    job.save(
        {"name": "Asked", "remind_on": day(-9)},
        {"name": "Accepted", "state": "accepted"},
        {"name": "Finished", "state": "done", "remind_on": day(-1)},
    )
    assert [r["person"]["name"] for r in job.reminders()] == ["Accepted", "Asked"]


def test_bad_people_are_refused(client, job):
    assert job.save({"name": ""}).status_code == 422
    assert job.save({"name": "Sam", "link": "javascript:alert(1)"}).status_code == 422
    assert job.answer("nobody", "yes").status_code == 404
    person = job.save({"name": "Sam"}).json()["people"][0]
    assert job.answer(person["id"], "maybe").status_code == 422


def test_people_survive_the_recycle_bin_and_are_exported(client, job):
    job.save({"name": "Sarah", "state": "messaged", "note": "Ask about the test"})
    book = load_workbook(BytesIO(client.get("/api/applications/export").content))
    header, row = list(book.active.iter_rows(values_only=True))[:2]
    assert row[header.index("People")] == "Sarah (messaged): Ask about the test"

    client.delete(f"/api/applications/{job.id}")
    bin_id = client.get("/api/bin").json()[0]["id"]
    client.post(f"/api/bin/{bin_id}/restore")
    restored = client.get("/api/applications").json()["items"][0]
    assert restored["people"][0]["name"] == "Sarah"
