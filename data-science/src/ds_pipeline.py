#!/usr/bin/env python3
"""Reproducible Data Science pipeline for Frozen Food Azizah (synthetic development data).

Usage:
  python src/ds_pipeline.py --input data/dataset_penjualan_frozen_food_azizah.csv --output outputs
  python src/ds_pipeline.py --input data/dataset_penjualan_frozen_food_azizah.csv --output outputs --stock-inputs data/stock_inputs.csv

The pipeline deliberately does not infer current stock, lead time, or safety stock from
stock_available_before_sale. Those inputs must come from the agreed products/stock views.
"""
from __future__ import annotations

import argparse
import json
import math
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

REQUIRED_COLUMNS = {
    "sale_date", "product_id", "product_name", "category", "unit_price_idr",
    "day_of_week", "is_weekend", "is_payday_period", "promo_flag",
    "stock_available_before_sale", "units_sold", "revenue_idr", "data_status",
}
DAY_NAMES = {
    0: "Senin", 1: "Selasa", 2: "Rabu", 3: "Kamis",
    4: "Jumat", 5: "Sabtu", 6: "Minggu",
}
SYNTHETIC_MARKER = "SINTETIS_BUKAN_DATA_TRANSAKSI_ASLI"


def _clean_text(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value)).strip()


