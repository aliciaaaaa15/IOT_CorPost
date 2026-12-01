from datetime import date, datetime, timezone

import pytest

from app.core.exceptions import ValidationException
from app.core.response_codes import ResponseCode
from app.schemas.recommendations import Answer, QuestionnaireAnswer
from app.services import questionnaire as q

UTC = timezone.utc
WEEK = date(2026, 11, 23)  # ISO week 48 (even)


def point(hour_utc, good, bad=0, invalid=0, day=23):
    """One hourly bucket of the series returned by compute_insights."""
    valid = good + bad
    return {
        "start": datetime(2026, 11, day, hour_utc, tzinfo=UTC),
        "total_readings": valid + invalid,
        "valid_readings": valid,
        "good_readings": good,
        "bad_readings": bad,
        "invalid_readings": invalid,
    }


def metrics(**overrides):
    base = dict(
        total_readings=1000, valid_readings=1000, coverage_pct=1.0,
        good_pct=0.75, bad_pct=0.25,
        worst_slot=None, worst_slot_pct=None,
        worst_weekday=None, worst_weekday_pct=None,
        previous_good_pct=None,
    )
    base.update(overrides)
    return q.WeeklyMetrics(**base)


def ids(selected):
    return [r.id for r in selected]


# ------------------------------------------------------------------- metrics

class TestMetrics:
    def test_percentages(self):
        m = q.compute_weekly_metrics([point(9, good=60, bad=20, invalid=20)])

        assert m.total_readings == 100
        assert m.valid_readings == 80
        assert m.coverage_pct == pytest.approx(0.8)
        assert m.good_pct == pytest.approx(0.75)
        assert m.bad_pct == pytest.approx(0.25)

    def test_no_data(self):
        m = q.compute_weekly_metrics([])

        assert m.coverage_pct == 0.0
        assert m.good_pct is None and m.bad_pct is None
        assert m.worst_slot is None and m.worst_weekday is None

    def test_worst_slot_groups_hours_of_the_day(self):
        series = [
            point(8, good=40, bad=0),     # morning: 100 %
            point(10, good=40, bad=0),    # morning
            point(15, good=10, bad=30),   # afternoon: 25 %
            point(16, good=10, bad=30),   # afternoon
        ]

        m = q.compute_weekly_metrics(series)

        assert m.worst_slot == "afternoon"
        assert m.worst_slot_pct == pytest.approx(0.25)

    def test_worst_weekday(self):
        series = [
            point(9, good=40, bad=0, day=23),   # Monday
            point(9, good=5, bad=35, day=25),   # Wednesday
        ]

        m = q.compute_weekly_metrics(series)

        assert m.worst_weekday == "Wednesday"
        assert m.worst_weekday_pct == pytest.approx(0.125)
        assert m.best_weekday == "Monday"
        assert m.best_weekday_pct == pytest.approx(1.0)

    def test_buckets_with_too_few_valid_readings_are_ignored(self):
        m = q.compute_weekly_metrics([point(15, good=0, bad=q.MIN_VALID_READINGS - 1)])

        assert m.worst_slot is None and m.worst_weekday is None

    def test_accepts_string_timestamps(self):
        # SQLite (tests) returns date_trunc as a string
        p = point(15, good=0, bad=30)
        p["start"] = "2026-11-23 15:00:00"

        assert q.compute_weekly_metrics([p]).worst_slot == "afternoon"

    def test_previous_week(self):
        previous = [point(9, good=60, bad=40)]

        assert q.compute_weekly_metrics([], previous).previous_good_pct == pytest.approx(0.6)

    def test_previous_week_without_enough_data_is_none(self):
        previous = [point(9, good=1, bad=1)]

        assert q.compute_weekly_metrics([], previous).previous_good_pct is None


# ----------------------------------------------------------------- selection

class TestSelection:
    def test_one_question_per_category_at_most(self):
        selected = q.select_questions(metrics(), WEEK)
        categories = [r.category for r in selected]

        assert len(categories) == len(set(categories))

    def test_always_gets_experience_and_context_questions(self):
        selected = q.select_questions(metrics(good_pct=None, bad_pct=None), WEEK)

        assert ids(selected) == ["perceived_posture", "next_goal"]

    def test_low_coverage_has_priority_in_the_cause_category(self):
        m = metrics(coverage_pct=0.4, worst_slot="morning", worst_slot_pct=0.3)

        assert ids(q.select_questions(m, WEEK))[0] == "low_coverage"

    def test_no_data_asks_about_coverage(self):
        m = q.compute_weekly_metrics([])

        assert ids(q.select_questions(m, WEEK))[0] == "low_coverage"

    def test_drop_vs_last_week(self):
        m = metrics(good_pct=0.6, previous_good_pct=0.8)

        assert ids(q.select_questions(m, WEEK))[0] == "drop_vs_last_week"

    def test_worst_slot_question(self):
        m = metrics(good_pct=0.65, worst_slot="evening", worst_slot_pct=0.4)

        assert ids(q.select_questions(m, WEEK))[0] == "worst_slot"

    def test_worst_day_question(self):
        m = metrics(good_pct=0.8, worst_weekday="Friday", worst_weekday_pct=0.5)

        assert ids(q.select_questions(m, WEEK))[0] == "worst_day"

    def test_good_week_question(self):
        assert ids(q.select_questions(metrics(good_pct=0.9, bad_pct=0.1), WEEK))[0] == "good_week"

    def test_ties_rotate_with_the_week_number(self):
        m = metrics(good_pct=0.5, bad_pct=0.5)  # alert_response and discomfort tie
        week_a, week_b = date(2026, 11, 23), date(2026, 11, 30)

        def experience(week):
            return next(r.id for r in q.select_questions(m, week) if r.category is q.Category.EXPERIENCE)

        assert {experience(week_a), experience(week_b)} == {"alert_response", "discomfort"}

    def test_selection_is_stable_within_a_week(self):
        m = metrics(good_pct=0.5, bad_pct=0.5)

        assert q.select_questions(m, WEEK) == q.select_questions(m, WEEK)


