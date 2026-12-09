from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import get_current_user


from app.schemas.recommendations import DailyRecommendationsResponse

from app.services import recommendations as recommendations_service

from app.models.user import User


from app.schemas.recommendations import (
    QuestionnaireAnswer,
    QuestionnaireStatement,
    WeeklyReportResponse,
    DailyRecommendationsResponse
)
from app.models.user import User
from app.services import recommendations as recommendations_service


router = APIRouter(
    prefix="/recommendations",
    tags=["Recommendations"],
)


@router.get(
    "/daily",
    status_code=status.HTTP_200_OK,
    response_model=DailyRecommendationsResponse,
)
def get_daily_recommendations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return recommendations_service.get_daily_recommendations(db, current_user)


@router.get("/weekly/questionnaire", response_model=QuestionnaireStatement)
def get_questionnaire_statements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.get_questionnaire_statements(db, current_user)


@router.post(
    "/weekly", 
    status_code=status.HTTP_202_ACCEPTED,
    response_model=WeeklyReportResponse
)
def generate_weekly_report(
    data: QuestionnaireAnswer,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.generate_weekly_report(data, background_tasks, db, current_user)


@router.get("/weekly", response_model=WeeklyReportResponse)
def get_weekly_report(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.get_weekly_report(db, current_user)


# declared after /weekly/questionnaire so that "questionnaire" is not taken as a report_id
@router.get("/weekly/{report_id}", response_model=WeeklyReportResponse)
def get_weekly_report_by_id(
    report_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.get_weekly_report_by_id(report_id, db, current_user)
