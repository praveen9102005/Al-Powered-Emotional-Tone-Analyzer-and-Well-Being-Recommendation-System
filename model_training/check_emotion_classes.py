
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"

labels = ["sadness", "joy", "love", "anger", "fear", "surprise"]

for split in ["train", "validation", "test"]:
    path = DATA_DIR / f"dair_{split}.csv"
    df = pd.read_csv(path)

    print(f"\n{'=' * 45}")
    print(f"{split.upper()} DATASET")
    print(f"{'=' * 45}")

    counts = df["label"].value_counts().sort_index()

    for label_id, label_name in enumerate(labels):
        print(f"{label_name:10s}: {counts.get(label_id, 0)}")

    if "label_name" in df.columns:
        print("\nLove examples:")
        print(
            df.loc[df["label"] == 2, "text"]
            .head(5)
            .to_string(index=False)
        )