def load_dataset(path: str | Path) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Load source CSV, normalize text, and return a non-destructive QA report."""
    raw = pd.read_csv(path)
    missing_columns = sorted(REQUIRED_COLUMNS - set(raw.columns))
    if missing_columns:
        raise ValueError(f"Kolom wajib tidak ditemukan: {missing_columns}")

    df = raw.copy()
    df["sale_date"] = pd.to_datetime(df["sale_date"], errors="coerce")
    for col in ["product_id", "product_name", "category", "day_of_week", "data_status"]:
        df[col] = df[col].map(_clean_text)
    numeric_cols = [
        "unit_price_idr", "is_weekend", "is_payday_period", "promo_flag",
        "stock_available_before_sale", "units_sold", "revenue_idr",
    ]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    invalid_date_rows = int(df["sale_date"].isna().sum())
    null_cells = int(df.isna().sum().sum())
    duplicate_rows = int(df.duplicated().sum())
    duplicate_product_days = int(df.duplicated(["sale_date", "product_id"]).sum())
    negative_sales = int((df["units_sold"] < 0).sum())
    negative_stock = int((df["stock_available_before_sale"] < 0).sum())
    negative_price = int((df["unit_price_idr"] < 0).sum())
    revenue_mismatch = int(
        (df["revenue_idr"] != df["unit_price_idr"] * df["units_sold"]).fillna(True).sum()
    )
    expected_day = df["sale_date"].dt.dayofweek.map(DAY_NAMES)
    day_name_mismatch = int((expected_day != df["day_of_week"]).fillna(True).sum())
    expected_weekend = (df["sale_date"].dt.dayofweek >= 5).astype("Int64")
    weekend_mismatch = int((expected_weekend != df["is_weekend"]).fillna(True).sum())
    stock_exceed_rows = int(
        (df["units_sold"] > df["stock_available_before_sale"]).fillna(False).sum()
    )

    dates = pd.date_range(df["sale_date"].min(), df["sale_date"].max(), freq="D") if invalid_date_rows == 0 and len(df) else pd.DatetimeIndex([])
    products = sorted(df["product_id"].dropna().unique().tolist())
    expected_pairs = len(dates) * len(products)
    observed_pairs = int(df[["sale_date", "product_id"]].dropna().drop_duplicates().shape[0])
    missing_product_days = max(expected_pairs - observed_pairs, 0)
    product_identity_variants = (
        df.groupby("product_id")[["product_name", "category"]].nunique().max(axis=1)
        if len(df) else pd.Series(dtype=int)
    )
    identity_inconsistency_products = int((product_identity_variants > 1).sum())
    price_variant_counts = df.groupby("product_id")["unit_price_idr"].nunique()
    products_with_price_changes = int((price_variant_counts > 1).sum())
    status_values = sorted(df["data_status"].dropna().unique().tolist())
    is_synthetic = bool(status_values) and all(SYNTHETIC_MARKER in s.upper() for s in status_values)

    report = {
        "source_file": Path(path).name,
        "rows": int(len(df)),
        "columns": int(len(raw.columns)),
        "date_start": None if df["sale_date"].isna().all() else df["sale_date"].min().date().isoformat(),
        "date_end": None if df["sale_date"].isna().all() else df["sale_date"].max().date().isoformat(),
        "unique_dates": int(df["sale_date"].nunique()),
        "unique_products": int(df["product_id"].nunique()),
        "unique_categories": int(df["category"].nunique()),
        "null_cells_after_type_conversion": null_cells,
        "invalid_date_rows": invalid_date_rows,
        "duplicate_rows": duplicate_rows,
        "duplicate_product_day_pairs": duplicate_product_days,
        "missing_product_day_pairs_in_full_grid": int(missing_product_days),
        "negative_sales_rows": negative_sales,
        "negative_opening_stock_rows": negative_stock,
        "negative_price_rows": negative_price,
        "revenue_calculation_mismatch_rows": revenue_mismatch,
        "day_name_mismatch_rows": day_name_mismatch,
        "weekend_flag_mismatch_rows": weekend_mismatch,
        "units_sold_greater_than_stock_available_before_sale_rows": stock_exceed_rows,
        "products_with_inconsistent_name_or_category": identity_inconsistency_products,
        "products_with_price_changes": products_with_price_changes,
        "data_status_values": status_values,
        "all_rows_marked_synthetic": is_synthetic,
        "zero_sales_rows": int((df["units_sold"] == 0).sum()),
        "validation_notes": [
            "Rows are not dropped or silently corrected by this pipeline.",
            "stock_available_before_sale is not treated as current stock.",
            "Synthetic records are for development/testing, not actual store performance.",
        ],
    }
    return df.sort_values(["sale_date", "product_id"]).reset_index(drop=True), report


def aggregate_product_performance(df: pd.DataFrame) -> pd.DataFrame:
    """DS-01 and DS-02: rank products and compute revenue-based ABC classes."""
    out = (
        df.groupby(["product_id", "product_name", "category"], as_index=False)
        .agg(
            units_sold=("units_sold", "sum"),
            revenue_idr=("revenue_idr", "sum"),
            days_observed=("sale_date", "nunique"),
            average_units_per_observed_day=("units_sold", "mean"),
        )
    )
    out["rank_by_units"] = out["units_sold"].rank(method="min", ascending=False).astype(int)
    out["rank_by_revenue"] = out["revenue_idr"].rank(method="min", ascending=False).astype(int)
    total_revenue = float(out["revenue_idr"].sum())
    out["revenue_share"] = np.where(total_revenue > 0, out["revenue_idr"] / total_revenue, 0.0)
    out = out.sort_values(["revenue_idr", "units_sold"], ascending=False).reset_index(drop=True)
    out["cumulative_revenue_share"] = out["revenue_share"].cumsum()
    cumulative_before = out["cumulative_revenue_share"] - out["revenue_share"]
    # Boundary convention: the item that crosses 80%/95% remains in the earlier class.
    out["abc_class"] = np.select(
        [cumulative_before < 0.80, cumulative_before < 0.95],
        ["A", "B"],
        default="C",
    )
    return out


def calculate_moving_averages(df: pd.DataFrame) -> pd.DataFrame:
    """DS-03: calculate 7- and 14-calendar-day means using complete daily product grid."""
    records = []
    end_date = df["sale_date"].max().normalize()
    for pid, group in df.groupby("product_id"):
        g = group.set_index("sale_date").sort_index()
        product_name = g["product_name"].iloc[-1]
        category = g["category"].iloc[-1]
        full = g["units_sold"].asfreq("D", fill_value=0)
        last7 = full.loc[end_date - pd.Timedelta(days=6):end_date]
        last14 = full.loc[end_date - pd.Timedelta(days=13):end_date]
        records.append({
            "product_id": pid,
            "product_name": product_name,
            "category": category,
            "window_end": end_date.date().isoformat(),
            "avg_daily_sales_7d": float(last7.mean()) if len(last7) else np.nan,
            "avg_daily_sales_14d": float(last14.mean()) if len(last14) else np.nan,
            "data_points_7d": int(last7.notna().sum()),
            "data_points_14d": int(last14.notna().sum()),
        })
    return pd.DataFrame(records)


def weekday_patterns(df: pd.DataFrame) -> pd.DataFrame:
    """DS-07: weekday patterns are available; hourly pattern is not available in source."""
    work = df.copy()
    work["weekday_index"] = work["sale_date"].dt.dayofweek
    out = (
        work.groupby(["weekday_index", "day_of_week"], as_index=False)
        .agg(
            total_units_sold=("units_sold", "sum"),
            total_revenue_idr=("revenue_idr", "sum"),
            average_units_per_product_day=("units_sold", "mean"),
            observations=("units_sold", "size"),
        )
        .sort_values("weekday_index")
    )
    out["share_of_units"] = out["total_units_sold"] / max(out["total_units_sold"].sum(), 1)
    out["hourly_analysis_status"] = "NOT_AVAILABLE_NO_TRANSACTION_TIME_COLUMN"
    return out


def detect_anomalies(df: pd.DataFrame) -> pd.DataFrame:
    """DS-09: IQR outliers in daily sales plus stock-vs-sales data-quality flags."""
    rows = []
    for pid, group in df.groupby("product_id"):
        q1 = float(group["units_sold"].quantile(0.25))
        q3 = float(group["units_sold"].quantile(0.75))
        iqr = q3 - q1
        lower = max(0.0, q1 - 1.5 * iqr)
        upper = q3 + 1.5 * iqr
        for rec in group.itertuples(index=False):
            sales_outlier = bool(rec.units_sold < lower or rec.units_sold > upper)
            stock_conflict = bool(rec.units_sold > rec.stock_available_before_sale)
            if sales_outlier or stock_conflict:
                reason = []
                if sales_outlier:
                    reason.append("DAILY_SALES_IQR_OUTLIER")
                if stock_conflict:
                    reason.append("UNITS_SOLD_EXCEEDS_OPENING_STOCK")
                rows.append({
                    "sale_date": rec.sale_date.date().isoformat(),
                    "product_id": pid,
                    "product_name": rec.product_name,
                    "units_sold": int(rec.units_sold),
                    "stock_available_before_sale": int(rec.stock_available_before_sale),
                    "iqr_lower_bound": lower,
                    "iqr_upper_bound": upper,
                    "is_sales_iqr_outlier": sales_outlier,
                    "is_stock_sales_conflict": stock_conflict,
                    "flag_reason": "|".join(reason),
                    "data_status": rec.data_status,
                })
    return pd.DataFrame(rows)


def _forecast_ma7(train: pd.Series, horizon: int) -> np.ndarray:
    return np.repeat(float(train.tail(7).mean()), horizon)


def _forecast_seasonal_naive(train: pd.Series, horizon: int) -> np.ndarray:
    last_week = train.tail(7).to_numpy(dtype=float)
    if len(last_week) == 0:
        return np.zeros(horizon)
    return np.resize(last_week, horizon)


def _forecast_ets(train: pd.Series, horizon: int) -> np.ndarray:
    from statsmodels.tsa.holtwinters import ExponentialSmoothing
    model = ExponentialSmoothing(
        train.astype(float),
        trend=None,
        seasonal="add",
        seasonal_periods=7,
        initialization_method="estimated",
    )
    fit = model.fit(optimized=True, use_brute=False)
    return np.maximum(np.asarray(fit.forecast(horizon), dtype=float), 0.0)


def _metric_row(model_name: str, actual: np.ndarray, predicted: np.ndarray) -> dict[str, Any]:
    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)
    errors = np.abs(actual - predicted)
    denom = np.sum(actual)
    nonzero = actual != 0
    return {
        "model": model_name,
        "observations": int(len(actual)),
        "MAE": float(np.mean(errors)) if len(errors) else None,
        "RMSE": float(np.sqrt(np.mean((actual - predicted) ** 2))) if len(actual) else None,
        "WAPE_percent": float(errors.sum() / denom * 100) if denom > 0 else None,
        "MAPE_nonzero_percent": float(np.mean(errors[nonzero] / actual[nonzero]) * 100) if nonzero.any() else None,
        "mape_observations_nonzero": int(nonzero.sum()),
        "zero_actual_observations_excluded_from_mape": int((~nonzero).sum()),
    }


def evaluate_forecasts(df: pd.DataFrame, folds: int = 4, horizon: int = 7) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Rolling-origin 7-day backtest over most recent folds; no random shuffle."""
    all_predictions = []
    per_product_metrics = []
    for pid, group in df.groupby("product_id"):
        g = group.set_index("sale_date")["units_sold"].sort_index().asfreq("D", fill_value=0)
        product_name = group["product_name"].iloc[-1]
        if len(g) < 28 + folds * horizon:
            continue
        start_test = len(g) - folds * horizon
        model_preds = {"weekly_seasonal_naive": [], "moving_average_7d": [], "ets_additive_weekly": []}
        actual_all = []
        for fold in range(folds):
            train_end = start_test + fold * horizon
            train = g.iloc[:train_end]
            actual = g.iloc[train_end:train_end + horizon].to_numpy(dtype=float)
            dates = g.index[train_end:train_end + horizon]
            actual_all.extend(actual.tolist())
            candidates = {
                "weekly_seasonal_naive": _forecast_seasonal_naive(train, horizon),
                "moving_average_7d": _forecast_ma7(train, horizon),
            }
            try:
                candidates["ets_additive_weekly"] = _forecast_ets(train, horizon)
            except Exception:
                candidates["ets_additive_weekly"] = np.full(horizon, np.nan)
            for model, pred in candidates.items():
                pred = np.asarray(pred, dtype=float)
                model_preds[model].extend(pred.tolist())
                for date, y, yhat in zip(dates, actual, pred):
                    all_predictions.append({
                        "product_id": pid,
                        "product_name": product_name,
                        "forecast_date": date.date().isoformat(),
                        "fold": fold + 1,
                        "model": model,
                        "actual_units": int(y),
                        "predicted_units": float(max(yhat, 0.0)) if np.isfinite(yhat) else np.nan,
                        "data_status": "SYNTHETIC_BACKTEST",
                    })
        actual_np = np.asarray(actual_all, dtype=float)
        for model, pred in model_preds.items():
            pred_np = np.asarray(pred, dtype=float)
            valid = np.isfinite(pred_np)
            if valid.any():
                row = _metric_row(model, actual_np[valid], pred_np[valid])
                row.update({"product_id": pid, "product_name": product_name})
                per_product_metrics.append(row)

    predictions = pd.DataFrame(all_predictions)
    if predictions.empty:
        return pd.DataFrame(), pd.DataFrame()
    valid_preds = predictions[predictions["predicted_units"].notna()]
    per_product = pd.DataFrame(per_product_metrics)
    return per_product, predictions


