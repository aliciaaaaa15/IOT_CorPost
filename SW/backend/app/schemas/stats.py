from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class GroupByCriteria(str, Enum):
    HOUR = "hour"
    DAY = "day"
    WEEK = "week"
    MONTH = "month"

class GroupStats(BaseModel):
    start: datetime
    total_readings: int
    valid_readings: int
    good_readings: int
    bad_readings: int
    invalid_readings: int
    good_pct: float
    # Same metric for the calendar bucket right before this one (yesterday, last
    # week, last month...). None when that bucket has no valid readings.
    previous_good_pct: float | None = None
    # good_pct - previous_good_pct, in fraction points (0.10 = +10 pp). None when
    # either bucket has no valid readings.
    good_pct_change: float | None = None
    avg_angle_deg: float | None = None
    max_angle_deg: float | None = None


# --- INPUT SCHEMAS ---
# GET /stats
class StatsInput(BaseModel):
    date_from: datetime
    date_to: datetime
    group_by: GroupByCriteria


# --- RESPONSE SCHEMA ---
# GET / stats
class StatsResponse(BaseModel):
    group_by: GroupByCriteria
    series: list[GroupStats]