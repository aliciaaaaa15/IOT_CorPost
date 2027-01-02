from datetime import UTC, datetime, timedelta, timezone
from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.core.date_ranges import weekly_dates, weekly_range
from app.core.exceptions import ConflictException, NotFoundException
from app.core.response_codes import ResponseCode
from app.models.report import WeeklyReport
from app.models.user import User
from app.repositories import report as report_repository
from app.schemas.recommendations import QuestionnaireAnswer
from app.schemas.stats import GroupByCriteria
from app.services import questionnaire, weekly_report
from app.services.stats import compute_insights
from app.validation.preconditions import validate_data_consent, validate_premium

# Daily insights are calculated over the last 24 hours
DAILY_WINDOW = timedelta(hours=24)

# Thresholds over the percentage of good posture
GOOD_PCT_HIGH = 0.8     # >= 80% good posture
GOOD_PCT_MEDIUM = 0.5   # >= 50%
# Change against the previous 24 hours that is worth telling the user
TREND_CHANGE = 0.10

# Valid readings this week needed to generate a weekly report
MIN_WEEKLY_VALID_READINGS = 60

# A report pending for longer than this is considered abandoned (the server restarted or
# died while the LLM was working): it counts as failed, so the user can generate it again
PENDING_TIMEOUT = timedelta(minutes=5)


def _effective_status(report: WeeklyReport) -> str:
    """The stored status, except that an abandoned `pending` report is reported as `failed`."""
    if report.status == "pending":
        created = report.created_at
        if created.tzinfo is None:  # SQLite (tests) does not keep the time zone
            created = created.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) - created > PENDING_TIMEOUT:
            return "failed"
    return report.status


def get_daily_recommendations(
    db: Session,
    current_user: User,
):
    now = datetime.now(UTC)
    since = now - DAILY_WINDOW

    # hourly, to find the worst time of day. It also validates the user has a device linked.
    current = compute_insights(db, current_user, since, now, GroupByCriteria.HOUR, with_previous=False)
    # the 24 hours before, to compare
    previous = compute_insights(
        db, current_user, since - DAILY_WINDOW, since - timedelta(microseconds=1),
        GroupByCriteria.DAY, with_previous=False,
    )

    metrics = questionnaire.compute_weekly_metrics(current["series"], previous["series"])

    return {"recommendations": _build_recommendations(metrics)}


def _build_recommendations(metrics: questionnaire.WeeklyMetrics) -> list[dict]:
    """Two recommendations, plus a third one when posture changed noticeably."""
    # no valid readings: nothing to recommend
    if metrics.good_pct is None:
        return []

    recommendations = [_overall_recommendation(metrics.good_pct)]

    # a time of day is only singled out if it has enough readings and room to improve
    if metrics.worst_slot is not None and metrics.worst_slot_pct < GOOD_PCT_HIGH:
        phrase = next(text for name, _, _, text in questionnaire.SLOTS if name == metrics.worst_slot)
        recommendations.append({
            "code": "WORST_TIME_OF_DAY",
            "message": f"Your posture was worst {phrase}. Check how you are sitting at that time.",
        })
    else:
        recommendations.append({
            "code": "TAKE_BREAKS",
            "message": "Stand up and move for a couple of minutes every hour.",
        })

    if metrics.previous_good_pct is not None:
        change = metrics.good_pct - metrics.previous_good_pct
        if change >= TREND_CHANGE:
            recommendations.append({
                "code": "POSTURE_TREND_UP",
                "message": "Your posture improved compared with the previous day. Keep it up!",
            })
        elif change <= -TREND_CHANGE:
            recommendations.append({
                "code": "POSTURE_TREND_DOWN",
                "message": "Your posture was worse than the previous day. Take a moment to adjust your position.",
            })

    return recommendations


def _overall_recommendation(good_pct: float) -> dict:
    if good_pct >= GOOD_PCT_HIGH:
        return {
            "code": "POSTURE_GOOD",
            "message": "Great job! You kept a good posture today.",
        }

    if good_pct >= GOOD_PCT_MEDIUM:
        return {
            "code": "POSTURE_IMPROVABLE",
            "message": "Your posture was good most of the day, but it can still improve.",
        }

    return {
        "code": "POSTURE_POOR",
        "message": "Your posture was bad most of the day. Try to stretch and adjust your position more often.",
    }


