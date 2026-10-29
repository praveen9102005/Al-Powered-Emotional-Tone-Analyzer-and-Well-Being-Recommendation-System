
import os
from pathlib import Path

import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification


# Load the trained DAIR.AI model
MODEL_DIR = Path(
    os.getenv(
        "EMOTION_MODEL_DIR",
        str(
            Path(__file__).resolve().parents[1]
            / "models"
            / "distilbert-dair-emotion"
        ),
    )
)

_model = None
_tokenizer = None
_device = None


def load_emotion_model():
    global _model, _tokenizer, _device

    if _model is not None and _tokenizer is not None:
        return _tokenizer, _model

    if not (MODEL_DIR / "config.json").exists():
        raise RuntimeError(
            f"Fine-tuned DAIR.AI model not found at {MODEL_DIR}. "
            "Train the model before using emotion analysis."
        )

    _device = torch.device(
        "cuda" if torch.cuda.is_available() else "cpu"
    )

    _tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
    _model = AutoModelForSequenceClassification.from_pretrained(
        str(MODEL_DIR)
    )

    _model.to(_device)
    _model.eval()

    return _tokenizer, _model


def predict_emotions(text: str, threshold: float = 0.5):
    if not isinstance(text, str) or not text.strip():
        raise ValueError("Please enter text to analyze.")

    if len(text) > 20000:
        raise ValueError("Text must be 20,000 characters or fewer.")

    tokenizer, model = load_emotion_model()

    inputs = tokenizer(
        text.strip(),
        return_tensors="pt",
        truncation=True,
        max_length=256,
    )

    inputs = {
        key: value.to(_device)
        for key, value in inputs.items()
    }

    with torch.inference_mode():
        logits = model(**inputs).logits
        probabilities = torch.softmax(logits, dim=-1)[0].cpu().tolist()

    id2label = model.config.id2label

    scores = {
        str(id2label.get(i, id2label.get(str(i), str(i)))).lower(): round(
            float(score), 4
        )
        for i, score in enumerate(probabilities)
    }

    # DAIR.AI is single-label classification:
    # choose the class with the highest probability.
    predicted_emotion = max(scores, key=scores.get)
    print("ALL EMOTION SCORES:", scores)
    return {
        "predicted_emotions": [predicted_emotion],
        "confidence_scores": {
            predicted_emotion: scores[predicted_emotion]
        },
        "all_scores": scores,
    }
  
    