def forecast_next_7_days(df: pd.DataFrame, evaluation: pd.DataFrame, horizon: int = 7) -> pd.DataFrame:
    """Forecast next 7 calendar days with selected model per product.

    Selection rule: choose lowest rolling-backtest MAE only if better than the
    weekly seasonal-naive baseline; otherwise retain the baseline.
    """
    chosen = {}
    if not evaluation.empty:
        for pid, group in evaluation.groupby("product_id"):
            metrics = group.set_index("model")["MAE"].to_dict()
            baseline = metrics.get("weekly_seasonal_naive", np.inf)
            candidates = {k: v for k, v in metrics.items() if k != "weekly_seasonal_naive" and pd.notna(v)}
            best_candidate = min(candidates, key=candidates.get) if candidates else None
            if best_candidate and candidates[best_candidate] < baseline:
                chosen[pid] = best_candidate
            else:
                chosen[pid] = "weekly_seasonal_naive"
    rows = []
    last_date = df["sale_date"].max().normalize()
    for pid, group in df.groupby("product_id"):
        series = group.set_index("sale_date")["units_sold"].sort_index().asfreq("D", fill_value=0)
        method = chosen.get(pid, "weekly_seasonal_naive")
        try:
            if method == "moving_average_7d":
                pred = _forecast_ma7(series, horizon)
            elif method == "ets_additive_weekly":
                pred = _forecast_ets(series, horizon)
            else:
                method = "weekly_seasonal_naive"
                pred = _forecast_seasonal_naive(series, horizon)
        except Exception:
            method = "weekly_seasonal_naive"
            pred = _forecast_seasonal_naive(series, horizon)
        for offset, value in enumerate(pred, start=1):
            rows.append({
                "product_id": pid,
                "product_name": group["product_name"].iloc[-1],
                "forecast_date": (last_date + pd.Timedelta(days=offset)).date().isoformat(),
                "predicted_units": max(0, int(round(float(value)))),
                "selected_method": method,
                "data_status": "SYNTHETIC_FORECAST_NOT_OPERATIONAL",
            })
    return pd.DataFrame(rows)


