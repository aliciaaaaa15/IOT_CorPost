"""Rule-based weekly questionnaire (no LLM).

Flow: weekly insights -> WeeklyMetrics -> the question bank picks the questions that
fit the data -> the user answers -> the answers are validated and rendered as
(question text, answer text) pairs for the LLM.

The questions ask for what the sensor cannot know (causes, symptoms, context), so
the LLM gets information that the insights alone do not contain.

Thresholds and the question bank are plain constants so they are easy to tune.
"""

import re
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime, timezone
from enum import Enum
from typing import Callable

from app.core.exceptions import ValidationException
from app.core.response_codes import ResponseCode
from app.schemas.recommendations import QuestionnaireAnswer


# ---------------------------------------------------------------- thresholds

MIN_VALID_READINGS = 20      # a slot/weekday with fewer valid readings is ignored
LOW_COVERAGE = 0.70          # valid / total
LOW_GOOD_PCT = 0.60          # good / valid
MEDIUM_GOOD_PCT = 0.70
HIGH_GOOD_PCT = 0.85
HIGH_BAD_PCT = 0.35          # bad / valid
WEEKDAY_GAP = 0.15           # worst weekday this far below the weekly average
DROP_VS_LAST_WEEK = 0.10

# (name, first hour, last hour (exclusive), phrase used in the question). UTC.
SLOTS = (
    ("night", 0, 6, "at night"),
    ("morning", 6, 12, "in the morning"),
    ("afternoon", 12, 18, "in the afternoon"),
    ("evening", 18, 24, "in the evening"),
)
WEEKDAYS = ("Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday")


# ------------------------------------------------------------------- metrics

@dataclass(frozen=True)
class WeeklyMetrics:
    total_readings: int
    valid_readings: int
    coverage_pct: float                 # valid / total (0.0 when there is no data)
    good_pct: float | None              # good / valid (None without valid readings)
    bad_pct: float | None               # bad / valid
    worst_slot: str | None              # key of SLOTS
    worst_slot_pct: float | None
    worst_weekday: str | None
    worst_weekday_pct: float | None
    previous_good_pct: float | None     # same metric for the previous week
    best_weekday: str | None = None
    best_weekday_pct: float | None = None


def _as_utc(value) -> datetime:
    if isinstance(value, str):
        value = datetime.fromisoformat(value)
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _extreme(buckets: dict, pick=min) -> tuple[str | None, float | None]:
    """Bucket with the lowest (`min`) or highest (`max`) good % among those with enough valid readings."""
    candidates = {
        key: good / valid
        for key, (good, valid) in buckets.items()
        if valid >= MIN_VALID_READINGS
    }
    if not candidates:
        return None, None
    key = pick(candidates, key=candidates.get)
    return key, candidates[key]


def compute_weekly_metrics(series: list[dict], previous_series: list[dict] | None = None) -> WeeklyMetrics:
    """`series` is the hourly series of the week (compute_insights output)."""
    total = sum(p["total_readings"] for p in series)
    valid = sum(p["valid_readings"] for p in series)
    good = sum(p["good_readings"] for p in series)
    bad = sum(p["bad_readings"] for p in series)

    slots: dict[str, list[int]] = {}
    weekdays: dict[str, list[int]] = {}
    for point in series:
        start = _as_utc(point["start"])
        slot = next(name for name, first, last, _ in SLOTS if first <= start.hour < last)
        for buckets, key in ((slots, slot), (weekdays, WEEKDAYS[start.weekday()])):
            acc = buckets.setdefault(key, [0, 0])
            acc[0] += point["good_readings"]
            acc[1] += point["valid_readings"]

    worst_slot, worst_slot_pct = _extreme(slots)
    worst_weekday, worst_weekday_pct = _extreme(weekdays)
    best_weekday, best_weekday_pct = _extreme(weekdays, max)

    previous_good_pct = None
    if previous_series:
        prev_valid = sum(p["valid_readings"] for p in previous_series)
        if prev_valid >= MIN_VALID_READINGS:
            previous_good_pct = sum(p["good_readings"] for p in previous_series) / prev_valid

    return WeeklyMetrics(
        total_readings=total,
        valid_readings=valid,
        coverage_pct=valid / total if total else 0.0,
        good_pct=good / valid if valid else None,
        bad_pct=bad / valid if valid else None,
        worst_slot=worst_slot,
        worst_slot_pct=worst_slot_pct,
        worst_weekday=worst_weekday,
        worst_weekday_pct=worst_weekday_pct,
        previous_good_pct=previous_good_pct,
        best_weekday=best_weekday,
        best_weekday_pct=best_weekday_pct,
    )


# ------------------------------------------------------------- question bank

class Category(Enum):
    CAUSE = "cause"            # why the data looks the way it does
    EXPERIENCE = "experience"  # how the user lived the week
    CONTEXT = "context"        # what no sensor can know


@dataclass(frozen=True)
class Option:
    id: str
    text: str


