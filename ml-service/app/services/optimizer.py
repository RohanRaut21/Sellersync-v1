import json
import math
from pathlib import Path
from typing import Tuple
import joblib
import numpy as np

from app.services.feature_engineer import build_candidate_grid_matrix, build_feature_vector

CATEGORY_DEMAND_BASELINES = {
    "electronics": (110.0, 2800.0),
    "smartphones & accessories": (135.0, 1800.0),
    "computers & accessories": (85.0, 4200.0),
    "home appliances": (65.0, 5500.0),
    "home & kitchen": (125.0, 1400.0),
    "beauty & personal care": (195.0, 650.0),
    "apparel & fashion": (160.0, 1100.0),
    "fitness & sports": (140.0, 1300.0),
    "health & supplements": (175.0, 950.0),
    "grocery & gourmet": (240.0, 450.0),
    "baby care": (210.0, 700.0),
    "toys & games": (130.0, 900.0),
    "books & stationery": (180.0, 420.0),
    "luggage & travel": (75.0, 2900.0),
    "watches & eyewear": (95.0, 2200.0),
    "automotive & tools": (105.0, 1500.0),
    "pet supplies": (165.0, 800.0),
    "general": (120.0, 1200.0),
}


class DemandAndPriceEngine:
    """Two-stage real-time engine:
    Stage 1: XGBoost demand regressor over the 7 scoped market/inventory/seasonal features.
    Stage 2: Monotone-smoothed profit-maximizing price search over Stage 1 demand predictions.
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

    def compute_demand_score(self, predicted_demand_30d: float, category: str, price: float) -> Tuple[int, str]:
        base_vol, median_price = CATEGORY_DEMAND_BASELINES.get(
            (category or "General").strip().lower(), (120.0, 1200.0)
        )
        expected_ref = base_vol * ((median_price / max(price, 80.0)) ** 0.38)
        ratio = predicted_demand_30d / max(expected_ref, 1.0)
        # Smooth logistic mapping centered at ratio=1.0 -> ~62
        score = int(round(100.0 / (1.0 + float(np.exp(-1.55 * (ratio - 0.68))))))
        score = max(5, min(99, score))
        if score >= 80:
            tier = "Surging Demand"
        elif score >= 62:
            tier = "High Demand"
        elif score >= 40:
            tier = "Moderate Demand"
        else:
            tier = "Low Demand"
        return score, tier

    def optimize_price(
        self,
        current_price: float,
        cost_price: float,
        stock: int,
        low_stock_threshold: int,
        sales_last_30d: int,
        category: str,
        ctx: dict,
        has_competitors: bool,
        review_count: int,
        brand_matched: bool,
    ) -> Tuple[dict, np.ndarray]:
        comp_price = ctx["competitor_min_price"]

        # Anchor candidate price grid strictly below competitor price whenever cost allows a profit margin,
        # maximizing expected profit weighted by Buy-Box conversion probability.
        can_undercut = has_competitors and cost_price < comp_price
        if can_undercut:
            strict_below = math.floor((comp_price - 0.01) * 100.0 + 1e-6) / 100.0
            target_high = min(comp_price * 0.995, comp_price - (1.0 if comp_price >= 20.0 else 0.05))
            if cost_price * 1.015 < target_high:
                high_price = target_high
                low_price = min(high_price * 0.99, max(cost_price * 1.015, comp_price * 0.90))
            else:
                high_price = max(round((cost_price + comp_price) * 0.5, 2), strict_below)
                high_price = min(high_price, strict_below)
                low_price = min(high_price * 0.998, max(cost_price * 1.001, (cost_price + high_price) * 0.5))
        elif has_competitors:
            # Cost >= competitor price: cannot profitably undercut, keep narrow positive margin floor
            low_price = cost_price * 1.01
            high_price = cost_price * 1.05
        else:
            low_price = max(cost_price * 1.02, current_price * 0.90)
            high_price = max(low_price * 1.05, current_price * 1.10)

        # Dense 121-point grid in a single fast XGBoost batch predict
        grid_prices = np.linspace(low_price, high_price, 121, dtype=np.float32)
        X_grid = build_candidate_grid_matrix(grid_prices, ctx)
        raw_log_demands = self.model.predict(X_grid).astype(np.float64)

        # Fit an asymmetric hinge-quadratic elasticity curve in u = log(P / comp_price):
        # preserves the Buy-Box resistance above comp_price (u > 0) while keeping profit strictly smooth & unimodal
        u = np.log(np.maximum(grid_prices.astype(np.float64), 1.0) / max(comp_price, 1.0))
        u_pos = np.maximum(0.0, u)
        if np.any(u_pos > 1e-9):
            A = np.column_stack([np.ones_like(u), u, u_pos, u ** 2])
            # Small ridge penalty stabilizes coefficients when u range is narrow
            ridge = np.diag([0.0, 1e-4, 1e-4, 1e-3])
            beta = np.linalg.solve(A.T @ A + ridge, A.T @ raw_log_demands)
            c0, b_neg, b_hinge, a_quad = float(beta[0]), float(beta[1]), float(beta[2]), float(beta[3])
        else:
            A = np.column_stack([np.ones_like(u), u, u ** 2])
            ridge = np.diag([0.0, 1e-4, 1e-3])
            beta = np.linalg.solve(A.T @ A + ridge, A.T @ raw_log_demands)
            c0, b_neg, b_hinge, a_quad = float(beta[0]), float(beta[1]), 0.0, float(beta[2])

        # Enforce economic sanity: demand decreases with price (b_neg <= -0.5, b_hinge <= 0, a_quad <= -0.1)
        b_neg = min(b_neg, -0.5)
        b_hinge = min(b_hinge, 0.0)
        a_quad = min(a_quad, -0.10)

        smoothed_log = c0 + b_neg * u + b_hinge * u_pos + a_quad * (u ** 2)
        smoothed_log = np.minimum.accumulate(smoothed_log)
        smoothed_demands = np.maximum(0.0, np.expm1(smoothed_log))

        # Maximize smooth unimodal expected profit; when competitors exist, weight by Buy-Box conversion lift
        # so meaningful undercuts below competitor_price increase expected sales probability.
        prices_f64 = grid_prices.astype(np.float64)
        if can_undercut:
            undercut_frac = np.maximum(0.0, (comp_price - prices_f64) / max(comp_price, 1.0))
            comp_pressure = 0.55 + 0.45 * float(ctx.get("competitor_in_stock_ratio", 1.0))
            win_prob_lift = 1.0 + comp_pressure * 0.45 * (1.0 - np.exp(-undercut_frac / 0.025))
            profits = (prices_f64 - cost_price) * smoothed_demands * win_prob_lift
        else:
            profits = (prices_f64 - cost_price) * smoothed_demands
        best_idx = int(np.argmax(profits))

        # Parabolic sub-grid interpolation around peak for continuous price stability
        if 0 < best_idx < len(grid_prices) - 1:
            y_l, y_c, y_r = profits[best_idx - 1], profits[best_idx], profits[best_idx + 1]
            denom = y_l - 2.0 * y_c + y_r
            if denom < -1e-9:
                shift = 0.5 * (y_l - y_r) / denom
                shift = float(np.clip(shift, -0.5, 0.5))
                step = float(grid_prices[1] - grid_prices[0])
                rec_price = float(grid_prices[best_idx]) + shift * step
            else:
                rec_price = float(grid_prices[best_idx])
        else:
            rec_price = float(grid_prices[best_idx])

        # Gentle, bounded scarcity adjustment (+2.5%) when stock is critically low instead of wild jumps
        if 0 < stock <= max(1, low_stock_threshold):
            rec_price = min(high_price, rec_price * 1.025)

        rec_price = round(float(np.clip(rec_price, low_price, high_price)), 2)
        if can_undercut:
            strict_below = math.floor((comp_price - 0.01) * 100.0 + 1e-6) / 100.0
            rec_price = min(rec_price, strict_below)

        # Evaluate exact optimal vector at rec_price for TreeSHAP & metrics
        x_opt = build_feature_vector(rec_price, ctx)
        opt_demand_val = float(np.interp(rec_price, grid_prices.astype(np.float64), smoothed_demands))
        opt_demand_30d = int(max(1, round(opt_demand_val)))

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
        demand_score, demand_tier = self.compute_demand_score(curr_demand_30d, category, current_price)

        return (
            {
                "predicted_demand_7d": pred_7d,
                "predicted_demand_30d": opt_demand_30d,
                "demand_change_percent": demand_change_pct,
                "demand_score": demand_score,
                "demand_tier": demand_tier,
                "recommended_price": rec_price,
                "confidence_score": confidence,
                "projected_margin": f"{margin_pct}%",
                "stock_runway_days": runway_days,
                "baseline_demand_30d": int(round(curr_demand_30d)),
                "margin_pct_num": margin_pct,
            },
            x_opt,
        )
