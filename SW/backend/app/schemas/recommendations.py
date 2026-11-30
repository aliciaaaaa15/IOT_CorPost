from pydantic import BaseModel


class Recommendation(BaseModel):
    """A single recommendation. `code` identifies it (so the app can translate it)."""
    code: str
    message: str


# --- RESPONSE SCHEMA ---
# GET /recommendations/daily
class DailyRecommendationsResponse(BaseModel):
    recommendations: list[Recommendation]
