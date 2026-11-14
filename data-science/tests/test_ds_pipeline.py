import sys
from pathlib import Path
import pandas as pd
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from ds_pipeline import (
    aggregate_product_performance,
    calculate_moving_averages,
    calculate_stock_recommendations,
    load_dataset,
    weekday_patterns,
)

def test_dataset_load_and_flags():
    df, report = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    assert df.shape[0] == 2208
    assert report["unique_products"] == 12
    assert report["all_rows_marked_synthetic"] is True
    assert report["duplicate_rows"] == 0
    assert report["revenue_calculation_mismatch_rows"] == 0
    assert report["units_sold_greater_than_stock_available_before_sale_rows"] == 40

def test_ranking_and_abc_total_revenue_share():
    df, _ = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    result = aggregate_product_performance(df)
    assert result["product_id"].nunique() == 12
    assert np.isclose(result["revenue_share"].sum(), 1.0)
    assert set(result["abc_class"]).issubset({"A", "B", "C"})
    assert result.sort_values("rank_by_units").iloc[0]["product_name"] == "Sosis Ayam"

def test_moving_average_uses_last_7_and_14_days():
    df, _ = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    result = calculate_moving_averages(df)
    assert len(result) == 12
    assert result["data_points_7d"].eq(7).all()
    assert result["data_points_14d"].eq(14).all()

def test_stock_recommendation_stays_pending_without_inputs():
    df, _ = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    from ds_pipeline import calculate_moving_averages
    result = calculate_stock_recommendations(calculate_moving_averages(df), None)
    assert result["stock_recommendation_status"].eq("PENDING_REQUIRED_INPUTS").all()
    assert result["suggested_restock_qty"].isna().all()

def test_weekday_patterns_sums_all_units():
    df, _ = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    result = weekday_patterns(df)
    assert len(result) == 7
    assert result["total_units_sold"].sum() == df["units_sold"].sum()


def test_stock_recommendation_formula_when_inputs_exist(tmp_path):
    df, _ = load_dataset(ROOT / "data" / "dataset_penjualan_frozen_food_azizah.csv")
    moving = calculate_moving_averages(df)
    inputs = pd.DataFrame([{
        "product_id": "P001",
        "current_stock": 20,
        "lead_time_days": 3,
        "safety_stock": 10,
    }])
    path = tmp_path / "stock_inputs.csv"
    inputs.to_csv(path, index=False)
    result = calculate_stock_recommendations(moving, path)
    row = result.loc[result.product_id == "P001"].iloc[0]
    expected_avg = row["avg_daily_sales_7d"]
    assert np.isclose(row["days_until_stockout"], 20 / expected_avg)
    expected_qty = np.ceil(max(0, expected_avg * 3 + 10 - 20))
    assert row["suggested_restock_qty"] == expected_qty
    assert row["stock_recommendation_status"] == "CALCULATED_FROM_PROVIDED_INPUTS"
