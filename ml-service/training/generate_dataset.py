import math
import sqlite3
from pathlib import Path
from typing import Tuple
import numpy as np
import pandas as pd

from app.config import SEASONAL_DB_PATH
from app.services.feature_engineer import CATEGORIES, CATEGORY_TO_CODE, FEATURE_NAMES

# Category baseline monthly demand scale & average ticket prices (INR)
CATEGORY_PRIORS = {
    "Electronics": (110.0, 2800.0, 1.85),
    "Smartphones & Accessories": (135.0, 1800.0, 1.95),
    "Computers & Accessories": (85.0, 4200.0, 1.75),
    "Home Appliances": (65.0, 5500.0, 1.70),
    "Home & Kitchen": (125.0, 1400.0, 1.80),
    "Beauty & Personal Care": (195.0, 650.0, 1.65),
    "Apparel & Fashion": (160.0, 1100.0, 1.90),
    "Fitness & Sports": (140.0, 1300.0, 1.80),
    "Health & Supplements": (175.0, 950.0, 1.60),
    "Grocery & Gourmet": (240.0, 450.0, 1.55),
    "Baby Care": (210.0, 700.0, 1.50),
    "Toys & Games": (130.0, 900.0, 1.85),
    "Books & Stationery": (180.0, 420.0, 1.65),
    "Luggage & Travel": (75.0, 2900.0, 1.80),
    "Watches & Eyewear": (95.0, 2200.0, 1.75),
    "Automotive & Tools": (105.0, 1500.0, 1.70),
    "Pet Supplies": (165.0, 800.0, 1.60),
    "General": (120.0, 1200.0, 1.80),
}


def load_seasonal_samples(db_path: Path = SEASONAL_DB_PATH) -> pd.DataFrame:
    conn = sqlite3.connect(str(db_path))
    try:
        df = pd.read_sql_query(
            "SELECT category, jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec FROM seasonal_trends",
            conn,
        )
    finally:
        conn.close()
    return df


def generate_training_data(n_samples: int = 90000, seed: int = 42) -> Tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)
    seasonal_df = load_seasonal_samples()
    month_cols = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]

    # Group seasonal indices by category for realistic sampling
    seasonal_by_cat = {}
    for cat in CATEGORIES:
        sub = seasonal_df[seasonal_df["category"].str.lower() == cat.lower()]
        if sub.empty:
            seasonal_by_cat[cat] = np.array([1.0], dtype=np.float32)
        else:
            seasonal_by_cat[cat] = sub[month_cols].to_numpy(dtype=np.float32).ravel()

    X = np.empty((n_samples, len(FEATURE_NAMES)), dtype=np.float32)
    y = np.empty(n_samples, dtype=np.float32)

    cat_indices = rng.integers(0, len(CATEGORIES), size=n_samples)

    for i in range(n_samples):
        cat_idx = int(cat_indices[i])
        cat_name = CATEGORIES[cat_idx]
        cat_code = float(CATEGORY_TO_CODE[cat_name.lower()])
        base_vol, median_price, base_elasticity = CATEGORY_PRIORS[cat_name]

        # Sample market anchor price across both category medians and high-ticket ₹20k–₹350k SKUs
        if rng.random() < 0.60:
            comp_avg_price = float(np.clip(median_price * rng.lognormal(mean=0.0, sigma=0.75), 120.0, 350000.0))
        else:
            # Log-uniform coverage across ₹500 to ₹350,000 so high-price items have dense splits
            comp_avg_price = float(np.exp(rng.uniform(math.log(500.0), math.log(350000.0))))
        comp_spread = float(rng.uniform(0.84, 0.98))
        comp_min_price = round(comp_avg_price * comp_spread, 2)

        # Own price varies widely around competitor min/avg so XGBoost learns full Buy-Box drop-off
        price_mult = float(rng.uniform(0.60, 2.20))
        own_price = round(max(80.0, comp_min_price * price_mult), 2)

        price_ratio_vs_min = own_price / max(comp_min_price, 1e-6)
        price_ratio_vs_avg = own_price / max(comp_avg_price, 1e-6)

        # Stock status (0: Out of Stock, 1: Low Stock, 2: In Stock)
        own_stock_status = float(rng.choice([0, 1, 2], p=[0.08, 0.24, 0.68]))
        comp_in_stock_ratio = float(rng.choice([0.0, 0.33, 0.5, 0.67, 1.0], p=[0.05, 0.08, 0.12, 0.15, 0.60]))
        min_comp_in_stock = 1.0 if (comp_in_stock_ratio == 1.0 or (comp_in_stock_ratio > 0 and rng.random() < 0.72)) else 0.0

        # Ratings & reviews
        own_rating = round(float(np.clip(rng.normal(4.35, 0.32), 2.8, 5.0)), 2)
        comp_avg_rating = round(float(np.clip(rng.normal(4.2, 0.28), 3.0, 4.9)), 2)
        rating_vs_comp_avg = own_rating - comp_avg_rating
        review_count = int(np.clip(rng.lognormal(mean=5.0, sigma=1.6), 0, 120000))
        log_review_count = math.log1p(review_count)

        # Sample real seasonal trend index from SQLite seasonal DB
        seasonal_pool = seasonal_by_cat[cat_name]
        seasonal_index = float(seasonal_pool[rng.integers(0, len(seasonal_pool))])

        # Smooth asymmetric Buy-Box elasticity: steep Buy-Box conversion loss above in-stock competitor price
        price_ticket_factor = (median_price / max(own_price, 80.0)) ** 0.38
        below_comp_elasticity = max(1.15, base_elasticity - 0.25 * max(0.0, rating_vs_comp_avg))
        above_comp_elasticity = max(
            4.50,
            base_elasticity + 4.80 * comp_in_stock_ratio + 1.80 * min_comp_in_stock - 0.40 * max(0.0, rating_vs_comp_avg),
        )
        blend_w = 1.0 / (1.0 + math.exp(-14.0 * (price_ratio_vs_min - 1.0)))
        effective_elasticity = (1.0 - blend_w) * below_comp_elasticity + blend_w * above_comp_elasticity
        price_comp_factor = (comp_min_price / own_price) ** effective_elasticity

        rating_factor = math.exp(0.24 * (own_rating - 4.2) + 0.22 * rating_vs_comp_avg)
        review_factor = 0.80 + 0.065 * log_review_count
        comp_stock_boost = 1.0 + 0.32 * (1.0 - comp_in_stock_ratio) + 0.16 * (1.0 - min_comp_in_stock)
        own_stock_factor = 0.90 if own_stock_status == 0 else (0.96 if own_stock_status == 1 else 1.0)

        raw_demand = (
            base_vol
            * price_ticket_factor
            * price_comp_factor
            * rating_factor
            * review_factor
            * comp_stock_boost
            * own_stock_factor
            * seasonal_index
        )

        # Low observation noise so trees fit a smooth, stable demand surface
        noisy_demand = raw_demand * float(rng.lognormal(mean=0.0, sigma=0.025))
        demand_30d = float(np.clip(noisy_demand, 1.0, 5000.0))

        X[i] = [
            own_price,
            math.log1p(own_price),
            price_ratio_vs_min,
            price_ratio_vs_avg,
            own_stock_status,
            comp_min_price,
            comp_avg_price,
            math.log1p(comp_min_price),
            math.log1p(comp_avg_price),
            comp_in_stock_ratio,
            min_comp_in_stock,
            cat_code,
            own_rating,
            log_review_count,
            rating_vs_comp_avg,
            seasonal_index,
        ]
        y[i] = math.log1p(demand_30d)

    return X, y
