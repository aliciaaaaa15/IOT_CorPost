import json

from pydantic import BaseModel

class Statement(BaseModel):
    id: str
    question_statement: str

class Answer(Statement):
    question_answer: str


# --- INPUT SCHEMAS ---
# POST /recommendations/weekly
class QuestionnaireAnswer(BaseModel):
    questions: list[Answer]


# --- OUTPUT SCHEMAS ---
# GET /recommendations/daily
class DailyRecommendationsResponse(BaseModel):
    # TODO
    pass

# GET /recommendations/weekly/questionnaire	
class QuestionnaireStatement(BaseModel):
    questions: list[Statement]

# POST /recommendations/weekly
class WeeklyReportAcceptedResponse(BaseModel):
    report_id: str

# GET /recommendations/weekly/{report_id}
class WeeklyReportResponse(BaseModel):
    status: int
    report: json