def get_questionnaire_statements(
    db: Session,
    current_user: User
):
    # validate user can do the requested action
    # no consent needed here: nothing is sent to the AI until the report is generated
    validate_premium(current_user)

    # calculate the data range
    week_start, week_end = weekly_dates()

    # verify weekly questionaire has not been already created
    report = report_repository.get_weekly_report(db, current_user)

    if report:
        if report.week_start == week_start and _effective_status(report) != "failed":
            raise ConflictException(
                code=ResponseCode.WEEKLY_REPORT_ALREADY_GENERATED,
                message="Weekly report already generated."
            )

    # generate the questions that fit this week's insights
    metrics = _compute_weekly_metrics(db, current_user)
    _validate_enough_data(metrics)

    return {"questions": questionnaire.build_questionnaire(metrics, week_start)}


def generate_weekly_report(
    data: QuestionnaireAnswer,
    background_tasks: BackgroundTasks,
    db: Session,
    current_user: User
):
    # validate user can do the requested action
    validate_premium(current_user)
    validate_data_consent(current_user)

    # calculate the data range
    week_start, week_end = weekly_dates()

    # verify weekly questionaire has not been already created
    report = report_repository.get_weekly_report(db, current_user)

    if report:
        # if report for this week has been generated or is being generated raise conflict
        if report.week_start == week_start and _effective_status(report) != "failed":
            raise ConflictException(
                code=ResponseCode.WEEKLY_REPORT_ALREADY_GENERATED,
                message="Weekly report already generated."
            )

    # weekly insights; also validates the answers before anything is deleted
    metrics = _compute_weekly_metrics(db, current_user)
    _validate_enough_data(metrics)
    answers = questionnaire.render_answers(data, metrics)

    # if the previous report is from an older week or its generation failed, delete it
    if report:
        report_repository.delete(db, report)

    # the report is created as pending and the LLM is called after the response is sent
    new_report = report_repository.create(db, WeeklyReport(
        user_id=current_user.id,
        status="pending",
        week_start=week_start,
        week_end=week_end,
        created_at=datetime.now(timezone.utc),
    ))
    llm_input = weekly_report.build_llm_input(metrics, answers, week_start, week_end)
    background_tasks.add_task(weekly_report.run_report_job, new_report.id, llm_input)

    return {"status": new_report.status, "report": None}



def get_weekly_report(
    db: Session,
    current_user: User
):
    # validate user can do the requested action
    validate_premium(current_user)

    week_start, _ = weekly_dates()
    report = report_repository.get_weekly_report(db, current_user)

    # a report from a previous week is stale: the user has none for this week
    if report is None or report.week_start < week_start:
        raise NotFoundException(
            code=ResponseCode.WEEKLY_REPORT_NOT_FOUND,
            message="No weekly report for the current week.",
        )

    return {"status": _effective_status(report), "report": report.report_content}


def _validate_enough_data(metrics: questionnaire.WeeklyMetrics) -> None:
    """A report without data would be generic and use up the only one of the week."""
    if metrics.valid_readings < MIN_WEEKLY_VALID_READINGS:
        raise ConflictException(
            code=ResponseCode.WEEKLY_NOT_ENOUGH_DATA,
            message="Not enough data this week yet. Keep wearing your clip and try again later.",
        )


def _compute_weekly_metrics(db: Session, current_user: User) -> questionnaire.WeeklyMetrics:
    """Insights of this week (hourly) and of the previous one (weekly), as questionnaire metrics."""
    date_from, date_to = weekly_range()
    prev_from, prev_to = weekly_range(datetime.now(timezone.utc) - timedelta(days=7))

    # the current week is hourly (slots and weekdays); the previous one only needs its
    # totals, so a single weekly bucket is enough
    current = compute_insights(db, current_user, date_from, date_to, GroupByCriteria.HOUR, with_previous=False)
    previous = compute_insights(db, current_user, prev_from, prev_to, GroupByCriteria.WEEK, with_previous=False)

    return questionnaire.compute_weekly_metrics(current["series"], previous["series"])