@dataclass(frozen=True)
class QuestionRule:
    id: str
    category: Category
    priority: int                       # lower comes first
    text: str                           # may use {worst_slot_phrase} / {worst_weekday}
    options: tuple[Option, ...]
    applies: Callable[[WeeklyMetrics], bool]


def _good_below(m: WeeklyMetrics, limit: float) -> bool:
    return m.good_pct is not None and m.good_pct < limit


def _slot_flagged(m: WeeklyMetrics) -> bool:
    return m.worst_slot is not None and m.worst_slot_pct < LOW_GOOD_PCT


def _weekday_flagged(m: WeeklyMetrics) -> bool:
    return (
        m.worst_weekday is not None
        and m.good_pct is not None
        and m.good_pct - m.worst_weekday_pct >= WEEKDAY_GAP
    )


def _dropped_vs_last_week(m: WeeklyMetrics) -> bool:
    return (
        m.good_pct is not None
        and m.previous_good_pct is not None
        and m.previous_good_pct - m.good_pct >= DROP_VS_LAST_WEEK
    )


def _opts(*pairs: tuple[str, str]) -> tuple[Option, ...]:
    return tuple(Option(id, text) for id, text in pairs)


RULES: tuple[QuestionRule, ...] = (
    # ---- CAUSE
    QuestionRule(
        "low_coverage", Category.CAUSE, 1,
        "Why did your device record less data than usual?",
        _opts(
            ("not_worn", "I didn't wear it some days"),
            ("uncomfortable", "It was uncomfortable to wear"),
            ("technical", "Battery or connection problems"),
            ("unsure", "Not sure"),
        ),
        lambda m: m.coverage_pct < LOW_COVERAGE,
    ),
    QuestionRule(
        "drop_vs_last_week", Category.CAUSE, 2,
        "Was this week different from your usual routine?",
        _opts(
            ("more_desk", "More hours at the desk"),
            ("travel", "Travel or time off"),
            ("less_activity", "Less physical activity"),
            ("unwell", "Feeling unwell"),
            ("no", "No, nothing changed"),
        ),
        _dropped_vs_last_week,
    ),
    QuestionRule(
        "worst_slot", Category.CAUSE, 3,
        "Your posture was worst {worst_slot_phrase}. What were you mostly doing then?",
        _opts(
            ("desk_work", "Desk or computer work"),
            ("studying", "Studying or reading"),
            ("phone", "Phone or tablet"),
            ("commuting", "Driving or commuting"),
            ("housework", "Housework or other activity"),
        ),
        _slot_flagged,
    ),
    QuestionRule(
        "worst_day", Category.CAUSE, 4,
        "{worst_weekday} was your hardest day. What was different?",
        _opts(
            ("longer_hours", "Longer hours seated"),
            ("stress", "More stress or deadlines"),
            ("different_place", "A different place than usual"),
            ("nothing_special", "Nothing special"),
        ),
        _weekday_flagged,
    ),
    QuestionRule(
        "good_week", Category.CAUSE, 5,
        "What do you think helped you most this week?",
        _opts(
            ("workspace", "A better workspace"),
            ("breaks", "More breaks"),
            ("alerts", "Paying attention to the alerts"),
            ("workload", "Lighter workload"),
            ("unsure", "Not sure"),
        ),
        lambda m: m.good_pct is not None and m.good_pct >= HIGH_GOOD_PCT,
    ),
    # ---- EXPERIENCE
    QuestionRule(
        "alert_response", Category.EXPERIENCE, 1,
        "When the device vibrated, what did you usually do?",
        _opts(
            ("corrected_now", "Corrected my posture right away"),
            ("corrected_later", "Corrected it after a while"),
            ("ignored", "Ignored it"),
            ("not_noticed", "Didn't notice it"),
        ),
        lambda m: m.bad_pct is not None and m.bad_pct > HIGH_BAD_PCT,
    ),
    QuestionRule(
        "discomfort", Category.EXPERIENCE, 1,
        "Did you notice any discomfort this week?",
        _opts(
            ("none", "No"),
            ("mild", "Mild, occasionally"),
            ("neck_shoulders", "Frequent in neck or shoulders"),
            ("lower_back", "Frequent in lower back"),
            ("other", "Frequent somewhere else"),
        ),
        lambda m: _good_below(m, LOW_GOOD_PCT) or _slot_flagged(m),
    ),
    QuestionRule(
        "breaks", Category.EXPERIENCE, 3,
        "How often did you get up and move during long periods of sitting?",
        _opts(
            ("rarely", "Rarely"),
            ("two_hours", "About every 2 hours"),
            ("hourly", "About every hour"),
        ),
        _slot_flagged,
    ),
    QuestionRule(
        "perceived_posture", Category.EXPERIENCE, 9,
        "How would you rate your own posture this week?",
        _opts(("good", "Good"), ("average", "Average"), ("poor", "Poor")),
        lambda m: True,
    ),
    # ---- CONTEXT
    QuestionRule(
        "workspace", Category.CONTEXT, 2,
        "How would you describe your main workspace?",
        _opts(
            ("adjusted", "Adjusted for me (chair and desk)"),
            ("standard", "Standard desk and chair"),
            ("sofa_bed", "Sofa or bed"),
            ("varies", "It changes a lot"),
        ),
        lambda m: _good_below(m, MEDIUM_GOOD_PCT),
    ),
    QuestionRule(
        "stress_energy", Category.CONTEXT, 2,
        "How were your stress and energy levels this week?",
        _opts(
            ("relaxed", "Relaxed and rested"),
            ("normal", "Normal"),
            ("stressed", "Stressed"),
            ("tired", "Tired or low energy"),
        ),
        lambda m: _good_below(m, MEDIUM_GOOD_PCT),
    ),
    QuestionRule(
        "next_goal", Category.CONTEXT, 9,
        "What would you most like to improve next week?",
        _opts(
            ("breaks", "Take more breaks"),
            ("workspace", "Improve my workspace"),
            ("alerts", "React to the alerts"),
            ("discomfort", "Reduce discomfort"),
            ("keep_going", "Just keep going"),
        ),
        lambda m: True,
    ),
)

