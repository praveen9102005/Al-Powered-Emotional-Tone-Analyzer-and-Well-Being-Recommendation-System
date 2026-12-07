
from sqlalchemy.orm import Session
from sqlalchemy import func, case

from .recommendation_db_models import Recommendation


def get_recommendation_analytics(db: Session, user_id: int):

    # Get total recommendation count
    total = (
        db.query(func.count(Recommendation.id))
        .filter(Recommendation.user_id == user_id)
        .scalar()
    ) or 0

    # Count accepted recommendations
    accepted = (
        db.query(func.count(Recommendation.id))
        .filter(
            Recommendation.user_id == user_id,
            Recommendation.feedback == "accepted"
        )
        .scalar()
    ) or 0

    # Count rejected recommendations
    rejected = (
        db.query(func.count(Recommendation.id))
        .filter(
            Recommendation.user_id == user_id,
            Recommendation.feedback == "rejected"
        )
        .scalar()
    ) or 0

    # Calculate pending feedback
    pending = total - accepted - rejected

    # Calculate feedback rates
    responded = accepted + rejected

    acceptance_rate = (
        round((accepted / responded) * 100, 2)
        if responded > 0 else 0
    )

    rejection_rate = (
        round((rejected / responded) * 100, 2)
        if responded > 0 else 0
    )

    # Emotion-wise recommendation statistics
    emotion_stats = (
        db.query(
            Recommendation.emotion,
            func.count(Recommendation.id).label("count")
        )
        .filter(Recommendation.user_id == user_id)
        .group_by(Recommendation.emotion)
        .all()
    )

    emotion_breakdown = [
        {
            "emotion": emotion,
            "count": count
        }
        for emotion, count in emotion_stats
    ]

    return {
        "total_recommendations": total,
        "accepted": accepted,
        "rejected": rejected,
        "pending": pending,
        "responded": responded,
        "acceptance_rate": acceptance_rate,
        "rejection_rate": rejection_rate,
        "emotion_breakdown": emotion_breakdown
    }
