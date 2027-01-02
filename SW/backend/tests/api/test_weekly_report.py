"""GET /recommendations/weekly/questionnaire, POST /recommendations/weekly and GET /recommendations/weekly.

The LLM is mocked; the background task runs before the TestClient returns the response.
"""
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.orm import sessionmaker

from app.core.date_ranges import weekly_dates
from app.models.report import WeeklyReport
from app.services import llm, weekly_report
from tests.helpers import VALID_DEVICE_ID, error_code, headers_for, make_user
from tests.unit.test_recommendations_service import monday, seed_week
from tests.unit.test_weekly_report import GOOD_REPORT

QUESTIONNAIRE = "/recommendations/weekly/questionnaire"
WEEKLY = "/recommendations/weekly"


def add_report(db, user, status="ready", content=None, week_offset_days=0):
    week_start, week_end = weekly_dates()
    report = WeeklyReport(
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


@pytest.fixture()
def premium(db):
    user = make_user(db, device_id=VALID_DEVICE_ID)
    user.premium = True
    user.consent = True
    db.commit()
    return user


@pytest.fixture()
def headers(premium):
    return headers_for(premium)


@pytest.fixture()
def llm_ok(engine, monkeypatch):
    """The job opens its own session: point it at the test database."""
    monkeypatch.setattr(weekly_report, "SessionLocal", sessionmaker(bind=engine, autoflush=False))
    monkeypatch.setattr(llm, "generate_json", lambda system, user: GOOD_REPORT)


def answers(**free_text):
    items = [{"question_id": "next_goal", "option_id": "breaks"}]
    if free_text:
        items.append({"question_id": "anything_else", **free_text})
    return {"answers": items}


class TestPreconditions:
    @pytest.mark.parametrize("method,path", [("get", QUESTIONNAIRE), ("post", WEEKLY), ("get", WEEKLY)])
    def test_require_auth(self, client, method, path):
        r = getattr(client, method)(path, **({"json": answers()} if method == "post" else {}))
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    @pytest.mark.parametrize("method,path", [("get", QUESTIONNAIRE), ("post", WEEKLY), ("get", WEEKLY)])
    def test_require_premium(self, client, db, method, path):
        user = make_user(db, device_id=VALID_DEVICE_ID)  # free user
        r = getattr(client, method)(path, headers=headers_for(user), **({"json": answers()} if method == "post" else {}))
        assert r.status_code == 403
        assert error_code(r) == "USER_NOT_PREMIUM"

    def test_generate_requires_consent(self, client, db, premium, headers):
        premium.consent = False
        db.commit()
        r = client.post(WEEKLY, headers=headers, json=answers())
        assert r.status_code == 403
        assert error_code(r) == "NO_DATA_USAGE_CONSENT"

    def test_questionnaire_does_not_require_consent(self, client, db, premium, headers):
        premium.consent = False
        db.commit()
        seed_week(db, premium, monday())
        assert client.get(QUESTIONNAIRE, headers=headers).status_code == 200

    def test_questionnaire_without_device(self, client, db):
        user = make_user(db, device_id=None)
        user.premium = True
        user.consent = True
        db.commit()
        r = client.get(QUESTIONNAIRE, headers=headers_for(user))
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_NOT_LINKED"


class TestQuestionnaire:
    def test_returns_questions_ending_with_the_free_text_one(self, client, db, premium, headers):
        seed_week(db, premium, monday())
        r = client.get(QUESTIONNAIRE, headers=headers)

        assert r.status_code == 200
        questions = r.json()["questions"]
        assert questions[-1]["id"] == "anything_else" and questions[-1]["type"] == "text"
        assert all(q["type"] == "choice" and q["options"] for q in questions[:-1])


class TestGenerateAndGet:
    def test_no_report_yet(self, client, headers):
        r = client.get(WEEKLY, headers=headers)
        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"

    def test_full_flow(self, client, db, premium, headers, llm_ok):
        seed_week(db, premium, monday())

        post = client.post(WEEKLY, json=answers(text="my neck hurts"), headers=headers)
        assert post.status_code == 202
        assert post.json() == {"status": "pending", "report": None}

        get = client.get(WEEKLY, headers=headers)
        assert get.status_code == 200
        assert get.json() == {"status": "ready", "report": GOOD_REPORT}

    def test_failed_llm_leaves_a_failed_report_that_can_be_retried(self, client, db, premium, headers, llm_ok, monkeypatch):
        seed_week(db, premium, monday())
        monkeypatch.setattr(llm, "generate_json", lambda s, u: (_ for _ in ()).throw(llm.LLMError("down")))

        assert client.post(WEEKLY, json=answers(), headers=headers).status_code == 202
        assert client.get(WEEKLY, headers=headers).json() == {"status": "failed", "report": None}

        monkeypatch.setattr(llm, "generate_json", lambda s, u: GOOD_REPORT)
        assert client.post(WEEKLY, json=answers(), headers=headers).status_code == 202
        assert client.get(WEEKLY, headers=headers).json()["status"] == "ready"

    def test_second_report_in_the_same_week_conflicts(self, client, db, premium, headers, llm_ok):
        seed_week(db, premium, monday())
        client.post(WEEKLY, json=answers(), headers=headers)

        post = client.post(WEEKLY, json=answers(), headers=headers)
        quest = client.get(QUESTIONNAIRE, headers=headers)

        for r in (post, quest):
            assert r.status_code == 409
            assert error_code(r) == "WEEKLY_REPORT_ALREADY_GENERATED"

    @pytest.mark.parametrize("body", [
        {"answers": []},
        {"answers": [{"question_id": "nope", "option_id": "x"}]},
        {"answers": [{"question_id": "next_goal", "option_id": "nope"}]},
        {"answers": [{"question_id": "anything_else", "text": "​ ⁠"}]},
    ])
    def test_invalid_answers(self, client, db, premium, headers, llm_ok, body):
        seed_week(db, premium, monday())

        r = client.post(WEEKLY, json=body, headers=headers)

        assert r.status_code == 400
        assert error_code(r) == "QUESTIONNAIRE_ANSWER_INVALID"
        assert client.get(WEEKLY, headers=headers).status_code == 404  # nothing was created

    def test_text_over_the_limit_is_rejected(self, client, premium, headers):
        r = client.post(WEEKLY, json=answers(text="x" * 501), headers=headers)
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_pending_report_has_no_content(self, client, db, premium, headers):
        add_report(db, premium, status="pending")

        assert client.get(WEEKLY, headers=headers).json() == {"status": "pending", "report": None}

    def test_report_of_a_previous_week_is_not_found(self, client, db, premium, headers):
        add_report(db, premium, status="ready", content=GOOD_REPORT, week_offset_days=7)

        r = client.get(WEEKLY, headers=headers)

        assert r.status_code == 404
        assert error_code(r) == "WEEKLY_REPORT_NOT_FOUND"

    def test_questionnaire_route_is_not_shadowed_by_weekly(self, client, db):
        user = make_user(db)  # free user: the questionnaire endpoint answers 403
        r = client.get(QUESTIONNAIRE, headers=headers_for(user))
        assert error_code(r) == "USER_NOT_PREMIUM"

    def test_users_only_see_their_own_report(self, client, db, premium, headers, llm_ok):
        seed_week(db, premium, monday())
        client.post(WEEKLY, json=answers(), headers=headers)
        other = make_user(db, email="b@example.com", username="bob_23")
        other.premium = True
        db.commit()

        assert client.get(WEEKLY, headers=headers_for(other)).status_code == 404
