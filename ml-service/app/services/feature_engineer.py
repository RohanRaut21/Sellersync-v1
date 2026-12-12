import math
from typing import Dict, List, Sequence, Tuple
import numpy as np

CATEGORIES = [
    "Electronics",
    "Smartphones & Accessories",
    "Computers & Accessories",
    "Home Appliances",
    "Home & Kitchen",
    "Beauty & Personal Care",
    "Apparel & Fashion",
    "Fitness & Sports",
    "Health & Supplements",
    "Grocery & Gourmet",
    "Baby Care",
    "Toys & Games",
    "Books & Stationery",
    "Luggage & Travel",
    "Watches & Eyewear",
    "Automotive & Tools",
    "Pet Supplies",
    "General",
]

CATEGORY_TO_CODE: Dict[str, int] = {cat.lower(): idx for idx, cat in enumerate(CATEGORIES)}

# Strictly scoped to the 7 Stage-1 feature groups:
# 1. own_price (+ price ratios vs competitors)
# 2. own_stock_status
# 3. competitor_price
# 4. competitor_stock
# 5. product_category
# 6. rating & reviews
# 7. seasonal_trend_index
FEATURE_NAMES: List[str] = [
    "own_price",
    "log_own_price",
    "price_ratio_vs_min",
    "price_ratio_vs_avg",
    "own_stock_status_code",
    "competitor_min_price",
    "competitor_avg_price",
    "log_comp_min_price",
    "log_comp_avg_price",
    "competitor_in_stock_ratio",
    "min_comp_in_stock",
    "category_code",
    "own_rating",
    "log_review_count",
    "rating_vs_comp_avg",
    "seasonal_trend_index",
]

# Monotone constraints enforce economic rationality in Stage 1 XGBoost:
# higher own_price / log_own_price / price_ratio -> lower or equal demand (-1)
# higher rating / reviews / seasonal_trend_index -> higher or equal demand (+1)
MONOTONE_CONSTRAINTS: Tuple[int, ...] = (
    -1,  # own_price
    -1,  # log_own_price
    -1,  # price_ratio_vs_min
    -1,  # price_ratio_vs_avg
    0,   # own_stock_status_code
    0,   # competitor_min_price
    0,   # competitor_avg_price
    0,   # log_comp_min_price
    0,   # log_comp_avg_price
    0,   # competitor_in_stock_ratio
    0,   # min_comp_in_stock
    0,   # category_code
    1,   # own_rating
    1,   # log_review_count
    1,   # rating_vs_comp_avg
    1,   # seasonal_trend_index
)


def encode_own_stock_status(stock: int, low_stock_threshold: int) -> int:
    if stock <= 0:
        return 0  # Out of Stock
    if stock <= max(1, low_stock_threshold):
        return 1  # Low Stock
    return 2  # In Stock


def encode_category(category: str) -> int:
    key = (category or "General").strip().lower()
    if key in CATEGORY_TO_CODE:
        return CATEGORY_TO_CODE[key]
    for cat_key, code in CATEGORY_TO_CODE.items():
        if cat_key in key or key in cat_key:
            return code
    return CATEGORY_TO_CODE["general"]


def is_competitor_in_stock(stock_status: str) -> bool:
    s = (stock_status or "").strip().lower()
    if not s:
        return True
    if "out of stock" in s or "unavailable" in s or "sold out" in s:
        return False
    return True


