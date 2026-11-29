from datetime import datetime

from sqlalchemy.orm import Session

from app.validation.preconditions import validate_device_linked
from app.validation.validators import validate_datetime_range

from app.repositories import reading as readings_repository


from app.schemas.stats import GroupByCriteria, StatsInput
from app.models.user import User

def compute_insights(
    db: Session,
    current_user: User,
    date_from: datetime,
    date_to: datetime,
    group_by: GroupByCriteria,
):
    """Aggregate the user's readings over an already-validated range.

    Shared by GET /stats and the recommendations (daily, questionnaire and
    weekly report), so they all see the most recent data.
    """
    device_id = validate_device_linked(current_user)

    # aggregate readings
    rows = readings_repository.aggregate_readings(
        db,
        device_id,
        date_from,
        date_to,
        group_by.value,
    )

    return {
        "group_by": group_by,
        "series": [
            {
                **r._asdict(),
                "good_pct": r.good_readings / r.valid_readings if r.valid_readings else 0.0,
            }
            for r in rows
        ],
    }


def calculate_user_stats(
    stats_criteria: StatsInput,
    db: Session,
    current_user: User
):
    # validate data range
    date_from, date_to = validate_datetime_range(stats_criteria.date_from, stats_criteria.date_to)

    return compute_insights(db, current_user, date_from, date_to, stats_criteria.group_by)

