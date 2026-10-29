
from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"

for filename in ["train.csv", "validation.csv", "test.csv"]:
    path = DATA_DIR / filename

    if not path.exists():
        print(f"MISSING: {path}")
        continue

    df = pd.read_csv(path)

    label_cols = [
        c for c in df.columns
        if c not in ["id", "text", "example_very_unclear"]
    ]

    print(f"\n--- {filename} ---")
    print("Rows and columns:", df.shape)
    print("Has text column:", "text" in df.columns)
    print("Label count:", len(label_cols))
    print("Missing text values:", df["text"].isna().sum())

    if "id" in df.columns:
        print("Duplicate IDs:", df["id"].duplicated().sum())

    if label_cols:
        print("Labels per row:")
        print(df[label_cols].sum(axis=1).value_counts().sort_index())
        print("Most frequent labels:")
        print(df[label_cols].sum().sort_values(ascending=False).head(10))

print("\nDataset inspection completed.")
