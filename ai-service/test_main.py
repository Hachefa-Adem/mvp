from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_fallback_is_explicit():
    response = client.post("/v1/analyze", json={"incident_id":"INC-1","description":"Large pothole"})
    assert response.status_code == 200
    body=response.json()
    assert body["classification"]["category"]=="Roads"
    assert body["model_status"]=="SIMULATION_FALLBACK"
