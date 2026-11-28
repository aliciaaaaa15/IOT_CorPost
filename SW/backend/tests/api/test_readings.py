"""POST /readings/batch and GET /readings."""
from datetime import datetime, timezone

import pytest

from app.models.reading import Reading
from app.schemas.readings import MAX_BATCH_READINGS
from tests.helpers import (
    OTHER_DEVICE_ID, VALID_DEVICE_ID, add_readings, error_code, headers_for, make_user,
    reading_payload,
)

NOW = int(datetime.now(timezone.utc).timestamp())


def post_batch(client, headers, *readings):
    return client.post("/readings/batch", json={"readings": list(readings)}, headers=headers)


def get_readings(client, headers, date_from="2026-01-01T00:00:00Z", date_to="2026-12-31T00:00:00Z"):
    return client.get("/readings", params={"date_from": date_from, "date_to": date_to}, headers=headers)


def epoch(y, m, d, h=0, mi=0, s=0):
    return int(datetime(y, m, d, h, mi, s, tzinfo=timezone.utc).timestamp())


# ----------------------------------------------------------------- auth / preconditions

class TestPreconditions:
    def test_batch_requires_auth(self, client):
        r = client.post("/readings/batch", json={"readings": [reading_payload()]})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_load_requires_auth(self, client):
        r = client.get("/readings", params={"date_from": "2026-01-01", "date_to": "2026-01-02"})
        assert r.status_code == 401
        assert error_code(r) == "INVALID_TOKEN"

    def test_batch_without_linked_device(self, client, db):
        user = make_user(db, device_id=None)
        r = post_batch(client, headers_for(user), reading_payload())
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_NOT_LINKED"
        assert db.query(Reading).count() == 0

    def test_load_without_linked_device(self, client, db):
        user = make_user(db, device_id=None)
        r = get_readings(client, headers_for(user))
        assert r.status_code == 409
        assert error_code(r) == "DEVICE_NOT_LINKED"

    def test_refresh_token_is_not_valid(self, client, device_user):
        r = get_readings(client, headers_for(device_user, token_type="refresh"))
        assert r.status_code == 401


# ----------------------------------------------------------------- POST /readings/batch

