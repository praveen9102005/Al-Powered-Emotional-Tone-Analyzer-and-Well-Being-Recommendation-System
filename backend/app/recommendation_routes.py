
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from .database import get_db
from .emotion_db_models import EmotionAnalysis
from .recommendation_db_models import Recommendation, BatchRecommendationBatch
from .recommendation_engine import get_recommendations
from .recommendation_analytics import get_recommendation_analytics


def build_recommendation_router(required_user):

    router = APIRouter(
        prefix="/api",
        tags=["Milestone 3 - Recommendations"]
    )

    # --------------------------------------------------
    # 1. GENERATE AND SAVE RECOMMENDATIONS
    # --------------------------------------------------

    @router.post("/recommend")
    def create_recommendations(
        emotion_analysis_id: int = Body(..., embed=True),
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        analysis = (
            db.query(EmotionAnalysis)
            .filter(
                EmotionAnalysis.id == emotion_analysis_id,
                EmotionAnalysis.user_id == user.id
            )
            .first()
        )

        if not analysis:
            raise HTTPException(
                status_code=404,
                detail="Emotion analysis not found."
            )

        result = get_recommendations(
            analysis.confidence_scores
        )

        saved_recommendations = []

        try:
            for item in result["recommendations"]:

                record = Recommendation(
                    user_id=user.id,
                    emotion_analysis_id=analysis.id,
                    emotion=result["dominant_emotion"],
                    confidence=result["confidence"],
                    category=item["category"],
                    title=item["title"],
                    suggestion=item["suggestion"]
                )

                db.add(record)
                db.flush()

                saved_recommendations.append({
                    "id": record.id,
                    "emotion": record.emotion,
                    "confidence": record.confidence,
                    "category": record.category,
                    "title": record.title,
                    "suggestion": record.suggestion,
                    "feedback": record.feedback
                })

            db.commit()

        except Exception:
            db.rollback()
            raise

        return {
            "emotion_analysis_id": analysis.id,
            "dominant_emotion": result["dominant_emotion"],
            "confidence": result["confidence"],
            "emotion_detected": result["emotion_detected"],
            "recommendation_count": len(saved_recommendations),
            "recommendations": saved_recommendations,
            "message": result["message"],
            "disclaimer": result["disclaimer"]
        }

    # --------------------------------------------------
    # 2. BATCH CSV EMOTION RECOMMENDATIONS
    # --------------------------------------------------

    @router.post("/recommend/batch")
    def create_batch_recommendations(
        payload: dict = Body(...),
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):
        """Create recommendations for the three most frequent CSV emotions."""
        raw_counts = payload.get("emotion_counts", {})
        if not isinstance(raw_counts, dict):
            raise HTTPException(status_code=422, detail="emotion_counts must be an object.")

        allowed = {"joy", "sadness", "love", "anger", "fear", "surprise"}
        counts = {}
        for label, count in raw_counts.items():
            key = str(label).strip().lower()
            if key not in allowed:
                continue
            try:
                value = int(count)
            except (TypeError, ValueError):
                continue
            if value > 0:
                counts[key] = value

        if not counts:
            raise HTTPException(status_code=422, detail="No valid emotion counts were provided.")

        total = sum(counts.values())
        top_emotions = sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:3]
        saved = []
        try:
            batch = BatchRecommendationBatch(
                user_id=user.id,
                filename=(str(payload.get("filename") or "")[:255] or None),
                total_rows=total,
                emotion_counts=counts,
                top_emotions=[{"emotion": e, "count": c, "percentage": round(c * 100 / total, 2)} for e, c in top_emotions],
            )
            db.add(batch)
            db.flush()

            for emotion, count in top_emotions:
                result = get_recommendations({emotion: 1.0}, limit=3)
                for item in result["recommendations"]:
                    record = Recommendation(
                        user_id=user.id,
                        emotion_analysis_id=None,
                        batch_id=batch.id,
                        source_type="batch",
                        emotion=emotion,
                        confidence=round(count / total, 4),
                        category=item["category"],
                        title=item["title"],
                        suggestion=item["suggestion"],
                    )
                    db.add(record)
                    db.flush()
                    saved.append({
                        "id": record.id,
                        "batch_id": batch.id,
                        "emotion": record.emotion,
                        "emotion_count": count,
                        "emotion_percent": round(count * 100 / total, 2),
                        "confidence": record.confidence,
                        "category": record.category,
                        "title": record.title,
                        "suggestion": record.suggestion,
                        "feedback": record.feedback,
                    })
            db.commit()
        except Exception:
            db.rollback()
            raise

        return {
            "batch_id": batch.id,
            "filename": batch.filename,
            "total_emotion_rows": total,
            "top_emotions": [
                {"emotion": emotion, "count": count, "percentage": round(count * 100 / total, 2)}
                for emotion, count in top_emotions
            ],
            "recommendation_count": len(saved),
            "recommendations": saved,
            "message": "Batch recommendations saved to your account successfully.",
            "disclaimer": "These suggestions are optional wellness support, not a medical diagnosis or treatment.",
        }

    @router.get("/recommendations/batches")
    def batch_recommendation_history(
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):
        batches = (db.query(BatchRecommendationBatch)
                   .filter(BatchRecommendationBatch.user_id == user.id)
                   .order_by(BatchRecommendationBatch.created_at.desc())
                   .limit(100).all())
        output = []
        for batch in batches:
            records = (db.query(Recommendation)
                       .filter(Recommendation.batch_id == batch.id,
                               Recommendation.user_id == user.id)
                       .order_by(Recommendation.created_at.asc()).all())
            output.append({
                "id": batch.id, "filename": batch.filename,
                "total_rows": batch.total_rows,
                "emotion_counts": batch.emotion_counts,
                "top_emotions": batch.top_emotions,
                "created_at": batch.created_at,
                "recommendations": [{"id": r.id, "emotion": r.emotion,
                    "title": r.title, "suggestion": r.suggestion,
                    "category": r.category, "feedback": r.feedback}
                    for r in records],
            })
        return output

    # --------------------------------------------------
    # 2. GET RECOMMENDATION HISTORY
    # --------------------------------------------------

    @router.get("/recommendations/history")
    def recommendation_history(
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        records = (
            db.query(Recommendation)
            .filter(Recommendation.user_id == user.id)
            .order_by(Recommendation.created_at.desc())
            .limit(100)
            .all()
        )

        return records

    # --------------------------------------------------
    # 3. ACCEPT OR REJECT RECOMMENDATION
    # --------------------------------------------------

    @router.patch("/recommendations/{recommendation_id}/feedback")
    def update_recommendation_feedback(
        recommendation_id: int,
        feedback: str = Body(..., embed=True),
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        feedback = feedback.strip().lower()

        if feedback not in ["accepted", "rejected"]:
            raise HTTPException(
                status_code=400,
                detail="Feedback must be 'accepted' or 'rejected'."
            )

        record = (
            db.query(Recommendation)
            .filter(
                Recommendation.id == recommendation_id,
                Recommendation.user_id == user.id
            )
            .first()
        )

        if not record:
            raise HTTPException(
                status_code=404,
                detail="Recommendation not found."
            )

        record.feedback = feedback
        record.feedback_at = datetime.utcnow()

        db.commit()
        db.refresh(record)

        return {
            "message": "Recommendation feedback saved successfully.",
            "recommendation_id": record.id,
            "feedback": record.feedback
        }

    # --------------------------------------------------
    # 4. RECOMMENDATION ANALYTICS
    # --------------------------------------------------

    @router.get("/recommendations/analytics")
    def recommendation_analytics(
        db: Session = Depends(get_db),
        user=Depends(required_user),
    ):

        return get_recommendation_analytics(
            db=db,
            user_id=user.id
        )

    # --------------------------------------------------
    # REGISTER ALL ROUTES
    # --------------------------------------------------

    return router
