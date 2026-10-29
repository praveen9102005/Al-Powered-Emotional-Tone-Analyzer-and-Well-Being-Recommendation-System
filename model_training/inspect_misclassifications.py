
from pathlib import Path

import pandas as pd
import torch
from transformers import AutoTokenizer, AutoModelForSequenceClassification

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
MODEL_DIR = ROOT / "backend" / "models" / "distilbert-dair-emotion"

labels = ["sadness", "joy", "love", "anger", "fear", "surprise"]

df = pd.read_csv(DATA_DIR / "dair_test.csv").dropna(subset=["text", "label"])
df = df.reset_index(drop=True)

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
    batch = {key: value.to(device) for key, value in batch.items()}

    with torch.inference_mode():
        logits = model(**batch).logits
        predictions.extend(logits.argmax(dim=-1).cpu().tolist())

df["actual"] = df["label"].astype(int).map(dict(enumerate(labels)))
df["predicted"] = pd.Series(predictions).map(dict(enumerate(labels)))

pairs = [("love", "joy"), ("surprise", "fear"), ("surprise", "joy")]

for actual, predicted in pairs:
    subset = df[
        (df["actual"] == actual) &
        (df["predicted"] == predicted)
    ]

    print(f"\n{actual.upper()} predicted as {predicted.upper()}: {len(subset)}")
    for _, row in subset.head(10).iterrows():
        print("-", row["text"])