class TestStoreBatch:
    def test_ok_and_persisted_with_users_device(self, client, db, device_headers):
        p = reading_payload(ts=NOW - 100)
        r = post_batch(client, device_headers, p)
        assert r.status_code == 200
        assert r.json() == {"inserted": 1, "duplicated": 0, "rejected": []}

        row = db.query(Reading).one()
        assert row.device_id == VALID_DEVICE_ID  # taken from the user, never from the payload
        assert row.timestamp.replace(tzinfo=timezone.utc) == datetime.fromtimestamp(NOW - 100, tz=timezone.utc)
        assert (row.acc_x, row.acc_y, row.acc_z) == (10, -20, 1000)
        assert (row.gyro_x, row.gyro_y, row.gyro_z) == (1, -1, 0)
        assert row.angle_deg == pytest.approx(45.5)
        assert row.status == 0

    def test_many_readings(self, client, db, device_headers):
        ps = [reading_payload(ts=NOW - 100 - i) for i in range(MAX_BATCH_READINGS)]
        r = post_batch(client, device_headers, *ps)
        assert r.json()["inserted"] == MAX_BATCH_READINGS
        assert db.query(Reading).count() == MAX_BATCH_READINGS

    def test_resending_the_same_batch_counts_duplicates(self, client, db, device_headers):
        ps = [reading_payload(ts=NOW - 100 - i) for i in range(3)]
        post_batch(client, device_headers, *ps)
        r = post_batch(client, device_headers, *ps)
        assert r.json() == {"inserted": 0, "duplicated": 3, "rejected": []}
        assert db.query(Reading).count() == 3

    def test_partially_duplicated(self, client, db, device_headers):
        post_batch(client, device_headers, reading_payload(ts=NOW - 100))
        r = post_batch(client, device_headers, reading_payload(ts=NOW - 100), reading_payload(ts=NOW - 200))
        assert r.json() == {"inserted": 1, "duplicated": 1, "rejected": []}

    def test_duplicate_inside_the_same_batch(self, client, db, device_headers):
        r = post_batch(client, device_headers, reading_payload(ts=NOW - 100), reading_payload(ts=NOW - 100))
        assert r.status_code == 200
        assert r.json()["inserted"] == 1 and r.json()["duplicated"] == 1
        assert db.query(Reading).count() == 1

    def test_same_timestamp_on_different_devices_is_not_a_duplicate(self, client, db, device_headers):
        other = make_user(db, email="b@example.com", username="bbb", device_id=OTHER_DEVICE_ID)
        post_batch(client, device_headers, reading_payload(ts=NOW - 100))
        r = post_batch(client, headers_for(other), reading_payload(ts=NOW - 100))
        assert r.json()["inserted"] == 1
        assert db.query(Reading).count() == 2

    def test_rejected_readings_are_reported_and_not_stored(self, client, db, device_headers):
        good = reading_payload(ts=NOW - 100)
        bad_status = reading_payload(ts=NOW - 200, status=7)
        bad_angle = reading_payload(ts=NOW - 300, angle_deg=200.0)
        r = post_batch(client, device_headers, good, bad_status, bad_angle)
        assert r.status_code == 200
        body = r.json()
        assert body["inserted"] == 1 and body["duplicated"] == 0
        assert body["rejected"] == [
            {"timestamp": NOW - 200, "code": "READING_STATUS_INVALID"},
            {"timestamp": NOW - 300, "code": "READING_ANGLE_OUT_OF_RANGE"},
        ]
        assert db.query(Reading).count() == 1

    def test_all_rejected(self, client, db, device_headers):
        r = post_batch(client, device_headers, reading_payload(status=9), reading_payload(ts=NOW - 5, status=9))
        assert r.status_code == 200
        assert r.json()["inserted"] == 0 and r.json()["duplicated"] == 0
        assert len(r.json()["rejected"]) == 2
        assert db.query(Reading).count() == 0

    @pytest.mark.parametrize("overrides,code", [
        ({"acc_x": 5000}, "READING_ACC_TOO_LARGE"),
        ({"acc_y": -5000}, "READING_ACC_TOO_SMALL"),
        ({"gyro_z": 40000}, "READING_GYRO_TOO_LARGE"),
        ({"gyro_x": -40000}, "READING_GYRO_TOO_SMALL"),
        ({"timestamp": 1000}, "READING_TIMESTAMP_TOO_OLD"),
        ({"timestamp": NOW + 10_000}, "READING_TIMESTAMP_IN_FUTURE"),
    ])
    def test_rejection_codes(self, client, device_headers, overrides, code):
        r = post_batch(client, device_headers, reading_payload(**overrides))
        assert r.json()["rejected"][0]["code"] == code

    def test_future_tolerance_accepts_small_clock_drift(self, client, device_headers):
        r = post_batch(client, device_headers, reading_payload(ts=NOW + 60))
        assert r.json()["inserted"] == 1

    # --- request schema (422, nothing is processed) ---
    def test_empty_batch(self, client, device_headers):
        r = client.post("/readings/batch", json={"readings": []}, headers=device_headers)
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_batch_too_big(self, client, device_headers):
        ps = [reading_payload(ts=NOW - 100 - i) for i in range(MAX_BATCH_READINGS + 1)]
        assert post_batch(client, device_headers, *ps).status_code == 422

    def test_missing_readings_key(self, client, device_headers):
        assert client.post("/readings/batch", json={}, headers=device_headers).status_code == 422

    def test_missing_field(self, client, device_headers):
        p = reading_payload()
        del p["gyro_y"]
        r = post_batch(client, device_headers, p)
        assert r.status_code == 422
        assert "gyro_y" in r.json()["error"]["message"]

    @pytest.mark.parametrize("overrides", [
        {"timestamp": "1767225600"},   # str
        {"timestamp": 1767225600.5},   # float for an int field
        {"acc_x": "10"},
        {"acc_z": 10.5},
        {"status": True},
        {"angle_deg": "45"},
    ])
    def test_strict_types(self, client, device_headers, overrides):
        r = post_batch(client, device_headers, reading_payload(**overrides))
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_one_malformed_reading_fails_the_whole_request(self, client, db, device_headers):
        r = post_batch(client, device_headers, reading_payload(ts=NOW - 100), reading_payload(acc_x="bad"))
        assert r.status_code == 422
        assert db.query(Reading).count() == 0

    def test_readings_of_other_users_are_not_touched(self, client, db, device_headers):
        add_readings(db, OTHER_DEVICE_ID, [NOW - 100])
        post_batch(client, device_headers, reading_payload(ts=NOW - 100))
        assert db.query(Reading).filter_by(device_id=OTHER_DEVICE_ID).count() == 1
        assert db.query(Reading).filter_by(device_id=VALID_DEVICE_ID).count() == 1


# ----------------------------------------------------------------- GET /readings