RULES_BY_ID = {rule.id: rule for rule in RULES}

# Always the last question; free text, so the user can add what nothing else covered.
FREE_TEXT_ID = "anything_else"
FREE_TEXT_TEXT = (
    "Anything else you'd like to add about your week? "
    "For example pain or discomfort, your workspace, stress, sleep or travel."
)


# ----------------------------------------------------------------- selection

def select_questions(metrics: WeeklyMetrics, week_start: date) -> list[QuestionRule]:
    """One question per category: the applicable one with the best priority.

    Ties rotate with the ISO week number so the same user does not get the same
    question every week (deterministic: GET and POST of a week agree).
    """
    week_number = week_start.isocalendar().week
    selected = []
    for category in Category:
        applicable = [r for r in RULES if r.category is category and r.applies(metrics)]
        if not applicable:
            continue
        best = min(r.priority for r in applicable)
        ties = [r for r in applicable if r.priority == best]
        selected.append(ties[week_number % len(ties)])
    return selected


def _placeholders(metrics: WeeklyMetrics) -> dict[str, str]:
    phrases = {name: phrase for name, _, _, phrase in SLOTS}
    return {
        "worst_slot_phrase": phrases.get(metrics.worst_slot, "at some point of the day"),
        "worst_weekday": metrics.worst_weekday or "One day this week",
    }


def _render_text(rule: QuestionRule, metrics: WeeklyMetrics) -> str:
    return rule.text.format_map(_placeholders(metrics))


def build_questionnaire(metrics: WeeklyMetrics, week_start: date) -> list[dict]:
    """The questions for GET /recommendations/weekly/questionnaire."""
    questions = [
        {
            "id": rule.id,
            "text": _render_text(rule, metrics),
            "type": "choice",
            "options": [{"id": o.id, "text": o.text} for o in rule.options],
        }
        for rule in select_questions(metrics, week_start)
    ]
    questions.append({"id": FREE_TEXT_ID, "text": FREE_TEXT_TEXT, "type": "text", "options": []})
    return questions


# ------------------------------------------------------------------- answers

def _invalid(message: str):
    raise ValidationException(ResponseCode.QUESTIONNAIRE_ANSWER_INVALID, message)


# Control and format characters (zero-width, bidi overrides, ...) have no place in a short note
_INVISIBLE = re.compile(r"[\x00-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")


def clean_free_text(text: str | None) -> str:
    """Normalise the free-text answer: NFKC, no invisible characters, single spaces."""
    text = unicodedata.normalize("NFKC", text or "")
    return " ".join(_INVISIBLE.sub(" ", text).split())


def render_answers(data: QuestionnaireAnswer, metrics: WeeklyMetrics) -> list[dict]:
    """Validate the answers and turn them into {question, answer} texts for the LLM.

    Only ids come from the client: every text is written by the server, so nothing
    the client sends reaches the LLM except the free-text answer.
    """
    if not data.answers:
        _invalid("At least one answer is required.")

    seen: set[str] = set()
    rendered = []

    for answer in data.answers:
        if answer.question_id in seen:
            _invalid(f"Question '{answer.question_id}' is answered more than once.")
        seen.add(answer.question_id)

        if answer.question_id == FREE_TEXT_ID:
            text = clean_free_text(answer.text)
            if answer.option_id is not None or not text:
                _invalid("The free-text question needs a non-empty text and no option.")
            rendered.append({"question": FREE_TEXT_TEXT, "answer": text})
            continue

        rule = RULES_BY_ID.get(answer.question_id)
        if rule is None:
            _invalid(f"Unknown question '{answer.question_id}'.")
        if answer.text is not None:
            _invalid(f"Question '{rule.id}' only accepts an option.")

        option = next((o for o in rule.options if o.id == answer.option_id), None)
        if option is None:
            _invalid(f"Invalid option for question '{rule.id}'.")

        rendered.append({"question": _render_text(rule, metrics), "answer": option.text})

    return rendered
