from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import get_current_user


from app.schemas.recommendations import (
    QuestionnaireAnswer,
    QuestionnaireStatement,
    WeeklyReportAcceptedResponse,
    WeeklyReportResponse,
    DailyRecommendationsResponse
)
from app.models.user import User
from app.services import recommendations as recommendations_service


router = APIRouter(
    prefix="/recommendations",
    tags=["Recommendations"],
)


@router.get("/daily", response_model=DailyRecommendationsResponse)
def get_daily_recommendations():
    pass


@router.get("/weekly/questionnaire", response_model=QuestionnaireStatement)
def get_questionnaire_statements(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.get_questionnaire_statements(db, current_user)


@router.post(
    "/weekly", 
    status_code=status.HTTP_202_ACCEPTED,
    response_model=WeeklyReportAcceptedResponse
)
def generate_weekly_report(
    data: QuestionnaireAnswer,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.generate_weekly_report(data, db, current_user)


@router.get("/weekly/{report_id}", response_model=WeeklyReportResponse)
def get_weekly_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return recommendations_service.get_weekly_report(db, current_user, report_id)