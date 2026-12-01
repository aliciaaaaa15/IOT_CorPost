from datetime import datetime, timedelta, timezone

from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.core.date_ranges import weekly_dates, weekly_range
from app.core.exceptions import ConflictException, NotFoundException
from app.core.response_codes import ResponseCode
from app.validation.preconditions import validate_premium, validate_data_consent
from app.services.stats import compute_insights
from app.services import questionnaire, weekly_report
from app.repositories import report as report_repository

from app.schemas.stats import GroupByCriteria
from app.schemas.recommendations import QuestionnaireAnswer
from app.models.report import WeeklyReport
from app.models.user import User


def get_questionnaire_statements(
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
        if report.week_start == week_start and report.status != "failed":
            raise ConflictException(
                code=ResponseCode.WEEKLY_REPORT_ALREADY_GENERATED,
                message="Weekly report already generated."
            )

    # generate the questions that fit this week's insights
    metrics = _compute_weekly_metrics(db, current_user)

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
        if report.week_start == week_start and report.status != "failed":
            raise ConflictException(
                code=ResponseCode.WEEKLY_REPORT_ALREADY_GENERATED,
                message="Weekly report already generated."
            )

    # weekly insights; also validates the answers before anything is deleted
    metrics = _compute_weekly_metrics(db, current_user)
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

    return {"status": report.status, "report": report.report_content}


def _compute_weekly_metrics(db: Session, current_user: User) -> questionnaire.WeeklyMetrics:
    """Insights of this week (hourly) and of the previous one (weekly), as questionnaire metrics."""
    date_from, date_to = weekly_range()
    prev_from, prev_to = weekly_range(datetime.now(timezone.utc) - timedelta(days=7))

    # the current week is hourly (slots and weekdays); the previous one only needs its
    # totals, so a single weekly bucket is enough
    current = compute_insights(db, current_user, date_from, date_to, GroupByCriteria.HOUR, with_previous=False)
    previous = compute_insights(db, current_user, prev_from, prev_to, GroupByCriteria.WEEK, with_previous=False)

    return questionnaire.compute_weekly_metrics(current["series"], previous["series"])
