
# Milestone 3 - Intelligent Wellness Recommendation Engine

import random

from .recommendation_data import (
    recommendation_data,
    fallback_recommendations,
)

DEFAULT_THRESHOLD = 0.50
DEFAULT_RECOMMENDATION_COUNT = 3

def get_recommendations(
    emotions: dict,
    threshold: float = DEFAULT_THRESHOLD,
    limit: int = DEFAULT_RECOMMENDATION_COUNT,
):
    """
    Generate wellness recommendations from DistilBERT emotion scores.

    Args:
        emotions: Dictionary containing emotion confidence scores.
        threshold: Minimum confidence required for an emotion.
        limit: Maximum number of recommendations to return.

    Returns:
        Dictionary containing detected emotion and recommendations.
    """

    if not isinstance(emotions, dict):
        raise ValueError("Emotion scores must be a dictionary.")

    if not 0 <= threshold <= 1:
        raise ValueError("Threshold must be between 0 and 1.")

    if not isinstance(limit, int) or isinstance(limit, bool) or limit < 1:
        raise ValueError("Recommendation limit must be a positive integer.")

    # Validate and normalize emotion scores.
    valid_scores = {}

    for emotion, score in emotions.items():
        if not isinstance(emotion, str):
            continue

        try:
            score = float(score)
        except (TypeError, ValueError):
            continue

        if 0 <= score <= 1:
            valid_scores[emotion.strip().lower()] = score

    if not valid_scores:
        raise ValueError("No valid emotion confidence scores provided.")

    # DistilBERT is a single-label classifier.
    # Use the highest-confidence emotion.
    dominant_emotion = max(valid_scores, key=valid_scores.get)
    confidence = valid_scores[dominant_emotion]

    # Use fallback suggestions when confidence is low.
    if confidence < threshold:
        selected = fallback_recommendations.copy()
        detected = False
    else:
        selected = recommendation_data.get(dominant_emotion, []).copy()
        detected = bool(selected)

        if not detected:
            selected = fallback_recommendations.copy()

    # Shuffle a copy so the original dataset is not modified.
    random.shuffle(selected)

    # Return a limited number of recommendations.
    selected = selected[:limit]

    return {
        "dominant_emotion": dominant_emotion,
        "confidence": round(confidence, 4),
        "emotion_detected": detected,
        "recommendation_count": len(selected),
        "recommendations": selected,
        "message": (
            "Wellness suggestions generated successfully."
            if detected
            else "No strong supported emotion detected. Here are some general wellness suggestions."
        ),
        "disclaimer": (
            "These suggestions are optional wellness support, "
            "not a medical diagnosis or treatment."
        ),
    }