from sqlalchemy.orm import Session

from app.core.date_ranges import weekly_dates, weekly_range
from app.core.exceptions import ConflictException, NotFoundException
from app.core.response_codes import ResponseCode
from app.validation.preconditions import validate_premium, validate_data_consent
from app.services.stats import compute_insights
from app.repositories import report as report_repository

from app.schemas.stats import GroupByCriteria
from app.schemas.recommendations import (
    QuestionnaireAnswer,
    QuestionnaireStatement,
)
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

    # generate weekly insights
    date_from, date_to = weekly_range()
    insights = compute_insights(db, current_user, date_from, date_to, GroupByCriteria.WEEK)

    # generate questionnarie

    pass



def generate_weekly_report(
    data: QuestionnaireAnswer,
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
        # if this reports generation failed, delete and allow another to be created    
        report_repository.delete(db, report)

    # generate weekly insights
    date_from, date_to = weekly_range()
    insights = compute_insights(db, current_user, date_from, date_to, GroupByCriteria.WEEK)


    # generate new report using the questionnaire and insights data

    pass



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
