from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, Float, DateTime, ForeignKey, JSON
from .database import Base

class BatchRecommendationBatch(Base):
    __tablename__ = "batch_recommendation_batches"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    filename = Column(String(255), nullable=True)
    total_rows = Column(Integer, nullable=False, default=0)
    emotion_counts = Column(JSON, nullable=False)
    top_emotions = Column(JSON, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)

class Recommendation(Base):
    __tablename__ = "recommendations"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    emotion_analysis_id = Column(Integer, ForeignKey("emotion_analyses.id", ondelete="SET NULL"), nullable=True, index=True)
    batch_id = Column(Integer, ForeignKey("batch_recommendation_batches.id", ondelete="CASCADE"), nullable=True, index=True)
    source_type = Column(String(20), nullable=False, default="individual", server_default="individual")
    emotion = Column(String(30), nullable=False)
    confidence = Column(Float, nullable=False)
    category = Column(String(100), nullable=False)
    title = Column(String(255), nullable=False)
    suggestion = Column(Text, nullable=False)
    feedback = Column(String(20), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    feedback_at = Column(DateTime, nullable=True)
