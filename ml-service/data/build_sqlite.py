import json
import sqlite3
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent
JSON_PATH = DATA_DIR / "seasonal_trends.json"
DB_PATH = DATA_DIR / "seasonal_trends.db"


def build_sqlite_db() -> None:
    records = json.loads(JSON_PATH.read_text(encoding="utf-8"))

    if DB_PATH.exists():
        DB_PATH.unlink()

    conn = sqlite3.connect(DB_PATH)
    try:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE seasonal_trends (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category TEXT NOT NULL,
                marketplace TEXT NOT NULL,
                brand_name TEXT NOT NULL,
                brand_popularity_tier TEXT NOT NULL,
                brand_popularity_score REAL NOT NULL,
                seasonal_trend_index REAL NOT NULL,
                jan REAL NOT NULL,
                feb REAL NOT NULL,
                mar REAL NOT NULL,
                apr REAL NOT NULL,
                may REAL NOT NULL,
                jun REAL NOT NULL,
                jul REAL NOT NULL,
                aug REAL NOT NULL,
                sep REAL NOT NULL,
                oct REAL NOT NULL,
                nov REAL NOT NULL,
                dec REAL NOT NULL,
                UNIQUE(category, marketplace, brand_name)
            )
            """
        )
        cur.execute(
            "CREATE INDEX idx_seasonal_lookup ON seasonal_trends(category, marketplace, brand_name)"
        )
        cur.execute(
            "CREATE INDEX idx_brand_lookup ON seasonal_trends(brand_name)"
        )

        rows = []
        for r in records:
            m = r["monthlyIndices"]
            rows.append(
                (
                    r["category"],
                    r["marketplace"],
                    r["brandName"],
                    r["brandPopularityTier"],
                    r["brandPopularityScore"],
                    r["seasonalTrendIndex"],
                    m["jan"],
                    m["feb"],
                    m["mar"],
                    m["apr"],
                    m["may"],
                    m["jun"],
                    m["jul"],
                    m["aug"],
                    m["sep"],
                    m["oct"],
                    m["nov"],
                    m["dec"],
                )
            )

        cur.executemany(
            """
            INSERT INTO seasonal_trends (
                category, marketplace, brand_name, brand_popularity_tier,
                brand_popularity_score, seasonal_trend_index,
                jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            rows,
        )
        conn.commit()
        count = cur.execute("SELECT COUNT(*) FROM seasonal_trends").fetchone()[0]
        print(f"[SQLite] Built {DB_PATH} with {count} rows.")
    finally:
        conn.close()


if __name__ == "__main__":
    build_sqlite_db()
