"""DistilBERT-based deep emotion analysis for MoodMentor."""

import os
from pathlib import Path
from typing import Optional

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer


MODEL_DIR = Path(
    os.getenv(
        "EMOTION_MODEL_DIR",
        str(
            Path(__file__).resolve().parents[1]
            / "models"
            / "distilbert-dair-emotion"
        ),
    )
).expanduser()

LOW_CONFIDENCE_THRESHOLD = float(
    os.getenv("EMOTION_LOW_CONFIDENCE_THRESHOLD", "0.50")
)

_model = None
_tokenizer = None
_device = None


def load_emotion_model():
    """Load and cache the fine-tuned DAIR.AI tokenizer and model."""
    global _model, _tokenizer, _device

    if _model is not None and _tokenizer is not None:
        return _tokenizer, _model

    if not (MODEL_DIR / "config.json").is_file():
        raise RuntimeError(
            f"Fine-tuned DAIR.AI model not found at: {MODEL_DIR}. "
            "Check EMOTION_MODEL_DIR and ensure the trained model files exist."
        )

    try:
        _device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        _tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
        _model = AutoModelForSequenceClassification.from_pretrained(
            str(MODEL_DIR)
        )
        _model.to(_device)
        _model.eval()
    except Exception as exc:
        _model = None
        _tokenizer = None
        _device = None
        raise RuntimeError(
            f"Unable to load the emotion model from {MODEL_DIR}: {exc}"
        ) from exc

    return _tokenizer, _model


def predict_emotions(text: str, threshold: Optional[float] = None) -> dict:
    """Predict the strongest emotion and return probabilities for all labels."""
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Please enter text to analyze.")

    if len(text) > 20000:
        raise ValueError("Text must be 20,000 characters or fewer.")

    if threshold is None:
        threshold = LOW_CONFIDENCE_THRESHOLD

    try:
        threshold = float(threshold)
    except (TypeError, ValueError) as exc:
        raise ValueError(
            "Confidence threshold must be a number between 0 and 1."
        ) from exc

    if not 0.0 <= threshold <= 1.0:
        raise ValueError("Confidence threshold must be between 0 and 1.")

    tokenizer, model = load_emotion_model()

    inputs = tokenizer(
        text.strip(),
        return_tensors="pt",
        truncation=True,
        max_length=256,
    )
    inputs = {key: value.to(_device) for key, value in inputs.items()}

    with torch.inference_mode():
        logits = model(**inputs).logits
        probabilities = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    id2label = model.config.id2label or {}
    scores = {}

    for index, probability in enumerate(probabilities):
        label = id2label.get(index, id2label.get(str(index), str(index)))
        scores[str(label).lower()] = round(float(probability), 6)

    if not scores:
        raise RuntimeError("The emotion model returned no class scores.")

    predicted_emotion = max(scores, key=scores.get)
    confidence = scores[predicted_emotion]
    is_low_confidence = confidence < threshold

    uncertainty_message = None
    if is_low_confidence:
        uncertainty_message = (
            "Low confidence: The model is uncertain about this prediction. "
            "Please provide more context. Do not treat this result as definitive."
        )

    return {
        "predicted_emotions": [predicted_emotion],
        "confidence_scores": {predicted_emotion: confidence},
        "all_scores": scores,
        "confidence": confidence,
        "is_low_confidence": is_low_confidence,
        "confidence_threshold": threshold,
        "uncertainty_message": uncertainty_message,
    }


if __name__ == "__main__":
    import argparse
    import json

    parser = argparse.ArgumentParser(
        description="Run deep emotion analysis with the fine-tuned DistilBERT model."
    )
    parser.add_argument("--text", required=True, help="Text to analyze")
    parser.add_argument(
        "--threshold",
        type=float,
        default=None,
        help="Optional confidence threshold between 0 and 1",
    )
    args = parser.parse_args()

    print(
        json.dumps(
            predict_emotions(args.text, threshold=args.threshold),
            indent=2,
            ensure_ascii=False,
        )
    )
