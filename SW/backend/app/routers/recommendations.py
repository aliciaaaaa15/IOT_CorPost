from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.security import get_current_user

from app.schemas.recommendations import DailyRecommendationsResponse

from app.services import recommendations as recommendations_service

from app.models.user import User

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
