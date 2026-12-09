from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.validation.preconditions import validate_device_linked
from app.validation.validators import validate_datetime_range

from app.repositories import reading as readings_repository


from app.schemas.stats import GroupByCriteria, StatsInput
from app.models.user import User

def _naive_utc(value: datetime | str) -> datetime:
    """Postgres returns aware datetimes, SQLite (tests) ISO strings: compare all as UTC."""
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if value.tzinfo is not None:
        value = value.astimezone(timezone.utc).replace(tzinfo=None)
    return value


def _previous_bucket_start(start: datetime, group_by: GroupByCriteria) -> datetime:
    """Start of the calendar bucket right before the one starting at `start`."""
    if group_by is GroupByCriteria.MONTH:
        year, month = (start.year, start.month - 1) if start.month > 1 else (start.year - 1, 12)
        return start.replace(year=year, month=month, day=1)
    step = {
        GroupByCriteria.HOUR: timedelta(hours=1),
        GroupByCriteria.DAY: timedelta(days=1),
        GroupByCriteria.WEEK: timedelta(weeks=1),
    }[group_by]
    return start - step


def _valid_good_pct(row) -> float | None:
    """good / valid, or None when the bucket has no valid readings."""
    return row.good_readings / row.valid_readings if row.valid_readings else None


def compute_insights(
    db: Session,
    current_user: User,
    date_from: datetime,
    date_to: datetime,
    group_by: GroupByCriteria,
    with_previous: bool = True,
):
    """Aggregate the user's readings over an already-validated range.

    Shared by GET /stats and the recommendations (daily, questionnaire and
    weekly report), so they all see the most recent data.

    With `with_previous` every point also carries the good % of the calendar
    bucket right before it (`previous_good_pct`) and the difference
    (`good_pct_change`). The previous bucket is looked up by date, not by
    position, so gaps in the series are not compared against an older bucket,
    and the first point is compared too (one extra query for the bucket before
    the range).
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

    previous_pct: dict[datetime, float | None] = {}
    if with_previous and rows:
        previous_pct = {_naive_utc(r.start): _valid_good_pct(r) for r in rows}

        # the bucket before the first point may be outside the requested range
        first = _naive_utc(rows[0].start)
        before = _previous_bucket_start(first, group_by)
        if before not in previous_pct:
            outside = readings_repository.aggregate_readings(
                db,
                device_id,
                before.replace(tzinfo=timezone.utc),
                first.replace(tzinfo=timezone.utc) - timedelta(microseconds=1),
                group_by.value,
            )
            previous_pct[before] = _valid_good_pct(outside[0]) if outside else None

    series = []
    for r in rows:
        point = {
            **r._asdict(),
            "good_pct": r.good_readings / r.valid_readings if r.valid_readings else 0.0,
        }
        if with_previous:
            previous = previous_pct.get(_previous_bucket_start(_naive_utc(r.start), group_by))
            current = _valid_good_pct(r)
            point["previous_good_pct"] = previous
            point["good_pct_change"] = (
                current - previous if previous is not None and current is not None else None
            )
        series.append(point)

    return {"group_by": group_by, "series": series}


def calculate_user_stats(
    stats_criteria: StatsInput,
    db: Session,
    current_user: User
):
    # validate data range
    date_from, date_to = validate_datetime_range(stats_criteria.date_from, stats_criteria.date_to)

    return compute_insights(db, current_user, date_from, date_to, stats_criteria.group_by)

