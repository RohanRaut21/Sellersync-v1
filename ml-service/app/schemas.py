from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class CompetitorInput(BaseModel):
    name: str = ""
    marketplace: str = "Amazon"
    price: float = Field(..., gt=0)
    rating: float = Field(default=4.2, ge=0.0, le=5.0)
    reviews: int = Field(default=100, ge=0)
    stock_status: str = "In Stock"


class PredictRequest(BaseModel):
    product_id: str = ""
    sku: str = ""
    name: str = ""
    brand: str = ""
    category: str = "General"
    marketplace: str = "Amazon"
    current_price: float = Field(..., gt=0)
    cost_price: float = Field(..., gt=0)
    stock: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=20, ge=0)
    rating: float = Field(default=4.5, ge=1.0, le=5.0)
    review_count: int = Field(default=0, ge=0)
    sales_last_30d: int = Field(default=0, ge=0)
    month: Optional[int] = Field(default=None, ge=1, le=12)
    competitors: List[CompetitorInput] = Field(default_factory=list)


class ShapDriver(BaseModel):
    feature: str
    impact: float
    type: Literal["positive", "negative"]
    explanation: str


class PredictResponse(BaseModel):
    predicted_demand_7d: int
    predicted_demand_30d: int
    demand_change_percent: str
    recommended_price: float
    confidence_score: int
    projected_margin: str
    stock_runway_days: int
    pricing_rationale: str
    shap_drivers: List[ShapDriver]
    seasonal_trend_index: Optional[float] = None
    matched_brand: Optional[str] = None
    inference_ms: Optional[float] = None


class SimulateRequest(BaseModel):
    product_id: str = ""
    sku: str = ""
    name: str = ""
    brand: str = ""
    category: str = "General"
    marketplace: str = "Amazon"
    current_price: float = Field(..., gt=0)
    candidate_price: float = Field(..., gt=0)
    cost_price: float = Field(..., gt=0)
    stock: int = Field(default=0, ge=0)
    low_stock_threshold: int = Field(default=20, ge=0)
    rating: float = Field(default=4.5, ge=1.0, le=5.0)
    review_count: int = Field(default=0, ge=0)
    sales_last_30d: int = Field(default=0, ge=0)
    month: Optional[int] = Field(default=None, ge=1, le=12)
    competitors: List[CompetitorInput] = Field(default_factory=list)


class SimulateResponse(BaseModel):
    product_id: str
    sku: str
    current_price: float
    candidate_price: float
    cost_price: float
    simulated_demand_30d: int
    simulated_margin_pct: int
    simulated_revenue: int
    simulated_profit: int
    profit_delta: int
    is_profit_gain: bool
    seasonal_trend_index: float
    inference_ms: Optional[float] = None
