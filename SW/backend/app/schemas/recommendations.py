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

# POST /recommendations/weekly (status is "pending", report is not ready yet)
# GET /recommendations/weekly
class WeeklyReportResponse(BaseModel):
    status: str  # pending | ready | failed
    report: dict | None = None
