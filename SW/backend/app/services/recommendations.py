from datetime import datetime, timedelta, UTC

from sqlalchemy.orm import Session

from app.services import stats as stats_service

from app.schemas.stats import StatsInput, GroupByCriteria
from app.models.user import User

# Daily insights are calculated over the last 24 hours
DAILY_WINDOW = timedelta(hours=24)

# Thresholds over the percentage of good posture
GOOD_PCT_HIGH = 0.8     # >= 80% good posture
GOOD_PCT_MEDIUM = 0.5   # >= 50%


def get_daily_recommendations(
    db: Session,
    current_user: User,
):
    now = datetime.now(UTC)

    # daily insights (stats service). It also validates the user has a device linked.
    insights = stats_service.calculate_user_stats(
        StatsInput(
            date_from=now - DAILY_WINDOW,
            date_to=now,
            group_by=GroupByCriteria.DAY,
        ),
        db,
        current_user,
    )

    # the 24h window can cross midnight (UTC): add up the buckets
    valid_readings = sum(group["valid_readings"] for group in insights["series"])
    good_readings = sum(group["good_readings"] for group in insights["series"])

    return {"recommendations": _build_recommendations(valid_readings, good_readings)}


def _build_recommendations(valid_readings: int, good_readings: int) -> list[dict]:
    # no valid readings: nothing to recommend
    if valid_readings == 0:
        return []

    good_pct = good_readings / valid_readings

    if good_pct >= GOOD_PCT_HIGH:
        return [{
            "code": "POSTURE_GOOD",
            "message": "Great job! You kept a good posture today.",
        }]

    if good_pct >= GOOD_PCT_MEDIUM:
        return [{
            "code": "POSTURE_IMPROVABLE",
            "message": "Your posture was good most of the day, but it can still improve.",
        }]

    return [{
        "code": "POSTURE_POOR",
        "message": "Your posture was bad most of the day. Try to stretch and adjust your position more often.",
    }]