def calculate_stock_recommendations(
    moving: pd.DataFrame,
    stock_inputs_path: str | Path | None,
) -> pd.DataFrame:
    """DS-04/05. Requires current_stock, lead_time_days, safety_stock from backend/UMKM."""
    out = moving.copy()
    out["current_stock"] = np.nan
    out["lead_time_days"] = np.nan
    out["safety_stock"] = np.nan
    out["days_until_stockout"] = np.nan
    out["suggested_restock_qty"] = np.nan
    out["stock_recommendation_status"] = "PENDING_REQUIRED_INPUTS"
    if stock_inputs_path is None or not Path(stock_inputs_path).exists():
        return out
    params = pd.read_csv(stock_inputs_path)
    needed = {"product_id", "current_stock", "lead_time_days", "safety_stock"}
    if needed - set(params.columns):
        raise ValueError(f"File stock inputs wajib memiliki kolom {sorted(needed)}")
    params = params.drop_duplicates("product_id", keep=False)
    out = out.merge(params, on="product_id", how="left", suffixes=("", "_input"))
    for col in ["current_stock", "lead_time_days", "safety_stock"]:
        if f"{col}_input" in out.columns:
            out[col] = out[f"{col}_input"]
            out = out.drop(columns=[f"{col}_input"])
    valid = (
        out["current_stock"].notna()
        & out["lead_time_days"].notna()
        & out["safety_stock"].notna()
        & (out["current_stock"] >= 0)
        & (out["lead_time_days"] >= 0)
        & (out["safety_stock"] >= 0)
    )
    positive_avg = out["avg_daily_sales_7d"] > 0
    out.loc[valid & positive_avg, "days_until_stockout"] = (
        out.loc[valid & positive_avg, "current_stock"] / out.loc[valid & positive_avg, "avg_daily_sales_7d"]
    )
    reorder_point = out["avg_daily_sales_7d"] * out["lead_time_days"] + out["safety_stock"]
    out.loc[valid, "suggested_restock_qty"] = np.ceil(
        np.maximum(0, reorder_point[valid] - out.loc[valid, "current_stock"])
    )
    out.loc[valid, "stock_recommendation_status"] = "CALCULATED_FROM_PROVIDED_INPUTS"
    out.loc[valid & ~positive_avg, "stock_recommendation_status"] = "NO_RECENT_SALES_REVIEW_MANUALLY"
    return out


