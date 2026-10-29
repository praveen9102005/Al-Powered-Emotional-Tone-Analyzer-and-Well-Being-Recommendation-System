
from pathlib import Path

import numpy as np
import pandas as pd
from datasets import Dataset
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    DataCollatorWithPadding,
    TrainingArguments,
    Trainer,
)

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
MODEL_DIR = ROOT / "backend" / "models" / "distilbert-dair-emotion"

CHECKPOINT = "distilbert/distilbert-base-uncased"
LABELS = ["sadness", "joy", "love", "anger", "fear", "surprise"]
NUM_LABELS = len(LABELS)

print("Loading DAIR.AI CSV files...")

train_df = pd.read_csv(DATA_DIR / "dair_train.csv")
val_df = pd.read_csv(DATA_DIR / "dair_validation.csv")
test_df = pd.read_csv(DATA_DIR / "dair_test.csv")

for name, df in [
    ("train", train_df),
    ("validation", val_df),
    ("test", test_df),
]:
    if not {"text", "label"}.issubset(df.columns):
        raise ValueError(
            f"{name} CSV must contain 'text' and 'label' columns."
        )

    df.dropna(subset=["text", "label"], inplace=True)
    df["label"] = df["label"].astype(int)

    if not df["label"].between(0, NUM_LABELS - 1).all():
        raise ValueError(f"Unexpected label ID in {name} dataset.")

print("Train:", len(train_df))
print("Validation:", len(val_df))
print("Test:", len(test_df))

tokenizer = AutoTokenizer.from_pretrained(CHECKPOINT)

def prepare_dataset(df):
    dataset = Dataset.from_pandas(
        df[["text", "label"]].reset_index(drop=True)
    )

    def tokenize(batch):
        return tokenizer(
            batch["text"],
            truncation=True,
            max_length=256,
        )

    return dataset.map(tokenize, batched=True)

train_dataset = prepare_dataset(train_df)
val_dataset = prepare_dataset(val_df)
test_dataset = prepare_dataset(test_df)

id2label = {i: name for i, name in enumerate(LABELS)}
label2id = {name: i for i, name in enumerate(LABELS)}

model = AutoModelForSequenceClassification.from_pretrained(
    CHECKPOINT,
    num_labels=NUM_LABELS,
    id2label=id2label,
    label2id=label2id,
    problem_type="single_label_classification",
)

def compute_metrics(eval_pred):
    logits, labels = eval_pred
    predictions = np.argmax(logits, axis=-1)

    precision, recall, f1, _ = precision_recall_fscore_support(
        labels,
        predictions,
        average="macro",
        zero_division=0,
    )

    return {
        "accuracy": accuracy_score(labels, predictions),
        "macro_precision": precision,
        "macro_recall": recall,
        "macro_f1": f1,
    }

training_args = TrainingArguments(
    output_dir=str(ROOT / "training_output" / "dair-distilbert"),
    eval_strategy="epoch",
    save_strategy="epoch",
    learning_rate=2e-5,
    per_device_train_batch_size=8,
    per_device_eval_batch_size=16,
    num_train_epochs=3,
    weight_decay=0.01,
    load_best_model_at_end=True,
    metric_for_best_model="eval_macro_f1",
    greater_is_better=True,
    save_total_limit=2,
    logging_steps=100,
    report_to="none",
    seed=42,
)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=train_dataset,
    eval_dataset=val_dataset,
    processing_class=tokenizer,
    data_collator=DataCollatorWithPadding(tokenizer=tokenizer),
    compute_metrics=compute_metrics,
)

print("Starting DistilBERT training...")
trainer.train()

print("\nEvaluating on the held-out test set...")
test_metrics = trainer.evaluate(
    eval_dataset=test_dataset,
    metric_key_prefix="test",
)
print(test_metrics)

MODEL_DIR.mkdir(parents=True, exist_ok=True)
trainer.save_model(str(MODEL_DIR))
tokenizer.save_pretrained(str(MODEL_DIR))

print(f"\nModel and tokenizer saved to: {MODEL_DIR}")
print("Training completed.")
