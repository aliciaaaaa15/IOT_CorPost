
from pydantic import BaseModel
from enum import Enum

from pydantic import BaseModel, Field

MAX_FREE_TEXT_LENGTH = 500
class Recommendation(BaseModel):
    """A single recommendation. `code` identifies it (so the app can translate it)."""
    code: str
    message: str


# --- RESPONSE SCHEMA ---
# GET /recommendations/daily
class DailyRecommendationsResponse(BaseModel):
    recommendations: list[Recommendation]



class QuestionType(str, Enum):
    CHOICE = "choice"
    TEXT = "text"


class Option(BaseModel):
    id: str
    text: str


class Question(BaseModel):
    id: str
    text: str
    type: QuestionType
    options: list[Option] = []  # empty for free-text questions


class Answer(BaseModel):
    question_id: str
    option_id: str | None = None  # choice questions
    text: str | None = Field(default=None, max_length=MAX_FREE_TEXT_LENGTH)  # free-text question


# --- INPUT SCHEMAS ---
# POST /recommendations/weekly
class QuestionnaireAnswer(BaseModel):
    answers: list[Answer]


# --- OUTPUT SCHEMAS ---
# GET /recommendations/daily
class DailyRecommendationsResponse(BaseModel):
    # TODO
    pass

# GET /recommendations/weekly/questionnaire
class QuestionnaireStatement(BaseModel):
    questions: list[Question]

# POST /recommendations/weekly (status is "pending", report is not ready yet)
# GET /recommendations/weekly
class WeeklyReportResponse(BaseModel):
    status: str  # pending | ready | failed
    report: dict | None = None