# ----------------------------------------------------------------- the bank

class TestBank:
    def test_ids_are_unique_and_do_not_clash_with_the_free_text_question(self):
        rule_ids = [r.id for r in q.RULES]

        assert len(rule_ids) == len(set(rule_ids))
        assert q.FREE_TEXT_ID not in rule_ids

    def test_every_choice_question_has_unique_options(self):
        for rule in q.RULES:
            option_ids = [o.id for o in rule.options]
            assert len(option_ids) >= 2
            assert len(option_ids) == len(set(option_ids)), rule.id

    def test_build_questionnaire_ends_with_the_free_text_question(self):
        questions = q.build_questionnaire(metrics(), WEEK)

        last = questions[-1]
        assert last["id"] == q.FREE_TEXT_ID
        assert last["type"] == "text" and last["options"] == []
        assert "pain" in last["text"]
        assert all(question["type"] == "choice" for question in questions[:-1])

    def test_at_most_three_targeted_questions_plus_free_text(self):
        everything = metrics(
            coverage_pct=0.1, good_pct=0.3, bad_pct=0.7,
            worst_slot="night", worst_slot_pct=0.1,
            worst_weekday="Monday", worst_weekday_pct=0.0,
            previous_good_pct=0.9,
        )

        assert len(q.build_questionnaire(everything, WEEK)) == 4

    def test_texts_are_filled_with_the_data(self):
        m = metrics(good_pct=0.65, worst_slot="evening", worst_slot_pct=0.4)

        text = q.build_questionnaire(m, WEEK)[0]["text"]

        assert text == "Your posture was worst in the evening. What were you mostly doing then?"

    def test_no_unfilled_placeholders_in_any_question(self):
        for rule in q.RULES:
            text = q._render_text(rule, metrics())
            assert "{" not in text and "}" not in text, rule.id


# ------------------------------------------------------------------- answers

def answers(*items):
    return QuestionnaireAnswer(answers=[Answer(**item) for item in items])


def error_of(data, m=None):
    with pytest.raises(ValidationException) as exc:
        q.render_answers(data, m or metrics())
    assert exc.value.code == ResponseCode.QUESTIONNAIRE_ANSWER_INVALID
    return exc.value


class TestRenderAnswers:
    def test_renders_texts_written_by_the_server(self):
        m = metrics(worst_slot="evening", worst_slot_pct=0.4)
        data = answers(
            {"question_id": "worst_slot", "option_id": "phone"},
            {"question_id": q.FREE_TEXT_ID, "text": "  My neck hurts  "},
        )

        assert q.render_answers(data, m) == [
            {
                "question": "Your posture was worst in the evening. What were you mostly doing then?",
                "answer": "Phone or tablet",
            },
            {"question": q.FREE_TEXT_TEXT, "answer": "My neck hurts"},
        ]

    def test_can_skip_questions(self):
        data = answers({"question_id": "next_goal", "option_id": "breaks"})

        assert len(q.render_answers(data, metrics())) == 1

    def test_requires_at_least_one_answer(self):
        error_of(answers())

    def test_unknown_question(self):
        error_of(answers({"question_id": "nope", "option_id": "x"}))

    def test_unknown_option(self):
        error_of(answers({"question_id": "next_goal", "option_id": "nope"}))

    def test_option_of_another_question(self):
        error_of(answers({"question_id": "next_goal", "option_id": "phone"}))

    def test_choice_question_requires_an_option(self):
        error_of(answers({"question_id": "next_goal"}))

    def test_choice_question_rejects_free_text(self):
        error_of(answers({"question_id": "next_goal", "option_id": "breaks", "text": "hi"}))

    def test_free_text_question_requires_text(self):
        error_of(answers({"question_id": q.FREE_TEXT_ID, "text": "   "}))
        error_of(answers({"question_id": q.FREE_TEXT_ID}))

    def test_free_text_question_rejects_an_option(self):
        error_of(answers({"question_id": q.FREE_TEXT_ID, "option_id": "x", "text": "hi"}))

    def test_duplicated_answer(self):
        item = {"question_id": "next_goal", "option_id": "breaks"}
        error_of(answers(item, item))

    def test_text_longer_than_the_limit_is_rejected_by_the_schema(self):
        from pydantic import ValidationError

        with pytest.raises(ValidationError):
            Answer(question_id=q.FREE_TEXT_ID, text="x" * 501)
