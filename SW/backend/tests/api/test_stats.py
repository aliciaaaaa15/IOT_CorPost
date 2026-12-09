"""GET /stats (readings aggregated by hour / day / week / month).

Runs on SQLite: conftest emulates Postgres' date_trunc, so these tests check the
service/endpoint logic and the SQL shape, not Postgres' own date_trunc behaviour.
"""
from datetime import datetime, timezone

import pytest

from tests.helpers import OTHER_DEVICE_ID, VALID_DEVICE_ID, add_readings, error_code, headers_for, make_user


def epoch(y, m, d, h=0, mi=0, s=0):
    return int(datetime(y, m, d, h, mi, s, tzinfo=timezone.utc).timestamp())


def get_stats(client, headers, group_by="day", date_from="2026-01-01T00:00:00Z", date_to="2026-12-31T00:00:00Z"):
    return client.get(
        "/stats",
        params={"date_from": date_from, "date_to": date_to, "group_by": group_by},
        headers=headers,
    )


def start_of(bucket):
    """Bucket start as a naive datetime (Postgres returns aware, SQLite naive: compare as UTC)."""
    return datetime.fromisoformat(bucket["start"].replace("Z", "")).replace(tzinfo=None)


@pytest.fixture()
def seeded(db, device_user):
    """Monday 2026-03-02, two hours of data:
         10:05 OK  angle 10
         10:35 BAD angle 30
         10:50 INVALID angle 170   (must not count in valid / avg / max)
         11:10 OK  angle 20
    """
    add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 10, 5)], status=0, angle_deg=10.0)
    add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 10, 35)], status=1, angle_deg=30.0)
    add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 10, 50)], status=2, angle_deg=170.0)
    add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 11, 10)], status=0, angle_deg=20.0)


# --------------------------------------------------------------------- preconditions

class TestPreconditions:
    def test_requires_auth(self, client):
        r = client.get("/stats", params={"date_from": "2026-01-01", "date_to": "2026-01-02", "group_by": "day"})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_without_linked_device(self, client, db):
        user = make_user(db, device_id=None)
        r = get_stats(client, headers_for(user))
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_NOT_LINKED"

    def test_refresh_token_is_not_valid(self, client, device_user):
        assert get_stats(client, headers_for(device_user, token_type="refresh")).status_code == 401


# --------------------------------------------------------------------- aggregation

class TestAggregation:
    def test_group_by_hour(self, client, seeded, device_headers):
        body = get_stats(client, device_headers, "hour").json()
        assert body["group_by"] == "hour"
        first, second = body["series"]

        assert start_of(first) == datetime(2026, 3, 2, 10)
        assert first["total_readings"] == 3
        assert first["valid_readings"] == 2       # OK + BAD
        assert first["good_readings"] == 1
        assert first["bad_readings"] == 1
        assert first["invalid_readings"] == 1
        assert first["good_pct"] == pytest.approx(0.5)
        assert first["avg_angle_deg"] == pytest.approx(20.0)   # (10 + 30) / 2, the INVALID 170 is ignored
        assert first["max_angle_deg"] == pytest.approx(30.0)

        assert start_of(second) == datetime(2026, 3, 2, 11)
        assert second["total_readings"] == 1 and second["good_readings"] == 1
        assert second["good_pct"] == pytest.approx(1.0)
        assert second["avg_angle_deg"] == pytest.approx(20.0)

    def test_group_by_day_merges_the_hours(self, client, seeded, device_headers):
        series = get_stats(client, device_headers, "day").json()["series"]
        assert len(series) == 1
        day = series[0]
        assert start_of(day) == datetime(2026, 3, 2)
        assert day["total_readings"] == 4
        assert day["valid_readings"] == 3
        assert (day["good_readings"], day["bad_readings"], day["invalid_readings"]) == (2, 1, 1)
        assert day["good_pct"] == pytest.approx(2 / 3)
        assert day["avg_angle_deg"] == pytest.approx(20.0)  # (10 + 30 + 20) / 3
        assert day["max_angle_deg"] == pytest.approx(30.0)

    def test_group_by_week_starts_on_monday(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [
            epoch(2026, 3, 2, 8),    # Monday      -> week of 03-02
            epoch(2026, 3, 8, 23),   # Sunday      -> week of 03-02
            epoch(2026, 3, 9, 0, 0, 1),  # Monday  -> week of 03-09
        ])
        series = get_stats(client, device_headers, "week").json()["series"]
        assert [start_of(s) for s in series] == [datetime(2026, 3, 2), datetime(2026, 3, 9)]
        assert [s["total_readings"] for s in series] == [2, 1]

    def test_group_by_month(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 2, 28, 23), epoch(2026, 3, 1), epoch(2026, 3, 31, 23)])
        series = get_stats(client, device_headers, "month").json()["series"]
        assert [start_of(s) for s in series] == [datetime(2026, 2, 1), datetime(2026, 3, 1)]
        assert [s["total_readings"] for s in series] == [1, 2]

    def test_series_is_ordered_ascending(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 5, 3), epoch(2026, 5, 1), epoch(2026, 5, 2)])
        starts = [start_of(s) for s in get_stats(client, device_headers, "day").json()["series"]]
        assert starts == sorted(starts) and len(starts) == 3

    def test_bucket_with_only_invalid_readings(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 4, 1, 9), epoch(2026, 4, 1, 9, 10)], status=2, angle_deg=100.0)
        bucket = get_stats(client, device_headers, "day").json()["series"][0]
        assert bucket["total_readings"] == 2
        assert bucket["valid_readings"] == 0
        assert bucket["invalid_readings"] == 2
        assert bucket["good_pct"] == 0.0          # no division by zero
        assert bucket["avg_angle_deg"] is None
        assert bucket["max_angle_deg"] is None

    def test_response_shape(self, client, seeded, device_headers):
        body = get_stats(client, device_headers, "day").json()
        assert set(body) == {"group_by", "series"}
        assert set(body["series"][0]) == {
            "start", "total_readings", "valid_readings", "good_readings", "bad_readings",
            "invalid_readings", "good_pct", "previous_good_pct", "good_pct_change",
            "avg_angle_deg", "max_angle_deg",
        }


