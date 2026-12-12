from contextlib import asynccontextmanager
import time
from fastapi import FastAPI, HTTPException

from app.config import DEMAND_MODEL_PATH, METADATA_PATH, SEASONAL_DB_PATH
from app.schemas import PredictRequest, PredictResponse, SimulateRequest, SimulateResponse, Stage1Features
from app.services.explainer import TreeShapExplainer
from app.services.feature_engineer import build_feature_vector, extract_market_context
from app.services.optimizer import DemandAndPriceEngine
from app.services.seasonal_lookup import SeasonalTrendStore

state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    seasonal_store = SeasonalTrendStore(SEASONAL_DB_PATH)
    engine = DemandAndPriceEngine(DEMAND_MODEL_PATH, METADATA_PATH)
    explainer = TreeShapExplainer(engine.model)

    state["seasonal_store"] = seasonal_store
    state["engine"] = engine
    state["explainer"] = explainer
    print(
        f"[ML Service] Loaded XGBoost ({engine.metadata.get('model_version', 'v1')}), "
        f"TreeSHAP explainer, and {seasonal_store.count} seasonal brand entries."
    )
    yield
    state.clear()


app = FastAPI(
    title="SellerSync Real-Time ML Service",
    version="1.0.0",
    description="Two-stage XGBoost demand forecasting + profit-maximizing pricing + TreeSHAP explainability",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    engine: DemandAndPriceEngine = state.get("engine")
    seasonal_store: SeasonalTrendStore = state.get("seasonal_store")
    if not engine or not seasonal_store:
        raise HTTPException(status_code=503, detail="ML artifacts not loaded")
    return {
        "status": "ok",
        "model_loaded": True,
        "model_version": engine.metadata.get("model_version", "xgb-demand-v1"),
        "seasonal_entries": seasonal_store.count,
        "metrics": engine.metadata.get("metrics", {}),
    }


@app.post("/predict", response_model=PredictResponse)
def predict(req: PredictRequest):
    t0 = time.perf_counter()
    seasonal_store: SeasonalTrendStore = state["seasonal_store"]
    engine: DemandAndPriceEngine = state["engine"]
    explainer: TreeShapExplainer = state["explainer"]

    seasonal_info = seasonal_store.lookup(
        category=req.category,
        brand=req.brand,
        product_name=req.name,
        marketplace=req.marketplace,
        month=req.month,
    )

    competitors_dicts = [c.model_dump() for c in req.competitors]
    ctx = extract_market_context(
        current_price=req.current_price,
        stock=req.stock,
        low_stock_threshold=req.low_stock_threshold,
        category=req.category,
        rating=req.rating,
        review_count=req.review_count,
        seasonal_trend_index=seasonal_info["seasonal_trend_index"],
        competitors=competitors_dicts,
    )

    brand_matched = seasonal_info["tier"] != "Generic"
    opt, x_opt = engine.optimize_price(
        current_price=req.current_price,
        cost_price=req.cost_price,
        stock=req.stock,
        low_stock_threshold=req.low_stock_threshold,
        sales_last_30d=req.sales_last_30d,
        category=req.category,
        ctx=ctx,
        has_competitors=len(competitors_dicts) > 0,
        review_count=req.review_count,
        brand_matched=brand_matched,
    )

    shap_out = explainer.explain(
        x_opt=x_opt,
        current_price=req.current_price,
        recommended_price=opt["recommended_price"],
        stock=req.stock,
        low_stock_threshold=req.low_stock_threshold,
        rating=req.rating,
        review_count=req.review_count,
        category=req.category,
        matched_brand=seasonal_info["matched_brand"],
        seasonal_info=seasonal_info,
        ctx=ctx,
        margin_pct=opt["margin_pct_num"],
        predicted_demand_30d=opt["predicted_demand_30d"],
    )

    own_stock_label = (
        "Out of Stock"
        if req.stock <= 0
        else "Low Stock"
        if req.stock <= max(1, req.low_stock_threshold)
        else "In Stock"
    )
    comp_in_stock_pct = int(round(ctx["competitor_in_stock_ratio"] * 100))
    comp_count = len(competitors_dicts)
    comp_in_stock_count = int(round(ctx["competitor_in_stock_ratio"] * comp_count)) if comp_count > 0 else 0
    comp_stock_summary = (
        f"{comp_in_stock_count} of {comp_count} In Stock"
        if comp_count > 0
        else "No rivals tracked"
    )

    stage1_features = Stage1Features(
        own_price=round(float(req.current_price), 2),
        price_ratio_vs_competitor=round(float(req.current_price / max(ctx["competitor_min_price"], 1e-6)), 2),
        own_stock=int(req.stock),
        low_stock_threshold=int(req.low_stock_threshold),
        own_stock_status=own_stock_label,
        competitor_price=round(float(ctx["competitor_min_price"]), 2),
        competitor_count=comp_count,
        competitor_in_stock_pct=comp_in_stock_pct,
        competitor_stock_summary=comp_stock_summary,
        product_category=req.category or "General",
        own_rating=round(float(req.rating), 2),
        review_count=int(req.review_count),
        competitor_rating=round(float(ctx["avg_comp_rating"]), 2),
        seasonal_trend_index=seasonal_info["seasonal_trend_index"],
        matched_brand=seasonal_info["matched_brand"],
        brand_popularity_tier=seasonal_info["tier"],
    )

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    return PredictResponse(
        predicted_demand_7d=opt["predicted_demand_7d"],
        predicted_demand_30d=opt["predicted_demand_30d"],
        demand_change_percent=opt["demand_change_percent"],
        demand_score=opt["demand_score"],
        demand_tier=opt["demand_tier"],
        recommended_price=opt["recommended_price"],
        confidence_score=opt["confidence_score"],
        projected_margin=opt["projected_margin"],
        stock_runway_days=opt["stock_runway_days"],
        pricing_rationale=shap_out["pricing_rationale"],
        shap_drivers=shap_out["shap_drivers"],
        stage1_features=stage1_features,
        seasonal_trend_index=seasonal_info["seasonal_trend_index"],
        matched_brand=seasonal_info["matched_brand"],
        inference_ms=elapsed_ms,
    )


@app.post("/simulate", response_model=SimulateResponse)
def simulate(req: SimulateRequest):
    t0 = time.perf_counter()
    seasonal_store: SeasonalTrendStore = state["seasonal_store"]
    engine: DemandAndPriceEngine = state["engine"]

    seasonal_info = seasonal_store.lookup(
        category=req.category,
        brand=req.brand,
        product_name=req.name,
        marketplace=req.marketplace,
        month=req.month,
    )

    competitors_dicts = [c.model_dump() for c in req.competitors]
    ctx = extract_market_context(
        current_price=req.current_price,
        stock=req.stock,
        low_stock_threshold=req.low_stock_threshold,
        category=req.category,
        rating=req.rating,
        review_count=req.review_count,
        seasonal_trend_index=seasonal_info["seasonal_trend_index"],
        competitors=competitors_dicts,
    )

    # Batch both candidate_price and current_price in a single XGBoost call
    x_cand = build_feature_vector(req.candidate_price, ctx)
    x_curr = build_feature_vector(req.current_price, ctx)
    import numpy as np

    demands = engine.predict_demand_batch(np.vstack([x_cand, x_curr]))
    cand_demand_raw = float(demands[0])
    curr_demand_raw = float(demands[1])

    if req.stock == 0:
        sim_demand_30d = 0
        curr_demand_30d = 0
    else:
        sim_demand_30d = max(1, int(round(cand_demand_raw)))
        curr_demand_30d = max(1, int(round(curr_demand_raw)))

    sim_margin_pct = int(round(((req.candidate_price - req.cost_price) / req.candidate_price) * 100.0))
    sim_revenue = int(round(req.candidate_price * sim_demand_30d))
    sim_profit = int(round((req.candidate_price - req.cost_price) * sim_demand_30d))
    curr_profit = int(round((req.current_price - req.cost_price) * curr_demand_30d))
    profit_delta = sim_profit - curr_profit

    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    return SimulateResponse(
        product_id=req.product_id,
        sku=req.sku,
        current_price=req.current_price,
        candidate_price=req.candidate_price,
        cost_price=req.cost_price,
        simulated_demand_30d=sim_demand_30d,
        simulated_margin_pct=sim_margin_pct,
        simulated_revenue=sim_revenue,
        simulated_profit=sim_profit,
        profit_delta=profit_delta,
        is_profit_gain=profit_delta > 0,
        seasonal_trend_index=seasonal_info["seasonal_trend_index"],
        inference_ms=elapsed_ms,
    )
