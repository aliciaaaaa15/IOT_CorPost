"""get_questionnaire_statements / generate_weekly_report against the test database."""
from datetime import datetime, timedelta, timezone

import pytest
from fastapi import BackgroundTasks

from app.core.date_ranges import weekly_range
from app.core.exceptions import (
    ConflictException,
    PremiumRequiredException,
    ValidationException,
)
from app.core.response_codes import ResponseCode
from app.models.report import WeeklyReport
from app.schemas.recommendations import Answer, QuestionnaireAnswer
from app.services import recommendations as service
from tests import helpers


@pytest.fixture()
def premium_user(db):
    user = helpers.make_user(db, device_id=helpers.VALID_DEVICE_ID)
    user.premium = True
    user.consent = True
    db.commit()
    return user


def seed_week(db, user, week_start, readings_per_hour=30, bad_every=3, hours=(9, 10, 11)):
    """Readings on the Monday of `week_start`'s week, a third of them BAD."""
    for hour in hours:
        for i in range(readings_per_hour):
            ts = week_start.replace(hour=hour, minute=0, second=0, microsecond=0) + timedelta(seconds=i)
            status = 1 if i % bad_every == 0 else 0
            helpers.add_reading(db, user.device_id, ts=ts, status=status)


def monday(offset_weeks=0):
    start, _ = weekly_range(datetime.now(timezone.utc) + timedelta(weeks=offset_weeks))
    return start


class TestGetQuestionnaire:
    def test_free_user_is_rejected(self, db):
        user = helpers.make_user(db, device_id=helpers.VALID_DEVICE_ID)

        with pytest.raises(PremiumRequiredException):
            service.get_questionnaire_statements(db, user)

    def test_consent_is_not_required(self, db, premium_user):
        premium_user.consent = False
        seed_week(db, premium_user, monday())

        assert service.get_questionnaire_statements(db, premium_user)["questions"]

    @pytest.mark.parametrize("readings", [0, service.MIN_WEEKLY_VALID_READINGS - 1])
    def test_not_enough_data_is_rejected(self, db, premium_user, readings):
        seed_week(db, premium_user, monday(), readings_per_hour=readings, hours=(9,))

        with pytest.raises(ConflictException) as exc:
            service.get_questionnaire_statements(db, premium_user)
        assert exc.value.code == ResponseCode.WEEKLY_NOT_ENOUGH_DATA

        with pytest.raises(ConflictException):
            service.generate_weekly_report(
                QuestionnaireAnswer(answers=[Answer(question_id="next_goal", option_id="breaks")]),
                BackgroundTasks(), db, premium_user,
            )
        assert db.query(WeeklyReport).count() == 0

    def test_questions_follow_the_data(self, db, premium_user):
        seed_week(db, premium_user, monday())  # ~67 % good, all in the morning

        result = service.get_questionnaire_statements(db, premium_user)

        ids = [question["id"] for question in result["questions"]]
        assert "low_coverage" not in ids
        assert ids[-1] == "anything_else"
        assert 2 <= len(ids) <= 4

    def test_previous_week_enables_the_comparison_question(self, db, premium_user):
        # last week: all good. this week: a third BAD -> the good % dropped
        seed_week(db, premium_user, monday(-1), bad_every=10_000)
        seed_week(db, premium_user, monday(), bad_every=2)

        result = service.get_questionnaire_statements(db, premium_user)

        assert result["questions"][0]["id"] == "drop_vs_last_week"

    def test_current_week_report_blocks_the_questionnaire(self, db, premium_user):
        week_start, week_end = service.weekly_dates()
        db.add(WeeklyReport(
            user_id=premium_user.id, status="pending", week_start=week_start,
            week_end=week_end, created_at=datetime.now(timezone.utc),
        ))
        db.commit()

        with pytest.raises(ConflictException) as exc:
            service.get_questionnaire_statements(db, premium_user)

        assert exc.value.code == ResponseCode.WEEKLY_REPORT_ALREADY_GENERATED


class TestGenerateValidatesAnswers:
    def test_invalid_answers_do_not_delete_the_previous_report(self, db, premium_user):
        old_start = (monday(-1)).date()
        db.add(WeeklyReport(
            user_id=premium_user.id, status="ready", week_start=old_start,
            week_end=old_start + timedelta(days=6), created_at=datetime.now(timezone.utc),
        ))
        db.commit()
        seed_week(db, premium_user, monday())
        bad = QuestionnaireAnswer(answers=[Answer(question_id="nope", option_id="x")])

        with pytest.raises(ValidationException):
            service.generate_weekly_report(bad, BackgroundTasks(), db, premium_user)

        assert db.query(WeeklyReport).count() == 1


class TestAbandonedPendingReport:
    """A report pending for too long (server restarted mid-job) counts as failed."""

    def add_pending(self, db, user, age):
        week_start, week_end = service.weekly_dates()
        report = WeeklyReport(
            user_id=user.id, status="pending", week_start=week_start, week_end=week_end,
            created_at=datetime.now(timezone.utc) - age,
        )
        db.add(report)
        db.commit()
        return report

    def test_recent_pending_report_still_blocks(self, db, premium_user):
        self.add_pending(db, premium_user, timedelta(minutes=1))

        with pytest.raises(ConflictException):
            service.get_questionnaire_statements(db, premium_user)
        with pytest.raises(ConflictException):
            service.generate_weekly_report(
                QuestionnaireAnswer(answers=[Answer(question_id="next_goal", option_id="breaks")]),
                BackgroundTasks(), db, premium_user,
            )

    def test_abandoned_pending_report_does_not_block(self, db, premium_user):
        self.add_pending(db, premium_user, service.PENDING_TIMEOUT + timedelta(minutes=1))
        seed_week(db, premium_user, monday())

        questions = service.get_questionnaire_statements(db, premium_user)["questions"]
        tasks = BackgroundTasks()
        result = service.generate_weekly_report(
            QuestionnaireAnswer(answers=[Answer(question_id="next_goal", option_id="breaks")]),
            tasks, db, premium_user,
        )

        assert questions[-1]["id"] == "anything_else"
        assert result["status"] == "pending"
        assert len(tasks.tasks) == 1
        assert db.query(WeeklyReport).count() == 1  # the abandoned one was replaced

    def test_get_reports_abandoned_pending_as_failed(self, db, premium_user):
        self.add_pending(db, premium_user, service.PENDING_TIMEOUT + timedelta(minutes=1))

        assert service.get_weekly_report(db, premium_user)["status"] == "failed"

    def test_get_keeps_recent_pending_as_pending(self, db, premium_user):
        self.add_pending(db, premium_user, timedelta(minutes=1))

        assert service.get_weekly_report(db, premium_user)["status"] == "pending"
