
from pathlib import Path
import numpy as np
import pandas as pd
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification
from sklearn.metrics import classification_report, confusion_matrix

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
MODEL_DIR = ROOT / "backend" / "models" / "distilbert-dair-emotion"

df = pd.read_csv(DATA_DIR / "dair_test.csv").dropna(subset=["text", "label"])
labels = ["sadness", "joy", "love", "anger", "fear", "surprise"]

tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR))
model = AutoModelForSequenceClassification.from_pretrained(str(MODEL_DIR))
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model.to(device)
model.eval()

predictions = []
batch_size = 32

texts = df["text"].astype(str).tolist()

for start in range(0, len(texts), batch_size):
    batch = tokenizer(
        texts[start:start + batch_size],
        return_tensors="pt",
        padding=True,
        truncation=True,
        max_length=256,
    )
    batch = {k: v.to(device) for k, v in batch.items()}

    with torch.inference_mode():
        logits = model(**batch).logits
        predictions.extend(logits.argmax(dim=-1).cpu().tolist())

y_true = df["label"].astype(int).to_numpy()
y_pred = np.array(predictions)

print("\nPER-CLASS EVALUATION")
print(classification_report(
    y_true,
    y_pred,
    labels=list(range(6)),
    target_names=labels,
    digits=4,
    zero_division=0,
))

print("\nCONFUSION MATRIX")
print("Rows = actual emotion; columns = predicted emotion")
print(pd.DataFrame(
    confusion_matrix(y_true, y_pred, labels=list(range(6))),
    index=labels,
    columns=labels,
))
