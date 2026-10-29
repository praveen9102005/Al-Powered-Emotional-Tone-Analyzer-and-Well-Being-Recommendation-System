
from datetime import datetime

from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    Text,
    String,
)
from .database import Base


class EmotionAnalysis(Base):
    __tablename__ = "emotion_analyses"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    original_text = Column(Text, nullable=False)

    # Example: ["gratitude", "joy"]
    predicted_emotions = Column(JSON, nullable=False)

    # Example: {"gratitude": 0.91, "joy": 0.78}
    confidence_scores = Column(JSON, nullable=False)

    model_name = Column(String(100), nullable=False)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
        index=True,
    )
