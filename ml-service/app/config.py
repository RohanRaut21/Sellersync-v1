from pathlib import Path
import os

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
ARTIFACTS_DIR = BASE_DIR / "artifacts"

SEASONAL_DB_PATH = Path(os.getenv("SEASONAL_DB_PATH", str(DATA_DIR / "seasonal_trends.db")))
DEMAND_MODEL_PATH = Path(os.getenv("DEMAND_MODEL_PATH", str(ARTIFACTS_DIR / "demand_xgb.joblib")))
METADATA_PATH = Path(os.getenv("METADATA_PATH", str(ARTIFACTS_DIR / "model_metadata.json")))
HOST = os.getenv("ML_HOST", "0.0.0.0" if os.getenv("PORT") else "127.0.0.1")
PORT = int(os.getenv("PORT", os.getenv("ML_PORT", "8000")))
