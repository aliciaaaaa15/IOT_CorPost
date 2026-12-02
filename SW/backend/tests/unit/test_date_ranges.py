from datetime import date, datetime, timedelta, timezone

from app.core.date_ranges import daily_range, weekly_dates, weekly_range

UTC = timezone.utc


def test_daily_range_covers_the_whole_utc_day():
    start, end = daily_range(datetime(2026, 11, 25, 14, 30, tzinfo=UTC))

    assert start == datetime(2026, 11, 25, 0, 0, 0, tzinfo=UTC)
    assert end == datetime(2026, 11, 25, 23, 59, 59, 999999, tzinfo=UTC)


def test_weekly_range_from_midweek():
    # 2026-11-25 is a Wednesday
    start, end = weekly_range(datetime(2026, 11, 25, 14, 30, tzinfo=UTC))

    assert start == datetime(2026, 11, 23, 0, 0, tzinfo=UTC)  # Monday
    assert end == datetime(2026, 11, 29, 23, 59, 59, 999999, tzinfo=UTC)  # Sunday


def test_weekly_range_monday_and_sunday_belong_to_their_own_week():
    monday = datetime(2026, 11, 23, 0, 0, tzinfo=UTC)
    sunday = datetime(2026, 11, 29, 23, 59, 59, tzinfo=UTC)

    assert weekly_range(monday) == weekly_range(sunday)
    assert weekly_range(sunday + timedelta(seconds=1))[0] == datetime(2026, 11, 30, tzinfo=UTC)


def test_weekly_range_uses_utc_for_aware_non_utc_input():
    # 2026-11-29 23:30 in UTC-2 is already Monday 2026-11-30 01:30 UTC
    local = datetime(2026, 11, 29, 23, 30, tzinfo=timezone(timedelta(hours=-2)))

    assert weekly_dates(local) == (date(2026, 11, 30), date(2026, 12, 6))


def test_weekly_dates_match_the_week_columns():
    assert weekly_dates(datetime(2026, 11, 25, tzinfo=UTC)) == (
        date(2026, 11, 23),
        date(2026, 11, 29),
    )


def test_defaults_to_the_current_time():
    start, end = weekly_range()

    assert start <= datetime.now(UTC) <= end