def extract_market_context(
    current_price: float,
    stock: int,
    low_stock_threshold: int,
    category: str,
    rating: float,
    review_count: int,
    seasonal_trend_index: float,
    competitors: Sequence[dict],
) -> dict:
    if competitors:
        comp_prices = [float(c["price"]) for c in competitors if float(c.get("price", 0)) > 0]
        comp_ratings = [float(c.get("rating", 4.2)) for c in competitors]
        comp_in_stock_flags = [1.0 if is_competitor_in_stock(c.get("stock_status", "In Stock")) else 0.0 for c in competitors]
    else:
        comp_prices = [current_price]
        comp_ratings = [4.2]
        comp_in_stock_flags = [1.0]

    if not comp_prices:
        comp_prices = [current_price]
        comp_ratings = [4.2]
        comp_in_stock_flags = [1.0]

    min_idx = int(np.argmin(comp_prices))
    min_comp_price = float(comp_prices[min_idx])
    avg_comp_price = float(sum(comp_prices) / len(comp_prices))
    max_comp_price = float(max(comp_prices))
    avg_comp_rating = float(sum(comp_ratings) / len(comp_ratings))
    comp_in_stock_ratio = float(sum(comp_in_stock_flags) / len(comp_in_stock_flags))
    min_comp_in_stock = float(comp_in_stock_flags[min_idx])

    return {
        "own_stock_status_code": float(encode_own_stock_status(stock, low_stock_threshold)),
        "competitor_min_price": min_comp_price,
        "competitor_avg_price": avg_comp_price,
        "competitor_max_price": max_comp_price,
        "log_comp_min_price": float(math.log1p(min_comp_price)),
        "log_comp_avg_price": float(math.log1p(avg_comp_price)),
        "competitor_in_stock_ratio": comp_in_stock_ratio,
        "min_comp_in_stock": min_comp_in_stock,
        "category_code": float(encode_category(category)),
        "own_rating": float(rating),
        "log_review_count": float(math.log1p(max(0, int(review_count)))),
        "avg_comp_rating": avg_comp_rating,
        "rating_vs_comp_avg": float(rating - avg_comp_rating),
        "seasonal_trend_index": float(seasonal_trend_index),
    }


def build_feature_vector(candidate_price: float, ctx: dict) -> np.ndarray:
    min_comp = max(ctx["competitor_min_price"], 1e-6)
    avg_comp = max(ctx["competitor_avg_price"], 1e-6)
    p = float(candidate_price)
    return np.array(
        [
            p,
            math.log1p(max(0.0, p)),
            p / min_comp,
            p / avg_comp,
            ctx["own_stock_status_code"],
            ctx["competitor_min_price"],
            ctx["competitor_avg_price"],
            ctx["log_comp_min_price"],
            ctx["log_comp_avg_price"],
            ctx["competitor_in_stock_ratio"],
            ctx["min_comp_in_stock"],
            ctx["category_code"],
            ctx["own_rating"],
            ctx["log_review_count"],
            ctx["rating_vs_comp_avg"],
            ctx["seasonal_trend_index"],
        ],
        dtype=np.float32,
    )


def build_candidate_grid_matrix(candidate_prices: np.ndarray, ctx: dict) -> np.ndarray:
    """Vectorized (N, num_features) matrix for fast real-time Stage-2 batch prediction."""
    n = len(candidate_prices)
    min_comp = max(ctx["competitor_min_price"], 1e-6)
    avg_comp = max(ctx["competitor_avg_price"], 1e-6)

    X = np.empty((n, len(FEATURE_NAMES)), dtype=np.float32)
    X[:, 0] = candidate_prices
    X[:, 1] = np.log1p(np.maximum(0.0, candidate_prices))
    X[:, 2] = candidate_prices / min_comp
    X[:, 3] = candidate_prices / avg_comp
    X[:, 4] = ctx["own_stock_status_code"]
    X[:, 5] = ctx["competitor_min_price"]
    X[:, 6] = ctx["competitor_avg_price"]
    X[:, 7] = ctx["log_comp_min_price"]
    X[:, 8] = ctx["log_comp_avg_price"]
    X[:, 9] = ctx["competitor_in_stock_ratio"]
    X[:, 10] = ctx["min_comp_in_stock"]
    X[:, 11] = ctx["category_code"]
    X[:, 12] = ctx["own_rating"]
    X[:, 13] = ctx["log_review_count"]
    X[:, 14] = ctx["rating_vs_comp_avg"]
    X[:, 15] = ctx["seasonal_trend_index"]
    return X