# --------------------------------------------------------------------- comparison with previous bucket

class TestPreviousBucket:
    def day(self, db, d, good, bad):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, d, 10, i) for i in range(good)], status=0, angle_deg=10.0)
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, d, 11, i) for i in range(bad)], status=1, angle_deg=30.0)

    def test_compares_with_the_day_before(self, client, db, device_user, device_headers):
        self.day(db, 2, good=5, bad=5)    # 50 %
        self.day(db, 3, good=8, bad=2)    # 80 %
        first, second = get_stats(client, device_headers, "day").json()["series"]
        assert first["previous_good_pct"] is None and first["good_pct_change"] is None
        assert second["previous_good_pct"] == pytest.approx(0.5)
        assert second["good_pct_change"] == pytest.approx(0.3)

    def test_first_point_uses_the_bucket_before_the_range(self, client, db, device_user, device_headers):
        self.day(db, 2, good=5, bad=5)    # 50 %, outside the range
        self.day(db, 3, good=3, bad=7)    # 30 %
        series = get_stats(client, device_headers, "day", "2026-03-03T00:00:00Z", "2026-03-03T23:59:59Z").json()["series"]
        assert len(series) == 1
        assert series[0]["previous_good_pct"] == pytest.approx(0.5)
        assert series[0]["good_pct_change"] == pytest.approx(-0.2)

    def test_gap_is_not_compared_with_an_older_bucket(self, client, db, device_user, device_headers):
        self.day(db, 2, good=5, bad=5)
        self.day(db, 4, good=8, bad=2)    # the 3rd has no data
        _, second = get_stats(client, device_headers, "day").json()["series"]
        assert second["previous_good_pct"] is None and second["good_pct_change"] is None

    def test_previous_bucket_without_valid_readings(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 9)], status=2, angle_deg=100.0)
        self.day(db, 3, good=8, bad=2)
        _, second = get_stats(client, device_headers, "day").json()["series"]
        assert second["previous_good_pct"] is None and second["good_pct_change"] is None

    def test_current_bucket_without_valid_readings(self, client, db, device_user, device_headers):
        self.day(db, 2, good=5, bad=5)
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 3, 9)], status=2, angle_deg=100.0)
        _, second = get_stats(client, device_headers, "day").json()["series"]
        assert second["good_pct"] == 0.0
        assert second["previous_good_pct"] == pytest.approx(0.5)
        assert second["good_pct_change"] is None

    def test_month_across_the_year_boundary(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2025, 12, 5, 10)], status=0, angle_deg=10.0)
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 1, 5, 10), epoch(2026, 1, 5, 11)], status=1, angle_deg=30.0)
        series = get_stats(client, device_headers, "month", "2026-01-01T00:00:00Z").json()["series"]
        assert series[0]["previous_good_pct"] == pytest.approx(1.0)
        assert series[0]["good_pct_change"] == pytest.approx(-1.0)

    def test_week_compares_with_the_previous_week(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 2, 8)], status=1, angle_deg=30.0)   # week 03-02: 0 %
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 9, 8)], status=0, angle_deg=10.0)   # week 03-09: 100 %
        _, second = get_stats(client, device_headers, "week").json()["series"]
        assert second["good_pct_change"] == pytest.approx(1.0)


