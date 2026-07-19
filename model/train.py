"""
Spam Model Training Script
---------------------------
Trains a TF-IDF + Logistic Regression spam classifier.

Usage:
    python train.py --data data.csv --out ../model

CSV format expected:
    label,text
    spam,"Congratulations! You've won a $1000 gift card..."
    ham,"Hey, are we still on for lunch tomorrow?"
"""
import argparse
import json
import re
import string
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score, f1_score
from sklearn.naive_bayes import MultinomialNB

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "if", "in", "on", "at", "to", "for",
    "of", "with", "is", "it", "this", "that", "as", "are", "was", "were",
    "be", "been", "by", "from", "you", "your", "i", "we", "they", "he", "she",
}


def clean_text(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r"http\S+|www\.\S+", " URLTOKEN ", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = re.sub(r"\S+@\S+", " EMAILTOKEN ", text)
    text = text.translate(str.maketrans("", "", string.punctuation))
    tokens = [t for t in text.split() if t not in STOPWORDS]
    return " ".join(tokens)


def load_dataset(path: str) -> pd.DataFrame:
    df = pd.read_csv(path)
    df.columns = [c.strip().lower() for c in df.columns]
    if "label" not in df.columns or "text" not in df.columns:
        raise ValueError("CSV must contain 'label' and 'text' columns")
    df["label"] = df["label"].str.strip().str.lower().map(
        lambda x: 1 if x in ("spam", "1", "phishing") else 0
    )
    df = df.dropna(subset=["text", "label"])
    return df


def bootstrap_sample_dataset(out_path: Path) -> Path:
    sample = pd.DataFrame({
        "label": ["spam", "ham", "spam", "ham", "spam", "ham", "spam", "ham"],
        "text": [
            "WIN a FREE iPhone now!!! Click http://bit.ly/claim to claim your prize",
            "Hey, can you send me the report before 5pm?",
            "URGENT: Your account has been suspended. Verify your password at http://fake-bank.com",
            "Let's grab lunch tomorrow at noon.",
            "Congratulations! You've been selected for a $1000 gift card, claim now",
            "Meeting moved to 3pm, see you in the conference room.",
            "Limited time offer, buy cheap meds online no prescription needed",
            "Please review the attached invoice and confirm payment.",
        ],
    })
    sample.to_csv(out_path, index=False)
    return out_path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=str, default=None, help="Path to labeled CSV (label,text)")
    parser.add_argument("--out", type=str, default=".", help="Output dir for model artifacts")
    args = parser.parse_args()

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.data and Path(args.data).exists():
        df = load_dataset(args.data)
    else:
        print("[WARN] No --data provided or file missing. Using bootstrap sample "
              "dataset (8 rows) purely so the pipeline runs end-to-end.\n"
              "        Replace with a real dataset before production use.", file=sys.stderr)
        tmp = out_dir / "_bootstrap_sample.csv"
        bootstrap_sample_dataset(tmp)
        df = load_dataset(str(tmp))

    df["clean_text"] = df["text"].apply(clean_text)

    X_train, X_test, y_train, y_test = train_test_split(
        df["clean_text"], df["label"], test_size=0.2, random_state=42,
        stratify=df["label"] if df["label"].nunique() > 1 else None,
    )

    vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 2), min_df=1)
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    clf = LogisticRegression(max_iter=1000, class_weight="balanced")
    clf.fit(X_train_vec, y_train)
    preds = clf.predict(X_test_vec)

    nb = MultinomialNB()
    nb.fit(X_train_vec, y_train)
    nb_preds = nb.predict(X_test_vec)

    metrics = {
        "logistic_regression": {
            "accuracy": accuracy_score(y_test, preds),
            "f1": f1_score(y_test, preds, zero_division=0),
        },
        "naive_bayes_baseline": {
            "accuracy": accuracy_score(y_test, nb_preds),
            "f1": f1_score(y_test, nb_preds, zero_division=0),
        },
        "n_train": len(X_train),
        "n_test": len(X_test),
    }

    print(json.dumps(metrics, indent=2))
    print("\nClassification report (Logistic Regression):")
    print(classification_report(y_test, preds, zero_division=0))

    joblib.dump(clf, out_dir / "spam_model.pkl")
    joblib.dump(vectorizer, out_dir / "tfidf_vectorizer.pkl")
    with open(out_dir / "metrics.json", "w") as f:
        json.dump(metrics, f, indent=2)
    with open(out_dir / "model_version.txt", "w") as f:
        f.write("v1.0.0")

    print(f"\nSaved model artifacts to {out_dir.resolve()}")


if __name__ == "__main__":
    main()