class TestLoadReadings:
    def test_empty(self, client, device_headers):
        r = get_readings(client, device_headers)
        assert r.status_code == 200
        assert r.json() == {"readings": [], "next_cursor": None}

    def test_returns_simplified_fields_sorted_ascending(self, client, db, device_user, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 3, 1)], angle_deg=30.0, status=1)
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 2, 1)], angle_deg=10.0, status=0)
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 4, 1)], angle_deg=50.0, status=2)

        body = get_readings(client, device_headers).json()
        assert [r["angle_deg"] for r in body["readings"]] == [10.0, 30.0, 50.0]
        assert [r["status"] for r in body["readings"]] == [0, 1, 2]
        assert set(body["readings"][0]) == {"timestamp", "angle_deg", "status"}  # raw sensor data is not exposed
        assert body["next_cursor"] is None

    def test_only_own_device(self, client, db, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 2, 1)], angle_deg=11.0)
        add_readings(db, OTHER_DEVICE_ID, [epoch(2026, 2, 2)], angle_deg=99.0)
        angles = [r["angle_deg"] for r in get_readings(client, device_headers).json()["readings"]]
        assert angles == [11.0]

    def test_range_is_inclusive_and_filters(self, client, db, device_headers):
        add_readings(db, VALID_DEVICE_ID, [
            epoch(2026, 1, 9, 23, 59, 59),   # before
            epoch(2026, 1, 10),              # == date_from
            epoch(2026, 1, 15),              # inside
            epoch(2026, 1, 20),              # == date_to
            epoch(2026, 1, 20, 0, 0, 1),     # after
        ])
        body = get_readings(client, device_headers, "2026-01-10T00:00:00Z", "2026-01-20T00:00:00Z").json()
        assert len(body["readings"]) == 3

    def test_offset_dates_are_converted_to_utc(self, client, db, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 1, 10, 0, 0, 0), epoch(2026, 1, 9, 23, 0, 0)])
        # 02:00+02:00 == 00:00Z -> the 23:00Z reading of the day before is excluded
        r = get_readings(client, device_headers, "2026-01-10T02:00:00+02:00", "2026-01-11T00:00:00Z")
        assert len(r.json()["readings"]) == 1

    def test_naive_dates_are_assumed_utc(self, client, db, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 1, 10, 12)])
        r = get_readings(client, device_headers, "2026-01-10T00:00:00", "2026-01-11T00:00:00")
        assert len(r.json()["readings"]) == 1

    # --- pagination: 100 per page, next_cursor = timestamp of the first reading of the next page ---
    def test_exactly_one_page_has_no_cursor(self, client, db, device_headers):
        add_readings(db, VALID_DEVICE_ID, [epoch(2026, 5, 1) + i for i in range(100)])
        body = get_readings(client, device_headers).json()
        assert len(body["readings"]) == 100
        assert body["next_cursor"] is None

    def test_next_cursor_and_following_page(self, client, db, device_headers):
        base = epoch(2026, 5, 1)
        add_readings(db, VALID_DEVICE_ID, [base + i for i in range(150)])

        first = get_readings(client, device_headers).json()
        assert len(first["readings"]) == 100
        assert first["next_cursor"] is not None

        # the cursor is the first reading NOT returned
        second = get_readings(client, device_headers, date_from=first["next_cursor"]).json()
        assert len(second["readings"]) == 50
        assert second["next_cursor"] is None
        assert second["readings"][0]["timestamp"][:19] == first["next_cursor"][:19]

        # no reading lost or repeated across pages
        stamps = [r["timestamp"] for r in first["readings"] + second["readings"]]
        assert len(set(stamps)) == 150

    # --- query validation ---
    @pytest.mark.parametrize("params", [
        {},
        {"date_from": "2026-01-01T00:00:00Z"},
        {"date_to": "2026-01-01T00:00:00Z"},
    ])
    def test_missing_params(self, client, device_headers, params):
        r = client.get("/readings", params=params, headers=device_headers)
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_unparsable_date(self, client, device_headers):
        r = get_readings(client, device_headers, date_from="yesterday")
        assert r.status_code == 422
        assert error_code(r) == "VALIDATION_ERROR"

    def test_from_after_to(self, client, device_headers):
        r = get_readings(client, device_headers, "2026-02-01T00:00:00Z", "2026-01-01T00:00:00Z")
        assert r.status_code == 400
        assert error_code(r) == "READING_DATE_RANGE_INVALID"

    def test_date_too_old(self, client, device_headers):
        r = get_readings(client, device_headers, date_from="2019-12-31T00:00:00Z")
        assert r.status_code == 400
        assert error_code(r) == "READING_DATE_TOO_OLD"

    def test_future_date_to_is_ok(self, client, device_headers):
        r = get_readings(client, device_headers, date_to="2999-01-01T00:00:00Z")
        assert r.status_code == 200


# ----------------------------------------------------------------- end to end

def test_batch_then_load_roundtrip(client, device_headers):
    ts = [NOW - 300, NOW - 200, NOW - 100]
    post_batch(client, device_headers, *[reading_payload(ts=t, angle_deg=float(i), status=i) for i, t in enumerate(ts)])

    from_ = datetime.fromtimestamp(NOW - 1000, tz=timezone.utc).isoformat()
    to = datetime.fromtimestamp(NOW, tz=timezone.utc).isoformat()
    body = client.get("/readings", params={"date_from": from_, "date_to": to}, headers=device_headers).json()
    assert [(r["angle_deg"], r["status"]) for r in body["readings"]] == [(0.0, 0), (1.0, 1), (2.0, 2)]