# --------------------------------------------------------------------- filtering

class TestFiltering:
    def test_empty(self, client, device_headers):
        r = get_stats(client, device_headers)
        assert r.status_code == 200
        assert r.json() == {"group_by": "day", "series": []}

    def test_only_own_device(self, client, db, seeded, device_headers):
        add_readings(db, OTHER_DEVICE_ID, [epoch(2026, 3, 2, 10, 10)], status=1, angle_deg=99.0)
        day = get_stats(client, device_headers, "day").json()["series"][0]
        assert day["total_readings"] == 4
        assert day["max_angle_deg"] == pytest.approx(30.0)

    def test_range_is_inclusive_and_filters(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [
            epoch(2026, 6, 9, 23, 59, 59),   # before
            epoch(2026, 6, 10),              # == date_from
            epoch(2026, 6, 15),
            epoch(2026, 6, 20),              # == date_to
            epoch(2026, 6, 20, 0, 0, 1),     # after
        ])
        series = get_stats(client, device_headers, "month", "2026-06-10T00:00:00Z", "2026-06-20T00:00:00Z").json()["series"]
        assert len(series) == 1 and series[0]["total_readings"] == 3

    def test_offset_dates_are_converted_to_utc(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 6, 10, 0), epoch(2026, 6, 9, 23)])
        # 02:00+02:00 == 00:00Z -> the 23:00Z reading of the previous day is out
        series = get_stats(client, device_headers, "month", "2026-06-10T02:00:00+02:00", "2026-06-11T00:00:00Z").json()["series"]
        assert series[0]["total_readings"] == 1


# --------------------------------------------------------------------- query validation

class TestValidation:
    @pytest.mark.parametrize("group_by", ["hour", "day", "week", "month"])
    def test_every_group_by_is_accepted(self, client, device_headers, group_by):
        r = get_stats(client, device_headers, group_by)
        assert r.status_code == 200 and r.json()["group_by"] == group_by

    @pytest.mark.parametrize("group_by", ["year", "minute", "DAY", ""])
    def test_invalid_group_by(self, client, device_headers, group_by):
        r = get_stats(client, device_headers, group_by)
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    @pytest.mark.parametrize("missing", ["date_from", "date_to", "group_by"])
    def test_missing_param(self, client, device_headers, missing):
        params = {"date_from": "2026-01-01T00:00:00Z", "date_to": "2026-01-02T00:00:00Z", "group_by": "day"}
        del params[missing]
        r = client.get("/stats", params=params, headers=device_headers)
        assert r.status_code == 422
        assert missing in r.json()["error"]["message"]

    def test_unparsable_date(self, client, device_headers):
        assert get_stats(client, device_headers, date_from="yesterday").status_code == 422

    def test_from_after_to(self, client, device_headers):
        r = get_stats(client, device_headers, date_from="2026-02-01T00:00:00Z", date_to="2026-01-01T00:00:00Z")
        assert r.status_code == 400
        assert error_code(r) == "READING_DATE_RANGE_INVALID"

    def test_date_too_old(self, client, device_headers):
        r = get_stats(client, device_headers, date_from="2019-12-31T00:00:00Z")
        assert r.status_code == 400
        assert error_code(r) == "READING_DATE_TOO_OLD"

    def test_future_date_to_is_ok(self, client, device_headers):
        assert get_stats(client, device_headers, date_to="2999-01-01T00:00:00Z").status_code == 200


# --------------------------------------------------------------------- end to end

def test_batch_then_stats_roundtrip(client, device_headers):
    """Readings ingested through POST /readings/batch show up aggregated in GET /stats."""
    base = int(datetime.now(timezone.utc).timestamp()) - 3600
    readings = [
        dict(timestamp=base + i * 10, acc_x=0, acc_y=0, acc_z=1000, gyro_x=0, gyro_y=0, gyro_z=0,
             angle_deg=float(angle), status=status)
        for i, (angle, status) in enumerate([(10, 0), (20, 0), (30, 1), (150, 2)])
    ]
    assert client.post("/readings/batch", json={"readings": readings}, headers=device_headers).json()["inserted"] == 4

    from_ = datetime.fromtimestamp(base - 86400, tz=timezone.utc).isoformat()
    to = datetime.fromtimestamp(base + 86400, tz=timezone.utc).isoformat()
    series = client.get("/stats", params={"date_from": from_, "date_to": to, "group_by": "month"},
                        headers=device_headers).json()["series"]
    totals = {k: sum(s[k] for s in series) for k in ("total_readings", "valid_readings", "good_readings", "bad_readings", "invalid_readings")}
    assert totals == {"total_readings": 4, "valid_readings": 3, "good_readings": 2, "bad_readings": 1, "invalid_readings": 1}
