
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict


class EmotionAnalyzeIn(BaseModel):
    text: str = Field(min_length=1, max_length=20000)


class EmotionPrediction(BaseModel):
    label: str
    confidence: float


class EmotionAnalyzeOut(BaseModel):
    id: int
    original_text: str
    predicted_emotions: list[str]
    confidence_scores: dict[str, float]
    model_name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
