
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset
from sklearn.metrics import f1_score, precision_score, recall_score, accuracy_score
from transformers import (
    AutoTokenizer,
    AutoModelForSequenceClassification,
    Trainer,
    TrainingArguments,
)


ROOT = Path(__file__).resolve().parents[1]


class EmotionDataset(Dataset):
    def __init__(self, frame, label_columns, tokenizer):
        self.texts = frame["text"].fillna("").astype(str).tolist()
        self.labels = frame[label_columns].astype("float32").values
        self.encodings = tokenizer(
            self.texts,
            truncation=True,
            max_length=256,
        )

    def __len__(self):
        return len(self.texts)

    def __getitem__(self, idx):
        item = {
            key: torch.tensor(value[idx])
            for key, value in self.encodings.items()
        }
        item["labels"] = torch.tensor(self.labels[idx], dtype=torch.float32)
        return item


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", choices=["bert", "distilbert"], required=True)
    parser.add_argument("--data-dir", default=str(ROOT / "data"))
    parser.add_argument("--output-dir", default=None)
    parser.add_argument("--epochs", type=int, default=2)
    parser.add_argument("--batch-size", type=int, default=8)
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    output_dir = Path(
        args.output_dir or (
            ROOT / "backend" / "models" / f"{args.model}-goemotions"
        )
    )
    output_dir.mkdir(parents=True, exist_ok=True)

    train_df = pd.read_csv(data_dir / "train.csv")
    val_df = pd.read_csv(data_dir / "validation.csv")
    test_df = pd.read_csv(data_dir / "test.csv")

    excluded = {"id", "text", "example_very_unclear"}
    label_columns = [c for c in train_df.columns if c not in excluded]

    if "text" not in train_df.columns or not label_columns:
        raise ValueError("Training CSV needs a text column and emotion label columns.")

    for name, frame in [
        ("validation", val_df),
        ("test", test_df),
    ]:
        if not set(label_columns).issubset(frame.columns):
            raise ValueError(f"{name}.csv does not have the same emotion columns.")

    # Multi-label targets must be numeric 0/1 values.
    for frame in [train_df, val_df, test_df]:
        frame[label_columns] = frame[label_columns].fillna(0).astype("float32")

    model_names = {
        "bert": "google-bert/bert-base-uncased",
        "distilbert": "distilbert/distilbert-base-uncased",
    }
    model_name = model_names[args.model]

    label2id = {name: i for i, name in enumerate(label_columns)}
    id2label = {i: name for name, i in label2id.items()}

    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(
        model_name,
        num_labels=len(label_columns),
        id2label=id2label,
        label2id=label2id,
        problem_type="multi_label_classification",
    )

    train_dataset = EmotionDataset(train_df, label_columns, tokenizer)
    val_dataset = EmotionDataset(val_df, label_columns, tokenizer)
    test_dataset = EmotionDataset(test_df, label_columns, tokenizer)

    def metrics(eval_prediction):
        logits, labels = eval_prediction
        probs = 1 / (1 + np.exp(-np.clip(logits, -30, 30)))
        preds = (probs >= 0.5).astype(int)
        truth = labels.astype(int)

        return {
            "macro_f1": f1_score(
                truth, preds, average="macro", zero_division=0
            ),
            "micro_f1": f1_score(
                truth, preds, average="micro", zero_division=0
            ),
            "precision_macro": precision_score(
                truth, preds, average="macro", zero_division=0
            ),
            "recall_macro": recall_score(
                truth, preds, average="macro", zero_division=0
            ),
            "subset_accuracy": accuracy_score(truth, preds),
        }

    training_args = TrainingArguments(
        output_dir=str(output_dir / "checkpoints"),
        num_train_epochs=args.epochs,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        learning_rate=2e-5,
        weight_decay=0.01,
        eval_strategy="epoch",
        save_strategy="epoch",
        load_best_model_at_end=True,
        metric_for_best_model="eval_macro_f1",
        greater_is_better=True,
        logging_steps=50,
        report_to="none",
        fp16=torch.cuda.is_available(),
        seed=42,
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        compute_metrics=metrics,
    )

    trainer.train()

    print("\nValidation metrics:")
    print(trainer.evaluate(val_dataset))

    print("\nFinal test metrics:")
    print(trainer.evaluate(test_dataset, metric_key_prefix="test"))

    trainer.save_model(str(output_dir))
    tokenizer.save_pretrained(str(output_dir))

    print(f"\nSaved fine-tuned model to: {output_dir}")


if __name__ == "__main__":
    main()
