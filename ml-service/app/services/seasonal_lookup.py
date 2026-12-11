from datetime import datetime
from pathlib import Path
import re
import sqlite3
from typing import Dict, List, Optional, Tuple

MONTH_KEYS = ("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")


class SeasonalTrendStore:
    """In-memory cache over seasonal_trends.db for O(1) real-time lookups."""

    def __init__(self, db_path: Path):
        self.db_path = Path(db_path)
        self._records: Dict[Tuple[str, str, str], dict] = {}
        self._brands_by_category: Dict[str, List[Tuple[str, str]]] = {}
        self._all_brands: List[Tuple[str, str]] = []
        self._categories: List[str] = []
        self.load()

    def load(self) -> None:
        if not self.db_path.exists():
            raise FileNotFoundError(f"Seasonal trends SQLite DB not found: {self.db_path}")

        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        try:
            rows = conn.execute("SELECT * FROM seasonal_trends").fetchall()
        finally:
            conn.close()

        records: Dict[Tuple[str, str, str], dict] = {}
        brands_by_cat: Dict[str, List[Tuple[str, str]]] = {}
        all_brands_set = set()
        categories_set = set()

        for row in rows:
            cat = row["category"].strip()
            mkt = row["marketplace"].strip()
            brand = row["brand_name"].strip()
            key = (cat.lower(), mkt.lower(), brand.lower())
            monthly = {m: float(row[m]) for m in MONTH_KEYS}
            records[key] = {
                "category": cat,
                "marketplace": mkt,
                "brand_name": brand,
                "tier": row["brand_popularity_tier"],
                "popularity_score": float(row["brand_popularity_score"]),
                "default_index": float(row["seasonal_trend_index"]),
                "monthly": monthly,
            }
            categories_set.add(cat)
            if brand.lower() != "generic / unbranded":
                brands_by_cat.setdefault(cat.lower(), []).append((brand.lower(), brand))
                all_brands_set.add((brand.lower(), brand))

        # Sort longest brand names first so multi-word brands match before substrings
        for cat_key, items in brands_by_cat.items():
            items.sort(key=lambda x: len(x[0]), reverse=True)

        self._records = records
        self._brands_by_category = brands_by_cat
        self._all_brands = sorted(all_brands_set, key=lambda x: len(x[0]), reverse=True)
        self._categories = sorted(categories_set)

    @property
    def count(self) -> int:
        return len(self._records)

    @property
    def categories(self) -> List[str]:
        return list(self._categories)

    def _infer_brand_from_name(self, product_name: str, category_lower: str) -> str:
        if not product_name:
            return ""
        text = product_name.lower()
        candidates = self._brands_by_category.get(category_lower, []) + self._all_brands
        seen = set()
        best_match = None
        for brand_lower, brand_orig in candidates:
            if brand_lower in seen:
                continue
            seen.add(brand_lower)
            pattern = r"(?<![a-z0-9])" + re.escape(brand_lower) + r"(?![a-z0-9])"
            m = re.search(pattern, text)
            if m:
                # Prefer earliest position in title (brand prefix), then longer name
                rank = (m.start(), -len(brand_lower))
                if best_match is None or rank < best_match[0]:
                    best_match = (rank, brand_orig)
        return best_match[1] if best_match else ""

    def lookup(
        self,
        category: str = "General",
        brand: str = "",
        product_name: str = "",
        marketplace: str = "Amazon",
        month: Optional[int] = None,
    ) -> dict:
        cat_lower = (category or "General").strip().lower()
        mkt_lower = (marketplace or "Amazon").strip().lower()
        # Seasonal DB is Amazon-centric; fall back to Amazon if marketplace is Flipkart/Meesho
        if mkt_lower not in {"amazon"}:
            mkt_lower = "amazon"

        resolved_brand = (brand or "").strip()
        if not resolved_brand and product_name:
            resolved_brand = self._infer_brand_from_name(product_name, cat_lower)

        month_idx = (month - 1) if (month is not None and 1 <= month <= 12) else (datetime.now().month - 1)
        month_key = MONTH_KEYS[month_idx]

        entry = None
        if resolved_brand:
            entry = self._records.get((cat_lower, mkt_lower, resolved_brand.lower()))
            if entry is None:
                # Try matching the brand in any category if seller's category string differs
                for (c_k, m_k, b_k), rec in self._records.items():
                    if m_k == mkt_lower and b_k == resolved_brand.lower():
                        entry = rec
                        break

        if entry is None:
            entry = self._records.get((cat_lower, mkt_lower, "generic / unbranded"))
        if entry is None:
            entry = self._records.get(("general", "amazon", "generic / unbranded"))

        if entry is None:
            return {
                "seasonal_trend_index": 1.0,
                "matched_brand": resolved_brand or "Generic / Unbranded",
                "tier": "Generic",
                "popularity_score": 0.88,
            }

        return {
            "seasonal_trend_index": round(entry["monthly"].get(month_key, entry["default_index"]), 3),
            "matched_brand": entry["brand_name"],
            "tier": entry["tier"],
            "popularity_score": entry["popularity_score"],
        }