def run_pipeline(
    input_path: str | Path,
    output_dir: str | Path,
    stock_inputs_path: str | Path | None = None,
) -> dict[str, Any]:
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    df, quality = load_dataset(input_path)
    performance = aggregate_product_performance(df)
    moving = calculate_moving_averages(df)
    weekday = weekday_patterns(df)
    anomalies = detect_anomalies(df)
    evaluation_per_product, backtest_predictions = evaluate_forecasts(df)
    next_forecast = forecast_next_7_days(df, evaluation_per_product, horizon=7)
    stock = calculate_stock_recommendations(moving, stock_inputs_path)

    forecast_totals = (
        next_forecast.groupby("product_id", as_index=False)["predicted_units"]
        .sum().rename(columns={"predicted_units": "forecast_7d"})
    )
    insights = performance.merge(moving, on=["product_id", "product_name", "category"], how="left")
    insights = insights.merge(forecast_totals, on="product_id", how="left")
    insights = insights.merge(
        stock[["product_id", "current_stock", "lead_time_days", "safety_stock", "days_until_stockout",
               "suggested_restock_qty", "stock_recommendation_status"]],
        on="product_id", how="left"
    )
    insights["period_start"] = df["sale_date"].min().date().isoformat()
    insights["period_end"] = df["sale_date"].max().date().isoformat()
    insights["method"] = insights["product_id"].map(
        next_forecast.groupby("product_id")["selected_method"].first().to_dict()
    )
    insights["generated_at_utc"] = datetime.now(timezone.utc).isoformat()
    insights["data_points"] = int(df["sale_date"].nunique())
    insights["data_status"] = "SYNTHETIC_ONLY_NOT_OPERATIONAL"
    insights["confidence_level"] = "NOT_CALIBRATED_SYNTHETIC_DATA"

    # Strict columns match the PRD product_insights schema.
    prd_columns = [
        "product_id", "period_start", "period_end", "units_sold", "revenue_idr",
        "rank_by_units", "abc_class", "avg_daily_sales_7d", "forecast_7d",
        "suggested_restock_qty", "days_until_stockout", "method", "generated_at_utc",
    ]
    mapping = insights[prd_columns].rename(columns={
        "revenue_idr": "revenue",
        "avg_daily_sales_7d": "avg_daily_sales",
        "generated_at_utc": "generated_at",
    }).copy()
    mapping["source_status_guard"] = "SYNTHETIC_ONLY_DO_NOT_IMPORT_AS_LIVE"
    mapping["forecast_origin_date"] = quality["date_end"]
    mapping["data_points"] = int(df["sale_date"].nunique())
    mapping["confidence_level"] = "NOT_CALIBRATED_SYNTHETIC_DATA"
    mapping.to_csv(output_dir / "product_insights_prd_mapping_NOT_FOR_PRODUCTION.csv", index=False)

    insights.to_csv(output_dir / "product_insights_extended.csv", index=False)
    performance.to_csv(output_dir / "product_ranking_and_abc.csv", index=False)
    moving.to_csv(output_dir / "moving_averages.csv", index=False)
    weekday.to_csv(output_dir / "weekday_patterns.csv", index=False)
    anomalies.to_csv(output_dir / "anomaly_and_data_quality_flags.csv", index=False)
    next_forecast.to_csv(output_dir / "forecast_7d_after_data_end.csv", index=False)
    if not evaluation_per_product.empty:
        metric_rows = []
        for model, group in backtest_predictions.groupby("model"):
            g = group[group["predicted_units"].notna()]
            metric_rows.append(_metric_row(model, g["actual_units"].to_numpy(), g["predicted_units"].to_numpy()))
        pd.DataFrame(metric_rows).sort_values("MAE").to_csv(output_dir / "forecast_backtest_metrics.csv", index=False)
        evaluation_per_product.to_csv(output_dir / "forecast_metrics_by_product.csv", index=False)
        backtest_predictions.to_csv(output_dir / "forecast_backtest_predictions.csv", index=False)
    else:
        pd.DataFrame().to_csv(output_dir / "forecast_backtest_metrics.csv", index=False)
        pd.DataFrame().to_csv(output_dir / "forecast_metrics_by_product.csv", index=False)
        pd.DataFrame().to_csv(output_dir / "forecast_backtest_predictions.csv", index=False)

    quality["total_units_sold"] = int(df["units_sold"].sum())
    quality["total_revenue_idr"] = int(df["revenue_idr"].sum())
    quality["mean_daily_total_units"] = float(df.groupby("sale_date")["units_sold"].sum().mean())
    quality["total_daily_revenue_mean_idr"] = float(df.groupby("sale_date")["revenue_idr"].sum().mean())
    quality["recommendation_inputs_available"] = bool(stock["stock_recommendation_status"].eq("CALCULATED_FROM_PROVIDED_INPUTS").any())
    quality["forecast_evaluation_folds"] = 4
    quality["forecast_horizon_days"] = 7
    quality["forecast_origin_date"] = quality["date_end"]
    quality["forecast_period_start_after_data_end"] = (df["sale_date"].max().normalize() + pd.Timedelta(days=1)).date().isoformat()
    quality["forecast_period_end_after_data_end"] = (df["sale_date"].max().normalize() + pd.Timedelta(days=7)).date().isoformat()
    quality["forecast_currency_or_unit"] = "units"
    quality["forecast_freshness_warning"] = "The dataset ends on 2026-10-31. The generated 7-day horizon is 2026-11-01 to 2026-11-07, which is not a current forecast as of 2026-11-11."
    quality["forecast_models"] = ["weekly_seasonal_naive", "moving_average_7d", "ets_additive_weekly"]
    quality["forecast_selection_rule"] = "Best candidate by rolling MAE only if lower than weekly seasonal-naive baseline; otherwise baseline retained."
    (output_dir / "data_quality_report.json").write_text(json.dumps(quality, indent=2, ensure_ascii=False), encoding="utf-8")

    # Backend payload: marks simulation provenance and does not pretend stock values exist.
    payload = {
        "meta": {
            "source_status": "SYNTHETIC_ONLY_NOT_OPERATIONAL",
            "period_start": quality["date_start"],
            "period_end": quality["date_end"],
            "forecast_origin_date": quality["date_end"],
            "forecast_period_start_after_data_end": quality["forecast_period_start_after_data_end"],
            "forecast_period_end_after_data_end": quality["forecast_period_end_after_data_end"],
            "data_points_per_product": int(df["sale_date"].nunique()),
            "generated_at_utc": datetime.now(timezone.utc).isoformat(),
            "confidence_level": "NOT_CALIBRATED_SYNTHETIC_DATA",
            "note": "Development payload only. Do not use as live UMKM stock/forecast recommendation.",
        },
        "data": insights.replace({np.nan: None}).to_dict(orient="records"),
    }
    (output_dir / "backend_payload_synthetic.json").write_text(json.dumps(payload, indent=2, ensure_ascii=False, default=str), encoding="utf-8")

    return {
        "quality": quality,
        "performance": performance,
        "moving": moving,
        "weekday": weekday,
        "anomalies": anomalies,
        "forecast_metrics": pd.read_csv(output_dir / "forecast_backtest_metrics.csv"),
        "insights": insights,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Frozen Food Azizah DS analytics pipeline")
    parser.add_argument("--input", required=True, help="CSV dataset input")
    parser.add_argument("--output", default="outputs", help="Output directory")
    parser.add_argument("--stock-inputs", default=None, help="Optional CSV with current_stock, lead_time_days, safety_stock")
    args = parser.parse_args()
    result = run_pipeline(args.input, args.output, args.stock_inputs)
    q = result["quality"]
    print("Pipeline selesai.")
    print(f"Rows: {q['rows']} | Products: {q['unique_products']} | Dates: {q['unique_dates']}")
    print(f"Synthetic: {q['all_rows_marked_synthetic']}")
    print(f"Stock-vs-sales conflicts: {q['units_sold_greater_than_stock_available_before_sale_rows']}")
    print(f"Outputs: {Path(args.output).resolve()}")


if __name__ == "__main__":
    main()
