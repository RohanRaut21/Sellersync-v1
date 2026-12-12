from typing import List
import numpy as np
import shap

from app.services.feature_engineer import FEATURE_NAMES

FEATURE_INDEX = {name: idx for idx, name in enumerate(FEATURE_NAMES)}


class TreeShapExplainer:
    """Real-time TreeSHAP explainer mapping XGBoost feature attributions
    to seller-facing drivers for SellerSync's ShapExplainerChart.
    """

    def __init__(self, model):
        self.explainer = shap.TreeExplainer(model)

    def explain(
        self,
        x_opt: np.ndarray,
        current_price: float,
        recommended_price: float,
        stock: int,
        low_stock_threshold: int,
        rating: float,
        review_count: int,
        category: str,
        matched_brand: str,
        seasonal_info: dict,
        ctx: dict,
        margin_pct: int,
        predicted_demand_30d: int,
    ) -> dict:
        X = x_opt.reshape(1, -1)
        raw_shap = self.explainer.shap_values(X)[0]

        def val(name: str) -> float:
            return float(raw_shap[FEATURE_INDEX[name]])

        # Aggregate correlated model features into the 7 Stage-1 business concepts
        comp_price_impact = (
            val("competitor_min_price")
            + val("competitor_avg_price")
            + val("log_comp_min_price")
            + val("log_comp_avg_price")
            + val("price_ratio_vs_min")
            + val("price_ratio_vs_avg")
        )
        comp_stock_impact = val("competitor_in_stock_ratio") + val("min_comp_in_stock")
        rating_review_impact = val("own_rating") + val("log_review_count") + val("rating_vs_comp_avg")
        seasonal_impact = val("seasonal_trend_index")
        own_stock_impact = val("own_stock_status_code")
        price_point_impact = val("own_price") + val("log_own_price")
        category_impact = val("category_code")

        comp_price = ctx["competitor_min_price"]
        comp_in_stock_pct = int(round(ctx["competitor_in_stock_ratio"] * 100))
        seasonal_idx = seasonal_info["seasonal_trend_index"]

        grouped = [
            {
                "label": (
                    f"Competitive price position vs ₹{comp_price:,.2f} Amazon listing"
                    if comp_price_impact >= 0
                    else f"Amazon competitor priced at ₹{comp_price:,.2f}"
                ),
                "raw": comp_price_impact,
                "explanation": (
                    f"Amazon competitor is at ₹{comp_price:,.2f} vs your current ₹{current_price:,.2f}; "
                    f"optimal price ₹{recommended_price:,.2f} balances Buy-Box competitiveness and profit"
                ),
            },
            {
                "label": f"Seasonal trend index ({seasonal_idx:.2f}x • {matched_brand})",
                "raw": seasonal_impact,
                "explanation": (
                    f"{category} ({matched_brand}) seasonal index is {seasonal_idx:.2f}x for this month "
                    f"({seasonal_info['tier']} brand popularity tier)"
                ),
            },
            {
                "label": f"Customer rating & reviews ({rating:.1f}★ • {review_count:,} reviews)",
                "raw": rating_review_impact,
                "explanation": (
                    f"Your {rating:.1f}★ rating vs competitor {ctx['avg_comp_rating']:.1f}★ "
                    f"and {review_count:,} reviews directly influence conversion velocity"
                ),
            },
            {
                "label": (
                    "Item is out of stock"
                    if stock == 0
                    else f"Low stock warning ({stock} units)"
                    if stock <= max(1, low_stock_threshold)
                    else f"Healthy inventory ({stock} units)"
                ),
                "raw": own_stock_impact,
                "explanation": (
                    "Zero inventory pauses immediate fulfillment; price reflects optimal restock target"
                    if stock == 0
                    else f"Stock of {stock} units is below threshold ({low_stock_threshold}); "
                    f"slightly higher margin helps manage remaining inventory"
                    if stock <= max(1, low_stock_threshold)
                    else f"Sufficient inventory ({stock} units) supports full 30-day demand capture"
                ),
            },
            {
                "label": f"Competitor stock availability ({comp_in_stock_pct}% in stock)",
                "raw": comp_stock_impact,
                "explanation": (
                    "Competitor listing is low or out of stock, shifting buyer demand toward your listing"
                    if comp_in_stock_pct < 100
                    else "Amazon competitor is in stock, increasing price sensitivity"
                ),
            },
            {
                "label": f"Price elasticity at ₹{recommended_price:,.2f}",
                "raw": price_point_impact,
                "explanation": (
                    f"Stage-1 XGBoost elasticity curve estimates {predicted_demand_30d} units/month "
                    f"at ₹{recommended_price:,.2f}"
                ),
            },
            {
                "label": f"{category} category velocity",
                "raw": category_impact,
                "explanation": f"Baseline category demand pattern for {category}",
            },
        ]

        # Scale log-demand SHAP values into readable chart impacts
        drivers: List[dict] = []
        for item in grouped:
            scaled = round(item["raw"] * 25.0, 1)
            if abs(scaled) < 0.2:
                continue
            drivers.append(
                {
                    "feature": item["label"],
                    "impact": scaled,
                    "type": "positive" if scaled >= 0 else "negative",
                    "explanation": item["explanation"],
                }
            )

        if not drivers:
            top_fallback = sorted(grouped, key=lambda d: abs(d["raw"]), reverse=True)[:3]
            for item in top_fallback:
                scaled = round(item["raw"] * 25.0, 1)
                if scaled == 0.0:
                    scaled = 0.5 if item["raw"] >= 0 else -0.5
                drivers.append(
                    {
                        "feature": item["label"],
                        "impact": scaled,
                        "type": "positive" if scaled >= 0 else "negative",
                        "explanation": item["explanation"],
                    }
                )

        drivers.sort(key=lambda d: abs(d["impact"]), reverse=True)
        drivers = drivers[:6]

        if stock == 0:
            rationale = (
                f"Item is currently out of stock. Restock at ₹{recommended_price:,.2f} ({margin_pct}% margin) "
                f"to capture an estimated {predicted_demand_30d} units/month at a {seasonal_idx:.2f}x seasonal index."
            )
        else:
            direction = "Raising" if recommended_price > current_price else "Lowering" if recommended_price < current_price else "Keeping"
            rationale = (
                f"{direction} price to ₹{recommended_price:,.2f} maximizes 30-day profit at a {margin_pct}% margin, "
                f"benchmarked against Amazon competitor price (₹{comp_price:,.2f}) and a {seasonal_idx:.2f}x seasonal trend for {matched_brand}."
            )

        return {
            "shap_drivers": drivers,
            "pricing_rationale": rationale,
        }
