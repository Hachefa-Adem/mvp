import json
import urllib.parse
import urllib.request
from pathlib import Path

DATASET = "erm2-nwe9"
LIMIT = 50000
OUT = Path(__file__).parent / "data" / "nyc311.json"
OUT.parent.mkdir(parents=True, exist_ok=True)

query = urllib.parse.urlencode({"$limit": LIMIT, "$select": "complaint_type,descriptor,descriptor_2,status"})
url = f"https://data.cityofnewyork.us/resource/{DATASET}.json?{query}"
with urllib.request.urlopen(url, timeout=120) as response:
    rows = json.loads(response.read().decode("utf-8"))
OUT.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
print(f"downloaded {len(rows)} records to {OUT}")
