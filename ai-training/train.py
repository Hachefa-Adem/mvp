import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

ROOT = Path(__file__).parent
ROWS = json.loads((ROOT / "data" / "nyc311.json").read_text(encoding="utf-8"))
df = pd.DataFrame(ROWS)
df["text"] = (df["complaint_type"].fillna("") + " " + df["descriptor"].fillna("") + " " + df["descriptor_2"].fillna("")).str.strip()

CATEGORY_RULES = [
    ("Public Lighting", ("street light", "streetlight", "lamp")),
    ("Water", ("water system", "sewer", "water leak", "hydrant", "catch basin")),
    ("Waste", ("sanitation", "dirty conditions", "missed collection", "dumping", "recycling")),
    ("Roads", ("street condition", "pothole", "roadway", "blocked driveway", "traffic signal")),
    ("Infrastructure", ("sidewalk", "bridge", "building", "curb", "public"),),
]

def city_category(text):
    text = text.lower()
    for category, keywords in CATEGORY_RULES:
        if any(keyword in text for keyword in keywords):
            return category
    return None

CRITICAL = ("collapse", "explosion", "fire", "gas leak", "electrocution", "live wire", "sinkhole", "flood")
HIGH = ("danger", "dangerous", "blocked", "pothole", "broken", "leak", "no street light", "no heat")

def proxy_priority(text):
    text = text.lower()
    if any(keyword in text for keyword in CRITICAL):
        return "Critical"
    if any(keyword in text for keyword in HIGH):
        return "High"
    return "Medium"

df["category"] = df["text"].map(city_category)
df_category = df.dropna(subset=["category"])
df["priority"] = df["text"].map(proxy_priority)

def train_model(frame, target, name):
    counts = frame[target].value_counts()
    eligible = counts[counts >= 2].index
    frame = frame[frame[target].isin(eligible)].copy()
    if frame[target].nunique() < 2:
        raise RuntimeError(f"{name}: not enough classes")
    train, test = train_test_split(frame, test_size=0.2, random_state=42, stratify=frame[target])
    model = Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True)),
        ("classifier", LogisticRegression(max_iter=1000, class_weight="balanced")),
    ])
    model.fit(train["text"], train[target])
    print(f"\n{name} report")
    print(classification_report(test[target], model.predict(test["text"]), zero_division=0))
    return model

category_model = train_model(df_category, "category", "category")
priority_model = train_model(df, "priority", "priority")

OUT = ROOT / "models"
OUT.mkdir(parents=True, exist_ok=True)
joblib.dump(category_model, OUT / "city_category.joblib")
joblib.dump(priority_model, OUT / "city_priority.joblib")
(OUT / "metadata.json").write_text(json.dumps({
    "source": "NYC 311 Open Data (Socrata erm2-nwe9)",
    "category_training_rows": int(len(df_category)),
    "priority_training_rows": int(len(df)),
    "priority_labels": "heuristic proxy labels; not validated emergency outcomes",
    "category_labels": "mapped from public complaint descriptors to CITY taxonomy",
}, indent=2), encoding="utf-8")
print(f"saved models to {OUT}")
