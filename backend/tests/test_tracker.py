"""The simple tracker: interview stages, next steps, the totals at the top, and the export."""

from datetime import date, datetime, timedelta
from io import BytesIO

import pytest
from openpyxl import load_workbook

from app.models import Application, ApplicationStatus
from app.services.excel_export import stages_text
from app.services.tracker import due_dates, next_step, quiet_days

TODAY = date(2026, 11, 13)


def stage(kind="online_test", when=None, result="upcoming", note=""):
    return {
        "kind": kind,
        "date": when.isoformat() if when else None,
        "result": result,
        "note": note,
    }


def job(status="sent", stages=(), deadline="", interview=None):
    return Application(
        company="Acme Ltd",
        role="Developer",
        status=ApplicationStatus(status),
        stages=list(stages),
        application_deadline=deadline,
        interview_at=interview,
    )


@pytest.mark.parametrize(
    ("application", "step"),
    [
        (job("imported"), "Apply"),
        (job("imported", deadline="Rolling"), "Apply"),
        (job("drafted", deadline="30/11/2026"), "Apply by 30/11/2026"),
        (
            job("imported", deadline="01/11/2026"),
            "Closed 1 Nov: check if it's still open",
        ),
        (job("sent"), "Wait for a reply"),
        (job("interview", [stage(result="done")]), "Prepare for the interview"),
        (
            job("interview", [stage("video", result="done")]),
            "Wait for the video interview result",
        ),
        (job("sent", [stage(when=date(2026, 11, 25))]), "Do the online test by 25 Nov"),
        (job("sent", [stage(when=date(2026, 11, 1))]), "Online test was due 1 Nov: update it"),
        (job("sent", [stage()]), "Do the online test"),
        (job("sent", [stage(result="passed")]), "Wait for news after the online test"),
        (job("sent", [stage(result="done")]), "Wait for the online test result"),
        (
            job("sent", [stage(result="passed"), stage("video", date(2026, 12, 2))]),
            "Video interview on 2 Dec",
        ),
        (job("sent", [stage("assessment_centre")]), "Prepare for the assessment centre"),
        (
            job("sent", [stage("other", date(2026, 12, 5), note="Case study")]),
            "Case study on 5 Dec",
        ),
        (
            job("sent", [stage(result="passed"), stage("technical", result="failed")]),
            "Didn't pass the technical interview: update the status",
        ),
        (
            # The soonest dated stage comes first, whatever order they were added in.
            job("sent", [stage("final", date(2026, 12, 20)), stage("video", date(2026, 12, 1))]),
            "Video interview on 1 Dec",
        ),
        (job("replied"), "Read the reply"),
        (
            job("interview", interview=datetime(2026, 12, 2, 10)),
            "Prepare for the interview (2 Dec)",
        ),
        (job("offer"), "Reply to the offer"),
        (job("rejected", [stage()]), ""),
        (job("withdrawn"), ""),
        (job("sent", [{"kind": "nonsense"}]), "Wait for a reply"),  # bad data never breaks it
    ],
)
def test_next_step(application, step):
    assert next_step(application, today=TODAY) == step


def test_tracker_summary_and_columns(client, make_application):
    rows = [
        {"status": "rejected", "stages": [stage(result="passed")]},
        {"status": "sent", "stages": [stage(when=date(2099, 11, 25))]},
        {"status": "sent", "stages": [stage(result="passed"), stage("video", result="passed")]},
        {"status": "sent"},
        {"status": "interview"},
        {"status": "imported", "application_deadline": "Rolling"},
        {"status": "sent", "stages": [stage(result="done")]},  # taken, result not back yet
    ]
    for row in rows:
        make_application(**row)

    summary = client.get("/api/applications/summary").json()
    assert summary == {
        "total": 7,
        "to_apply": 1,
        "applied": 4,  # waiting for an answer: not the rejection or the interview
        "in_progress": 3,  # the upcoming test, the test waiting for its result, the interview
        "assessments_done": 3,
        "interviews": 2,  # a video interview stage, and the Interview status
        "offers": 0,
        "rejected": 1,
    }

    items = client.get("/api/applications?sort=created_at").json()["items"]
    upcoming = items[1]
    assert upcoming["stages"] == [
        {
            "kind": "online_test",
            "date": "2099-11-25",
            "time": "",
            "done_on": None,
            "result": "upcoming",
            "note": "",
        }
    ]
    assert upcoming["next_step"] == "Do the online test by 25 Nov"


def test_edit_stages(client, make_application):
    application = make_application(status="sent")
    url = f"/api/applications/{application['id']}"
    updated = client.patch(
        url, json={"stages": [{"kind": "online_test", "date": "2099-01-05"}]}
    ).json()
    assert updated["stages"][0]["result"] == "upcoming"
    assert updated["next_step"] == "Do the online test by 5 Jan"

    two = [
        {"kind": "online_test", "date": "2099-01-05", "result": "passed"},
        {"kind": "assessment_centre", "date": "2099-02-10", "note": "London office"},
    ]
    updated = client.patch(url, json={"stages": two}).json()
    assert updated["next_step"] == "Assessment centre on 10 Feb"
    assert updated["stages"][1]["note"] == "London office"

    assert client.patch(url, json={"stages": [{"kind": "lunch"}]}).status_code == 422
    assert client.patch(url, json={"stages": [{"kind": "video"}] * 21}).status_code == 422
    assert client.patch(url, json={"stages": []}).json()["stages"] == []


