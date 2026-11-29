"""Daily and weekly date ranges, always in UTC.

`now` is optional so tests can pass a fixed instant.
"""

from datetime import date, datetime, time, timedelta, timezone


def _utc_today(now: datetime | None = None) -> date:
    return (now or datetime.now(timezone.utc)).astimezone(timezone.utc).date()


def _day_bounds(day: date) -> tuple[datetime, datetime]:
    """Start and end of a day, both inclusive: 00:00:00 to 23:59:59.999999 UTC."""
    start = datetime.combine(day, time.min, tzinfo=timezone.utc)
    end = datetime.combine(day, time.max, tzinfo=timezone.utc)
    return start, end


def daily_range(now: datetime | None = None) -> tuple[datetime, datetime]:
    """Today, from 00:00 UTC to the end of the day."""
    return _day_bounds(_utc_today(now))


def weekly_range(now: datetime | None = None) -> tuple[datetime, datetime]:
    """Current calendar week, from Monday 00:00 UTC to Sunday 23:59:59.999999 UTC."""
    today = _utc_today(now)
    monday = today - timedelta(days=today.weekday())  # weekday(): Monday = 0
    sunday = monday + timedelta(days=6)

    week_start, _ = _day_bounds(monday)
    _, week_end = _day_bounds(sunday)
    return week_start, week_end


def weekly_dates(now: datetime | None = None) -> tuple[date, date]:
    """Monday and Sunday as dates, to match WeeklyReport.week_start / week_end."""
    start, end = weekly_range(now)
    return start.date(), end.date()
