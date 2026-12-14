import json
from datetime import datetime, timezone
import joblib
import numpy as np
from sklearn.metrics import mean_absolute_error, mean_absolute_percentage_error, r2_score, root_mean_squared_error
from sklearn.model_selection import train_test_split
from xgboost import XGBRegressor

from app.config import ARTIFACTS_DIR, DEMAND_MODEL_PATH, METADATA_PATH
from app.services.feature_engineer import CATEGORIES, FEATURE_NAMES, MONOTONE_CONSTRAINTS
from training.generate_dataset import generate_training_data


def train_and_save() -> dict:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)

    print("[Train] Generating 90,000-row training dataset calibrated with seasonal_trends.db...")
    X, y_log = generate_training_data(n_samples=90000, seed=42)

    X_train, X_val, y_train, y_val = train_test_split(X, y_log, test_size=0.20, random_state=42)

    model = XGBRegressor(
        n_estimators=550,
        max_depth=5,
        learning_rate=0.04,
        subsample=0.90,
        colsample_bytree=1.0,
        min_child_weight=12,
        reg_alpha=0.2,
        reg_lambda=4.0,
        tree_method="hist",
        monotone_constraints=MONOTONE_CONSTRAINTS,
        random_state=42,
        n_jobs=-1,
    )

    print("[Train] Fitting Stage-1 XGBoost Demand Regressor with monotone price constraints...")
    model.fit(
        X_train,
        y_train,
        eval_set=[(X_val, y_val)],
        verbose=False,
    )

    val_pred_log = model.predict(X_val)
    y_val_units = np.expm1(y_val)
    val_pred_units = np.maximum(0.0, np.expm1(val_pred_log))

    mae_units = float(mean_absolute_error(y_val_units, val_pred_units))
    rmse_units = float(root_mean_squared_error(y_val_units, val_pred_units))
    mape = float(mean_absolute_percentage_error(y_val_units, val_pred_units))
    r2_log = float(r2_score(y_val, val_pred_log))

    # Monotonicity sanity check across validation sample (indices 0=own_price, 1=log_own_price, 2=ratio_min, 3=ratio_avg)
    sample_X = X_val[:300].copy()
    low_prices = sample_X.copy()
    high_prices = sample_X.copy()
    low_prices[:, 0] *= 0.90
    low_prices[:, 1] = np.log1p(low_prices[:, 0])
    low_prices[:, 2] *= 0.90
    low_prices[:, 3] *= 0.90
    high_prices[:, 0] *= 1.15
    high_prices[:, 1] = np.log1p(high_prices[:, 0])
    high_prices[:, 2] *= 1.15
    high_prices[:, 3] *= 1.15
    mono_violations = int(np.sum(model.predict(high_prices) > model.predict(low_prices) + 1e-6))

    # Save small background sample for fast TreeSHAP baseline
    bg_idx = np.random.default_rng(42).choice(len(X_train), size=min(128, len(X_train)), replace=False)
    background_sample = X_train[bg_idx]

    joblib.dump(
        {
            "model": model,
            "feature_names": FEATURE_NAMES,
            "categories": CATEGORIES,
            "background_sample": background_sample,
        },
        DEMAND_MODEL_PATH,
        compress=3,
    )

    metadata = {
        "model_version": "xgb-demand-v6",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "train_samples": int(len(X_train)),
        "val_samples": int(len(X_val)),
        "feature_names": FEATURE_NAMES,
        "monotone_constraints": list(MONOTONE_CONSTRAINTS),
        "metrics": {
            "val_r2_log": round(r2_log, 4),
            "val_mae_units": round(mae_units, 2),
            "val_rmse_units": round(rmse_units, 2),
            "val_mape_pct": round(mape * 100.0, 2),
            "monotonicity_violations": mono_violations,
        },
    }
    METADATA_PATH.write_text(json.dumps(metadata, indent=2), encoding="utf-8")

    print(f"[Train] Saved model to {DEMAND_MODEL_PATH}")
    print(f"[Train] Validation Metrics: {json.dumps(metadata['metrics'])}")
    return metadata


if __name__ == "__main__":
    train_and_save()
