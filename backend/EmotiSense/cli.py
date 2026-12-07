
"""Command line interface for EmotiSense."""

import argparse
import json
from pathlib import Path


def analyze(text: str):
    try:
        from app.nlp import analyze_text
    except ImportError as exc:
        raise RuntimeError(
            "Install EmotiSense from the project root with backend dependencies."
        ) from exc
    return analyze_text(text)


def deep_analyze(text: str):
    try:
        from app.emotion_model import predict_emotions
    except ImportError as exc:
        raise RuntimeError(
            "Deep emotion model dependencies are not installed."
        ) from exc
    return predict_emotions(text)


def main():
    parser = argparse.ArgumentParser(
        prog="emotisense",
        description="Analyse text using EmotiSense."
    )

    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--text", help="Text to analyse")
    group.add_argument("--file", type=Path, help="UTF-8 text file to analyse")

    parser.add_argument(
        "--deep",
        action="store_true",
        help="Use the DistilBERT deep emotion model"
    )

    args = parser.parse_args()

    if args.file:
        if not args.file.is_file():
            parser.error(f"File not found: {args.file}")
        text = args.file.read_text(encoding="utf-8")
    else:
        text = args.text

    try:
        result = deep_analyze(text) if args.deep else analyze(text)
        print(json.dumps(result, indent=2, ensure_ascii=False, default=str))
    except Exception as exc:
        parser.exit(1, f"Analysis failed: {exc}\n")


if __name__ == "__main__":
    main()
