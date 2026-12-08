"""GET /recommendations/weekly/{report_id} (status and content of the current week's report)."""
import uuid
from datetime import datetime, timedelta, timezone

from app.core.date_ranges import weekly_dates
from app.models.report import WeeklyReport
from tests.helpers import error_code, headers_for, make_user


def get_report(client, headers, report_id):
    return client.get(f"/recommendations/weekly/{report_id}", headers=headers)


def premium_user(db, email="ana@example.com", username="ana_23"):
    user = make_user(db, email=email, username=username)
    user.premium = True
    db.commit()
    return user


def add_report(db, user, status="ready", content=None, week_offset_days=0):
    week_start, week_end = weekly_dates()
    report = WeeklyReport(
        id=str(uuid.uuid4()),
        user_id=user.id,
        status=status,
        week_start=week_start - timedelta(days=week_offset_days),
        week_end=week_end - timedelta(days=week_offset_days),
        report_content=content,
        created_at=datetime.now(timezone.utc),
    )
    db.add(report)
    db.commit()
    return report


class TestPreconditions:
    def test_requires_auth(self, client):
        r = client.get(f"/recommendations/weekly/{uuid.uuid4()}")
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_requires_premium(self, client, db):
        user = make_user(db)  # not premium
        r = get_report(client, headers_for(user), uuid.uuid4())
        assert r.status_code == 403
        assert error_code(r) == "USER_NOT_PREMIUM"


class TestGetReportById:
    def test_ready_report(self, client, db):
        user = premium_user(db)
        report = add_report(db, user, status="ready", content={"summary": "ok"})
        r = get_report(client, headers_for(user), report.id)
        assert r.status_code == 200
        assert r.json() == {"status": "ready", "report": {"summary": "ok"}}

    def test_pending_report_has_no_content(self, client, db):
        user = premium_user(db)
        report = add_report(db, user, status="pending")
        r = get_report(client, headers_for(user), report.id)
        assert r.status_code == 200
        assert r.json() == {"status": "pending", "report": None}

    def test_failed_report(self, client, db):
        user = premium_user(db)
        report = add_report(db, user, status="failed")
        r = get_report(client, headers_for(user), report.id)
        assert r.status_code == 200
        assert r.json()["status"] == "failed"

    def test_unknown_id(self, client, db):
        user = premium_user(db)
        add_report(db, user)
        r = get_report(client, headers_for(user), uuid.uuid4())
        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"

    def test_user_without_report(self, client, db):
        user = premium_user(db)
        r = get_report(client, headers_for(user), uuid.uuid4())
        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"

    def test_report_of_another_user_is_not_found(self, client, db):
        owner = premium_user(db)
        other = premium_user(db, email="bob@example.com", username="bob_23")
        report = add_report(db, owner, content={"summary": "private"})
        r = get_report(client, headers_for(other), report.id)
        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"

    def test_report_of_a_previous_week_is_not_found(self, client, db):
        user = premium_user(db)
        report = add_report(db, user, week_offset_days=7)
        r = get_report(client, headers_for(user), report.id)
        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"


class TestRouting:
    def test_questionnaire_route_is_not_shadowed(self, client, db):
        # "questionnaire" must still reach its own endpoint, not be read as a report_id
        user = make_user(db)  # not premium -> the questionnaire endpoint answers 403
        r = client.get("/recommendations/weekly/questionnaire", headers=headers_for(user))
        assert r.status_code == 403
        assert error_code(r) == "USER_NOT_PREMIUM"