"""GET /recommendations/daily (recommendations from the last 24h of readings)."""
from datetime import datetime, timedelta, timezone

import pytest

from tests.helpers import VALID_DEVICE_ID, add_readings, error_code, headers_for, make_user


def get_daily(client, headers):
    return client.get("/recommendations/daily", headers=headers)


def minutes_ago(n):
    return datetime.now(timezone.utc) - timedelta(minutes=n)


class TestPreconditions:
    def test_requires_auth(self, client):
        r = client.get("/recommendations/daily")
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_without_linked_device(self, client, db):
        user = make_user(db, device_id=None)
        r = get_daily(client, headers_for(user))
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_NOT_LINKED"

    def test_refresh_token_is_not_valid(self, client, device_user):
        assert get_daily(client, headers_for(device_user, token_type="refresh")).status_code == 401


class TestRecommendations:
    def test_no_readings_returns_empty_list(self, client, device_user, device_headers):
        r = get_daily(client, device_headers)
        assert r.status_code == 200
        assert r.json() == {"recommendations": []}

    def test_only_invalid_readings_returns_empty_list(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(10), minutes_ago(20)], status=2)
        assert get_daily(client, device_headers).json() == {"recommendations": []}

    def test_good_posture(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(1, 10)], status=0)
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(30)], status=1)   # 90% good
        codes = [x["code"] for x in get_daily(client, device_headers).json()["recommendations"]]
        assert codes == ["POSTURE_GOOD", "TAKE_BREAKS"]

    def test_improvable_posture(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(1, 7)], status=0)
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(30, 34)], status=1)  # 60% good
        codes = [x["code"] for x in get_daily(client, device_headers).json()["recommendations"]]
        assert codes == ["POSTURE_IMPROVABLE", "TAKE_BREAKS"]

    def test_poor_posture(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(1, 3)], status=0)
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(30, 38)], status=1)  # 20% good
        body = get_daily(client, device_headers).json()
        assert [x["code"] for x in body["recommendations"]] == ["POSTURE_POOR", "TAKE_BREAKS"]
        assert body["recommendations"][0]["message"]

    def test_ignores_readings_older_than_24h(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(60 * 30 + m) for m in range(5)], status=1)
        assert get_daily(client, device_headers).json() == {"recommendations": []}

    def test_ignores_readings_of_other_devices(self, client, db, device_user, device_headers):
        add_readings(db, "FEDCBA9876543210", [minutes_ago(5)], status=1)
        assert get_daily(client, device_headers).json() == {"recommendations": []}

    def test_points_out_the_worst_time_of_day(self, client, db, device_user, device_headers):
        # same hour for all, so they fall in one time slot
        hour = minutes_ago(120).replace(minute=0, second=0, microsecond=0)
        add_readings(db, VALID_DEVICE_ID, [hour + timedelta(seconds=i) for i in range(20)], status=1)
        codes = [x["code"] for x in get_daily(client, device_headers).json()["recommendations"]]
        assert codes == ["POSTURE_POOR", "WORST_TIME_OF_DAY"]

    @pytest.mark.parametrize("before,now,code", [(1, 0, "POSTURE_TREND_UP"), (0, 1, "POSTURE_TREND_DOWN")])
    def test_compares_with_the_previous_24h(self, client, db, device_user, device_headers, before, now, code):
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(60 * 30) + timedelta(seconds=i) for i in range(20)], status=before)
        add_readings(db, VALID_DEVICE_ID, [minutes_ago(m) for m in range(1, 6)], status=now)
        codes = [x["code"] for x in get_daily(client, device_headers).json()["recommendations"]]
        assert len(codes) == 3 and codes[-1] == code