def test_done_date_is_kept_beside_the_due_date(client, make_application):
    url = f"/api/applications/{make_application(status='sent')['id']}"
    test = {
        "kind": "online_test",
        "date": "2026-12-14",
        "time": "",
        "done_on": "2026-12-12",
        "result": "done",
        "note": "SHL numerical",
    }
    assert client.patch(url, json={"stages": [test]}).json()["stages"] == [test]
    assert client.get(url).json()["stages"] == [test]
    # Back to upcoming: it hasn't been done, so there's no done date.
    back = client.patch(url, json={"stages": [{**test, "result": "upcoming"}]}).json()["stages"][0]
    assert (back["date"], back["done_on"]) == ("2026-12-14", None)
    bad = client.patch(url, json={"stages": [{**test, "done_on": "soon"}]})
    assert bad.status_code == 422


def test_export_says_what_was_done_and_when():
    full = {**stage(when=date(2026, 12, 14), result="done", note="SHL"), "done_on": "2026-12-12"}
    no_due = {**stage("video", result="passed"), "done_on": "2026-12-15"}
    saved_before = stage("other", date(2026, 12, 20), "passed", "Case study")  # no done_on key
    assert stages_text(job(stages=[full, no_due, saved_before])) == (
        "Online test: SHL (done 12 Dec, due 14 Dec) · "
        "Video interview ✓ (done 15 Dec) · Case study ✓ (20 Dec)"
    )


def test_export_uses_tracker_columns(client, make_application):
    make_application(
        status="sent",
        application_deadline="Rolling",
        stages=[stage(result="passed"), stage("assessment_centre", date(2099, 12, 12))],
    )
    content = client.get("/api/applications/export").content
    sheet = load_workbook(BytesIO(content)).active
    header = [c.value for c in sheet[1]][:6]
    assert header == ["Company", "Role", "Application deadline", "Status", "Stages", "Next step"]
    assert [c.value for c in sheet[2]][2:5] == [
        "Rolling",
        "Applied",
        "Online test ✓ · Assessment centre (12 Dec)",
    ]


def test_a_stage_can_have_a_time(client, make_application):
    app = make_application(status="sent")
    url = f"/api/applications/{app['id']}"
    test = {"kind": "online_test", "date": "2099-11-25", "time": "17:00"}
    saved = client.patch(url, json={"stages": [test]}).json()
    assert saved["stages"][0]["time"] == "17:00"
    assert saved["next_step"] == "Do the online test by 25 Nov, 17:00"
    # A time means nothing without its day, and nonsense is refused.
    no_day = client.patch(url, json={"stages": [{**test, "date": None}]}).json()
    assert no_day["stages"][0]["time"] == ""
    assert client.patch(url, json={"stages": [{**test, "time": "25:99"}]}).status_code == 422

    today = date(2026, 12, 14)
    due = due_dates(job("sent", [{**stage(when=today), "time": "17:00"}]), today)
    assert due[0].label == "Online test due today at 17:00"


def test_quiet_days():
    today = date(2026, 12, 24)

    def quiet(status="sent", stages=(), applied=None):
        application = job(status, stages)
        application.applied_at = applied
        return quiet_days(application, today)

    long_ago = datetime(2026, 11, 24)
    assert quiet(applied=long_ago) == 30
    assert quiet(applied=datetime(2026, 12, 10)) is None  # too soon to worry
    assert quiet() is None  # not known when you applied
    assert quiet("rejected", applied=long_ago) is None
    assert quiet(applied=long_ago, stages=[stage(when=date(2027, 1, 5))]) is None  # test to do
    done = {**stage(result="done"), "done_on": "2026-12-01"}
    assert quiet(applied=long_ago, stages=[done]) == 23  # counted from the test


def test_sort_by_what_is_due(client, make_application):
    day = date.today()

    def add(company, days=None, status="sent"):
        stages = [] if days is None else [stage(when=day + timedelta(days=days))]
        make_application(company=company, status=status, stages=stages)

    add("No date")
    add("Later", 20)
    add("Rejected", 1, status="rejected")
    add("Soon", 2)
    add("Just missed", -1)
    add("Long gone", -60)
    page = client.get("/api/applications", params={"sort": "due", "limit": 4}).json()
    assert [a["company"] for a in page["items"]] == ["Just missed", "Soon", "Later", "No date"]
    assert page["total"] == 6


def test_the_applied_date_can_be_corrected(client, make_application):
    app = make_application(status="sent")
    assert app["applied_at"]  # filled in when it's added as applied
    url = f"/api/applications/{app['id']}"
    fixed = client.patch(url, json={"applied_at": "2026-10-05T12:00:00Z"}).json()
    assert fixed["applied_at"].startswith("2026-10-05")
    assert client.patch(url, json={"applied_at": None}).json()["applied_at"] is None

    client.delete(url)
    assert client.get("/api/bin").json()[0]["original_id"] == app["id"]
