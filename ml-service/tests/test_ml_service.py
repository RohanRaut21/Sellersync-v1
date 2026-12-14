from fastapi.testclient import TestClient

from app.main import app


def test_health_endpoint():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert data["model_loaded"] is True
        assert data["seasonal_entries"] == 700


def test_predict_in_stock_with_brand_inference():
    with TestClient(app) as client:
        payload = {
            "product_id": "prod-101",
            "sku": "TECH-101",
            "name": "Sony WH-1000XM5 Wireless Noise Canceling Headphones",
            "category": "Electronics",
            "current_price": 29990.0,
            "cost_price": 21000.0,
            "stock": 40,
            "low_stock_threshold": 15,
            "rating": 4.6,
            "review_count": 1420,
            "sales_last_30d": 65,
            "month": 12,
            "competitors": [
                {"name": "ApexTech", "marketplace": "Amazon", "price": 28490.0, "rating": 4.4, "stock_status": "In Stock"},
                {"name": "GadgetHub", "marketplace": "Amazon", "price": 30499.0, "rating": 4.2, "stock_status": "Low Stock"},
            ],
        }
        res = client.post("/predict", json=payload)
        assert res.status_code == 200
        data = res.json()

        assert data["matched_brand"] == "Sony"
        assert data["seasonal_trend_index"] > 1.2
        assert data["recommended_price"] > payload["cost_price"]
        assert data["predicted_demand_30d"] > 0
        assert data["predicted_demand_7d"] > 0
        assert 72 <= data["confidence_score"] <= 98
        assert 5 <= data["demand_score"] <= 99
        assert data["demand_tier"] in ("Surging Demand", "High Demand", "Moderate Demand", "Low Demand")
        s1 = data["stage1_features"]
        assert s1["own_price"] == 29990.0
        assert s1["own_stock_status"] == "In Stock"
        assert s1["competitor_price"] == 28490.0
        assert s1["competitor_count"] == 2
        assert s1["product_category"] == "Electronics"
        assert s1["matched_brand"] == "Sony"
        assert s1["seasonal_trend_index"] > 1.2
        assert len(data["shap_drivers"]) >= 2
        for driver in data["shap_drivers"]:
            assert {"feature", "impact", "type", "explanation"} <= set(driver.keys())
            assert driver["type"] in ("positive", "negative")
        assert data["inference_ms"] < 250.0


def test_predict_out_of_stock_and_no_competitors():
    with TestClient(app) as client:
        payload = {
            "product_id": "prod-oos",
            "sku": "BEAU-415",
            "name": "Generic Hydrating Serum 30ml",
            "brand": "",
            "category": "Beauty & Personal Care",
            "current_price": 1499.0,
            "cost_price": 450.0,
            "stock": 0,
            "low_stock_threshold": 15,
            "rating": 4.5,
            "review_count": 320,
            "sales_last_30d": 120,
            "competitors": [],
        }
        res = client.post("/predict", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["matched_brand"] == "Generic / Unbranded"
        assert data["predicted_demand_7d"] == 0
        assert data["demand_change_percent"] == "Out of Stock"
        assert data["stock_runway_days"] == 0
        assert data["recommended_price"] > payload["cost_price"]


def test_simulate_monotonic_and_zero_delta_at_current_price():
    with TestClient(app) as client:
        base = {
            "product_id": "prod-sim",
            "sku": "FIT-204",
            "name": "Nike Training Resistance Bands",
            "brand": "Nike",
            "category": "Fitness & Sports",
            "current_price": 1600.0,
            "cost_price": 600.0,
            "stock": 80,
            "low_stock_threshold": 20,
            "rating": 4.7,
            "review_count": 890,
            "sales_last_30d": 200,
            "competitors": [
                {"name": "FitLife", "marketplace": "Amazon", "price": 1750.0, "rating": 4.4, "stock_status": "In Stock"}
            ],
        }

        res_same = client.post("/simulate", json={**base, "candidate_price": 1600.0})
        assert res_same.status_code == 200
        assert res_same.json()["profit_delta"] == 0

        res_low = client.post("/simulate", json={**base, "candidate_price": 1300.0})
        res_high = client.post("/simulate", json={**base, "candidate_price": 2100.0})
        assert res_low.status_code == 200
        assert res_high.status_code == 200
        assert res_low.json()["simulated_demand_30d"] >= res_high.json()["simulated_demand_30d"]


def test_predict_strictly_below_competitor_when_profitable():
    scenarios = [
        ("High-price narrow margin", "Home Appliances", 226000.0, 215000.0, 226000.0, 5, "In Stock"),
        ("High-price comp OOS", "Electronics", 226000.0, 205000.0, 226000.0, 5, "Out of Stock"),
        ("Watch narrow margin OOS", "Watches & Eyewear", 45000.0, 38000.0, 40000.0, 8, "Out of Stock"),
        ("Laptop low stock", "Computers & Accessories", 125000.0, 110000.0, 120000.0, 10, "In Stock"),
        ("Budget SKU", "Beauty & Personal Care", 1499.0, 450.0, 1499.0, 50, "In Stock"),
    ]
    with TestClient(app) as client:
        for name, cat, curr, cost, comp, stock, cstock in scenarios:
            payload = {
                "product_id": f"cap-{cat[:4]}",
                "sku": "CAP-001",
                "name": name,
                "category": cat,
                "current_price": curr,
                "cost_price": cost,
                "stock": stock,
                "low_stock_threshold": 15,
                "rating": 4.9,
                "review_count": 2000,
                "sales_last_30d": 50,
                "month": 12,
                "competitors": [
                    {"name": "Amazon Rival", "marketplace": "Amazon", "price": comp, "rating": 3.8, "stock_status": cstock}
                ],
            }
            res = client.post("/predict", json=payload)
            assert res.status_code == 200
            rec = res.json()["recommended_price"]
            assert rec < comp, f"{name}: {rec} was not strictly below competitor {comp}"
            assert rec >= round(comp * 0.90, 2), f"{name}: {rec} dropped >10% below {comp}"

        # Unprofitable cost >= comp edge case keeps profitable price above cost
        unprofitable = {
            "product_id": "cap-edge",
            "sku": "CAP-EDGE",
            "name": "Tight Cost Item",
            "category": "Electronics",
            "current_price": 1000.0,
            "cost_price": 1050.0,
            "stock": 20,
            "low_stock_threshold": 10,
            "rating": 4.5,
            "review_count": 100,
            "sales_last_30d": 20,
            "month": 12,
            "competitors": [{"name": "Rival", "marketplace": "Amazon", "price": 1000.0, "rating": 4.2, "stock_status": "In Stock"}],
        }
        res_edge = client.post("/predict", json=unprofitable)
        assert res_edge.status_code == 200
        assert res_edge.json()["recommended_price"] > unprofitable["cost_price"]
