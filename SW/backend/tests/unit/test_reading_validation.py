from datetime import datetime, timedelta, timezone

import pytest

from app.core.exceptions import ValidationException
from app.schemas.readings import BatchInput, HWCompletePayload
from app.validation.rules import TIMESTAMP_FUTURE_TOLERANCE_S
from app.validation.validators import validate_batch, validate_datetime_range
from tests.helpers import reading_payload


def batch_of(*payloads):
    return BatchInput(readings=[HWCompletePayload(**p) for p in payloads])


def codes(*payloads):
    """Rejection codes of the payloads, in order."""
    _, rejected = validate_batch(batch_of(*payloads))
    return [code for _, code in rejected]


class TestValidateBatch:
    def test_valid_reading(self):
        valid, rejected = validate_batch(batch_of(reading_payload()))
        assert len(valid) == 1 and rejected == []

    def test_splits_valid_and_rejected_keeping_timestamp(self):
        good = reading_payload()
        bad = reading_payload(ts=good["timestamp"] - 1, status=9)
        valid, rejected = validate_batch(batch_of(good, bad))
        assert [r.timestamp for r in valid] == [good["timestamp"]]
        assert rejected == [(bad["timestamp"], "READING_STATUS_INVALID")]

    # --- acceleration: -4096..4096 ---
    @pytest.mark.parametrize("field", ["acc_x", "acc_y", "acc_z"])
    def test_acc_limits(self, field):
        assert codes(reading_payload(**{field: 4096})) == []
        assert codes(reading_payload(**{field: -4096})) == []
        assert codes(reading_payload(**{field: 4097})) == ["READING_ACC_TOO_LARGE"]
        assert codes(reading_payload(**{field: -4097})) == ["READING_ACC_TOO_SMALL"]

    # --- gyroscope: int16 ---
    @pytest.mark.parametrize("field", ["gyro_x", "gyro_y", "gyro_z"])
    def test_gyro_limits(self, field):
        assert codes(reading_payload(**{field: 32767})) == []
        assert codes(reading_payload(**{field: -32768})) == []
        assert codes(reading_payload(**{field: 32768})) == ["READING_GYRO_TOO_LARGE"]
        assert codes(reading_payload(**{field: -32769})) == ["READING_GYRO_TOO_SMALL"]

    # --- status: 0..2 ---
    @pytest.mark.parametrize("status", [0, 1, 2])
    def test_valid_status(self, status):
        assert codes(reading_payload(status=status)) == []

    @pytest.mark.parametrize("status", [-1, 3, 100])
    def test_invalid_status(self, status):
        assert codes(reading_payload(status=status)) == ["READING_STATUS_INVALID"]

    # --- angle: 0..180 ---
    @pytest.mark.parametrize("angle", [0, 0.0, 90.5, 180, 180.0])
    def test_valid_angle(self, angle):
        assert codes(reading_payload(angle_deg=angle)) == []

    @pytest.mark.parametrize("angle", [-0.1, 180.1])
    def test_angle_out_of_range(self, angle):
        assert codes(reading_payload(angle_deg=angle)) == ["READING_ANGLE_OUT_OF_RANGE"]

    @pytest.mark.parametrize("angle", [float("nan"), float("inf"), float("-inf")])
    def test_angle_not_finite(self, angle):
        assert codes(reading_payload(angle_deg=angle)) == ["READING_ANGLE_INVALID"]

    # --- timestamp: >= 2020-01-01 and <= now + tolerance ---
    def test_timestamp_lower_bound(self):
        assert codes(reading_payload(ts=1577836800)) == []
        assert codes(reading_payload(ts=1577836799)) == ["READING_TIMESTAMP_TOO_OLD"]

    def test_timestamp_future_tolerance(self):
        now = int(datetime.now(timezone.utc).timestamp())
        assert codes(reading_payload(ts=now + TIMESTAMP_FUTURE_TOLERANCE_S - 5)) == []
        assert codes(reading_payload(ts=now + TIMESTAMP_FUTURE_TOLERANCE_S + 60)) == ["READING_TIMESTAMP_IN_FUTURE"]

    def test_first_failing_field_wins(self):
        # timestamp is checked before acc and status
        assert codes(reading_payload(ts=1, acc_x=99999, status=9)) == ["READING_TIMESTAMP_TOO_OLD"]


class TestValidateDatetimeRange:
    def test_valid_range_is_returned_in_utc(self):
        a = datetime(2026, 1, 1, tzinfo=timezone.utc)
        b = datetime(2026, 1, 2, tzinfo=timezone.utc)
        assert validate_datetime_range(a, b) == (a, b)

    def test_naive_is_assumed_utc(self):
        a, b = validate_datetime_range(datetime(2026, 1, 1), datetime(2026, 1, 2))
        assert a.tzinfo is not None and a.utcoffset() == timedelta(0)

    def test_offset_is_converted_to_utc(self):
        tz = timezone(timedelta(hours=2))
        a, _ = validate_datetime_range(datetime(2026, 1, 1, 2, tzinfo=tz), datetime(2026, 1, 2))
        assert a == datetime(2026, 1, 1, tzinfo=timezone.utc)

    def test_equal_bounds_allowed(self):
        d = datetime(2026, 1, 1)
        assert validate_datetime_range(d, d)

    def test_from_after_to(self):
        with pytest.raises(ValidationException) as exc:
            validate_datetime_range(datetime(2026, 1, 2), datetime(2026, 1, 1))
        assert exc.value.code == "READING_DATE_RANGE_INVALID"

    @pytest.mark.parametrize("which", [0, 1])
    def test_too_old(self, which):
        dates = [datetime(2026, 1, 1), datetime(2026, 1, 2)]
        dates[which] = datetime(2019, 12, 31)
        # when date_from is the old one the lower bound fails first; when date_to is the old one too
        with pytest.raises(ValidationException) as exc:
            validate_datetime_range(*dates)
        assert exc.value.code == "READING_DATE_TOO_OLD"

    def test_future_date_to_is_allowed(self):
        future = datetime.now(timezone.utc) + timedelta(days=365)
        assert validate_datetime_range(datetime(2026, 1, 1), future)
