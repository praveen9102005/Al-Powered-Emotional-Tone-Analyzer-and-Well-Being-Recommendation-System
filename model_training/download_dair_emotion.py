
from pathlib import Path
from datasets import load_dataset

# Find the project root and data folder
ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

print("Downloading DAIR.AI dataset...")

dataset = load_dataset("dair-ai/emotion", "split")

for split_name in ["train", "validation", "test"]:
    df = dataset[split_name].to_pandas()

    label_feature = dataset[split_name].features["label"]
    df["label_name"] = [
        label_feature.int2str(int(label))
        for label in df["label"]
    ]

    file_path = DATA_DIR / f"dair_{split_name}.csv"
    df.to_csv(file_path, index=False)

    print(f"Created: {file_path}")
    print(f"Number of rows: {len(df)}")

print("All three CSV files created successfully!")
