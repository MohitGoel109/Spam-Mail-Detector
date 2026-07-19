"""
Spam prediction service. Loads the trained TF-IDF vectorizer + Logistic
Regression model once at startup and exposes predict() with explainability
(top contributing terms, derived from TF-IDF weight * model coefficient).
"""
import logging
import re
import string
from pathlib import Path
from typing import Optional

import joblib

logger = logging.getLogger(__name__)

URL_RE = re.compile(r"(https?://\S+|www\.\S+)", re.IGNORECASE)

SPAM_TRIGGER_WORDS = {
    "free", "winner", "win", "cash", "prize", "urgent", "verify", "password",
    "click", "claim", "congratulations", "limited", "offer", "guarantee",
    "act now", "risk-free", "no obligation", "credit card", "suspended",
    "unusual activity", "confirm your account", "gift card", "lottery",
    "bitcoin", "crypto", "wire transfer", "inheritance", "loan approved",
}

STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "if", "in", "on", "at", "to", "for",
    "of", "with", "is", "it", "this", "that", "as", "are", "was", "were",
    "be", "been", "by", "from", "you", "your", "i", "we", "they", "he", "she",
}


class SpamPredictorNotLoadedError(RuntimeError):
    pass


class SpamPredictor:
    def __init__(self, model_path: str, vectorizer_path: str, model_version: str):
        self.model_path = Path(model_path)
        self.vectorizer_path = Path(vectorizer_path)
        self.model_version = model_version
        self.model = None
        self.vectorizer = None

    def load(self) -> None:
        if not self.model_path.exists() or not self.vectorizer_path.exists():
            logger.error(
                "Model artifacts not found at %s / %s. Run model/train.py first.",
                self.model_path, self.vectorizer_path,
            )
            raise FileNotFoundError(
                f"Missing model artifacts: {self.model_path}, {self.vectorizer_path}"
            )
        self.model = joblib.load(self.model_path)
        self.vectorizer = joblib.load(self.vectorizer_path)
        logger.info("Spam model loaded (version=%s)", self.model_version)

    @property
    def is_ready(self) -> bool:
        return self.model is not None and self.vectorizer is not None

    @staticmethod
    def clean_text(text: str) -> str:
        text = text.lower()
        text = re.sub(r"http\S+|www\.\S+", " URLTOKEN ", text)
        text = re.sub(r"<[^>]+>", " ", text)
        text = re.sub(r"\S+@\S+", " EMAILTOKEN ", text)
        text = text.translate(str.maketrans("", "", string.punctuation))
        tokens = [t for t in text.split() if t not in STOPWORDS]
        return " ".join(tokens)

    @staticmethod
    def extract_urls(text: str) -> list[str]:
        return list(dict.fromkeys(URL_RE.findall(text)))

    @staticmethod
    def extract_trigger_keywords(text: str) -> list[str]:
        lower = text.lower()
        return [w for w in SPAM_TRIGGER_WORDS if w in lower]

    def explain(self, cleaned_text: str, vec, top_n: int = 8) -> list[dict]:
        """Returns the terms in this specific email that contributed most to
        the spam prediction, ranked by |tfidf_weight * model_coefficient|."""
        if not hasattr(self.model, "coef_"):
            return []
        coefs = self.model.coef_[0]
        feature_names = self.vectorizer.get_feature_names_out()
        nonzero_indices = vec.nonzero()[1]

        internal_tokens = {"urltoken", "emailtoken"}
        contributions = []
        for idx in nonzero_indices:
            term = feature_names[idx]
            if any(t in term.split() for t in internal_tokens):
                continue
            weight = vec[0, idx] * coefs[idx]
            if abs(weight) < 1e-6:
                continue
            contributions.append({
                "term": term,
                "weight": round(float(weight), 4),
                "direction": "spam" if weight > 0 else "safe",
            })

        contributions.sort(key=lambda c: abs(c["weight"]), reverse=True)
        return contributions[:top_n]

    def predict(self, raw_text: str, threshold: float = 0.5, explain: bool = True) -> dict:
        if not self.is_ready:
            raise SpamPredictorNotLoadedError("Model not loaded. Call load() first.")

        cleaned = self.clean_text(raw_text)
        vec = self.vectorizer.transform([cleaned])

        proba = self.model.predict_proba(vec)[0]
        spam_probability = float(proba[1]) if len(proba) > 1 else float(proba[0])
        is_spam = spam_probability >= threshold
        confidence = spam_probability if is_spam else (1 - spam_probability)

        urls = self.extract_urls(raw_text)
        keywords = self.extract_trigger_keywords(raw_text)

        if is_spam and any(k in ("verify", "password", "confirm your account", "suspended") for k in keywords):
            category = "phishing"
        elif is_spam:
            category = "spam"
        elif keywords or urls:
            category = "suspicious"
        else:
            category = "safe"

        result = {
            "prediction": "spam" if is_spam else "not_spam",
            "confidence": round(confidence, 4),
            "spam_probability": round(spam_probability, 4),
            "category": category,
            "suspicious_keywords": keywords,
            "suspicious_urls": urls,
            "num_links": len(urls),
            "model_version": self.model_version,
        }

        if explain:
            result["top_contributors"] = self.explain(cleaned, vec)

        return result


predictor: Optional[SpamPredictor] = None


def get_predictor() -> SpamPredictor:
    if predictor is None or not predictor.is_ready:
        raise SpamPredictorNotLoadedError("Predictor not initialized")
    return predictor
