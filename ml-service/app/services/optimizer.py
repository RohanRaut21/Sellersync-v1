import json
from pathlib import Path
from typing import Tuple
import joblib
import numpy as np

from app.services.feature_engineer import build_candidate_grid_matrix, build_feature_vector


class DemandAndPriceEngine:
    """Two-stage real-time engine:
    Stage 1: XGBoost demand regressor over the 7 scoped market/inventory/seasonal features.
    Stage 2: Vectorized profit-maximizing price search over Stage 1 demand predictions.
    """

    def __init__(self, model_path: Path, metadata_path: Path):
        if not Path(model_path).exists():
            raise FileNotFoundError(f"Model artifact not found: {model_path}")

        bundle = joblib.load(model_path)
        self.model = bundle["model"]
        self.feature_names = bundle["feature_names"]
        self.background_sample = bundle["background_sample"]

        self.metadata = {}
        if Path(metadata_path).exists():
            self.metadata = json.loads(Path(metadata_path).read_text(encoding="utf-8"))

        self.total_trees = int(getattr(self.model, "n_estimators", 300))

    def predict_demand_batch(self, X: np.ndarray) -> np.ndarray:
        pred_log = self.model.predict(X)
        return np.maximum(0.0, np.expm1(pred_log))

    def predict_demand_single(self, x_row: np.ndarray) -> float:
        X = x_row.reshape(1, -1)
        return float(self.predict_demand_batch(X)[0])

    def estimate_confidence(self, x_row: np.ndarray, has_competitors: bool, review_count: int, brand_matched: bool) -> int:
        X = x_row.reshape(1, -1)
        checkpoints = [
            max(40, int(self.total_trees * 0.60)),
            max(60, int(self.total_trees * 0.80)),
            self.total_trees,
        ]
        preds = [float(self.model.predict(X, iteration_range=(0, k))[0]) for k in checkpoints]
        spread = float(np.std(preds))

        # Base confidence from tree stability (low log-space spread -> higher confidence)
        stability_score = max(0.0, 92.0 - spread * 95.0)
        signal_bonus = (3.0 if has_competitors else 0.0) + (2.0 if review_count > 10 else 0.0) + (2.0 if brand_matched else 0.0)
        return int(round(min(98.0, max(72.0, stability_score + signal_bonus))))

    def optimize_price(
        self,
        current_price: float,
        cost_price: float,
        stock: int,
        sales_last_30d: int,
        ctx: dict,
        has_competitors: bool,
        review_count: int,
        brand_matched: bool,
    ) -> Tuple[dict, np.ndarray]:
        min_comp = ctx["competitor_min_price"]
        max_comp = ctx["competitor_max_price"]

        # Coarse candidate price search range
        low_price = max(cost_price * 1.02, min_comp * 0.72)
        high_price = max(current_price * 1.55, max_comp * 1.65, cost_price * 1.60)
        if high_price <= low_price:
            high_price = low_price * 1.45

        coarse_prices = np.linspace(low_price, high_price, 55, dtype=np.float32)
        X_coarse = build_candidate_grid_matrix(coarse_prices, ctx)
        coarse_demands = self.predict_demand_batch(X_coarse)

        if stock > 0:
            coarse_sellable = np.minimum(coarse_demands, float(stock))
        else:
            coarse_sellable = coarse_demands

        coarse_profits = (coarse_prices - cost_price) * coarse_sellable
        best_coarse_idx = int(np.argmax(coarse_profits))
        p_center = float(coarse_prices[best_coarse_idx])

        # Fine local refinement around coarse optimum
        fine_low = max(low_price, p_center * 0.94)
        fine_high = min(high_price, p_center * 1.06)
        fine_prices = np.linspace(fine_low, fine_high, 17, dtype=np.float32)
        X_fine = build_candidate_grid_matrix(fine_prices, ctx)
        fine_demands = self.predict_demand_batch(X_fine)

        if stock > 0:
            fine_sellable = np.minimum(fine_demands, float(stock))
        else:
            fine_sellable = fine_demands

        fine_profits = (fine_prices - cost_price) * fine_sellable
        best_idx = int(np.argmax(fine_profits))

        rec_price = round(float(fine_prices[best_idx]), 2)
        x_opt = X_fine[best_idx]
        opt_demand_30d = int(max(1, round(float(fine_demands[best_idx]))))

        # Baseline demand at current price for comparison
        x_curr = build_feature_vector(current_price, ctx)
        curr_demand_30d = max(1.0, self.predict_demand_single(x_curr))

        if stock == 0:
            pred_7d = 0
            demand_change_pct = "Out of Stock"
            runway_days = 0
        else:
            pred_7d = max(1, int(round(opt_demand_30d * (7.0 / 30.0))))
            baseline = float(sales_last_30d) if sales_last_30d > 0 else curr_demand_30d
            pct_diff = ((opt_demand_30d - baseline) / max(baseline, 1.0)) * 100.0
            sign = "+" if pct_diff >= 0 else ""
            demand_change_pct = f"{sign}{int(round(pct_diff))}%"
            daily_vel = opt_demand_30d / 30.0
            runway_days = max(1, int(round(stock / daily_vel))) if daily_vel > 0 else 99

        margin_pct = int(round(((rec_price - cost_price) / rec_price) * 100.0)) if rec_price > 0 else 0
        confidence = self.estimate_confidence(x_opt, has_competitors, review_count, brand_matched)

        return (
            {
                "predicted_demand_7d": pred_7d,
                "predicted_demand_30d": opt_demand_30d,
                "demand_change_percent": demand_change_pct,
                "recommended_price": rec_price,
                "confidence_score": confidence,
                "projected_margin": f"{margin_pct}%",
                "stock_runway_days": runway_days,
                "baseline_demand_30d": int(round(curr_demand_30d)),
                "margin_pct_num": margin_pct,
            },
            x_opt,
        )
