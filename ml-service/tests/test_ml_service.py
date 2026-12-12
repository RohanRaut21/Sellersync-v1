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
