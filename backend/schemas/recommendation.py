from typing import List, Literal
from pydantic import BaseModel, Field


class WellnessObservation(BaseModel):
    factor: str
    observation: str
    suggestion: str


class WellnessRecommendation(BaseModel):
    category: str
    title: str
    description: str
    action_steps: List[str] = Field(default_factory=list)


class WellnessReport(BaseModel):
    predicted_mental_health_score: float
    score_direction: str
    score_interpretation: str
    observations: List[WellnessObservation]
    recommendations: List[WellnessRecommendation]
    daily_plan: List[str]
    professional_support: str
    generated_by: Literal["groq_llm", "fallback"]
