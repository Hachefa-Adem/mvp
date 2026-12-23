from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional
from pathlib import Path
import joblib

app = FastAPI(title="CITY AI Service", version="1.0")
MODELS = Path(__file__).parent / "models"
CATEGORY_MODEL = joblib.load(MODELS / "city_category.joblib") if (MODELS / "city_category.joblib").exists() else None
PRIORITY_MODEL = joblib.load(MODELS / "city_priority.joblib") if (MODELS / "city_priority.joblib").exists() else None

class AnalysisRequest(BaseModel):
    incident_id: str
    category_hint: Optional[str] = None
    description: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

@app.get("/health")
def health():
    return {"status": "ok", "model": "development-fallback"}

@app.post("/v1/analyze")
def analyze(payload: AnalysisRequest):
    text = (payload.description or payload.category_hint or "").lower()
    model_text = f"{payload.category_hint or ''} {payload.description or ''}".strip()
    if CATEGORY_MODEL is not None and model_text:
        category = str(CATEGORY_MODEL.predict([model_text])[0])
        category_confidence = float(max(CATEGORY_MODEL.predict_proba([model_text])[0]))
        model_status = "TRAINED_PUBLIC_DATA_PROXY"
    else:
        category = "Infrastructure"
        category_confidence = 0.35
        model_status = "SIMULATION_FALLBACK"
    if PRIORITY_MODEL is not None and model_text:
        urgency = str(PRIORITY_MODEL.predict([model_text])[0])
        priority_confidence = float(max(PRIORITY_MODEL.predict_proba([model_text])[0]))
        urgent_terms = ("danger", "dangerous", "collapse", "explosion", "fire", "flood", "accident", "blocked")
        if any(term in model_text.lower() for term in urgent_terms):
            urgency = "Critical"
            priority_confidence = max(priority_confidence, 0.85)
    else:
        urgency = "Medium"
        priority_confidence = 0.30
        model_status = "SIMULATION_FALLBACK"
    return {
        "incident_id": payload.incident_id,
        "classification": {"category": category, "confidence": category_confidence},
        "severity": {"recommended_priority": urgency, "confidence": priority_confidence},
        "duplicates": [],
        "model_status": model_status,
        "warning": "Trained on public NYC 311 mappings and heuristic proxy priority labels; not a production-validated emergency model."
    }
