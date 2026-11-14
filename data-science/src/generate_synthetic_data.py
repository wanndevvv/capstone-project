#!/usr/bin/env python3
"""Generate a reproducible synthetic daily product-sales dataset for development only.

This generator is NOT a reconstruction of actual Frozen Food Azizah sales.
All assumptions are illustrative and should be reviewed with the UMKM before use.
"""
from __future__ import annotations
import argparse
from collections import defaultdict
from pathlib import Path
import numpy as np
import pandas as pd

PRODUCTS = [
    ("P001", "Sosis Ayam", "Sosis", 18000, 8.5),
    ("P002", "Sosis Sapi", "Sosis", 22000, 5.0),
    ("P003", "Nugget Ayam 500g", "Nugget", 32000, 7.5),
    ("P004", "Nugget Crispy 500g", "Nugget", 35000, 5.8),
    ("P005", "Kentang Goreng 1kg", "Frozen Snack", 28000, 6.2),
    ("P006", "Dimsum Ayam", "Dimsum", 30000, 4.2),
    ("P007", "Cireng Isi", "Camilan", 15000, 7.0),
    ("P008", "Otak-otak Ikan", "Olahan Ikan", 20000, 3.8),
    ("P009", "Tempura", "Olahan Ikan", 25000, 3.2),
    ("P010", "Bakso Sapi 500g", "Olahan Daging", 30000, 4.8),
    ("P011", "Kebab Mini", "Camilan", 27000, 3.7),
    ("P012", "Chicken Wings 500g", "Olahan Ayam", 38000, 2.8),
]
DAY_NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]

def generate(start="2026-05-01", end="2026-10-31", seed=2026, output="data/synthetic_sales_generated.csv"):
    rng = np.random.default_rng(seed)
    dates = pd.date_range(start, end, freq="D")
    inventory = {p[0]: int(rng.integers(35, 61)) for p in PRODUCTS}
    pending: dict[str, dict[int, int]] = defaultdict(dict)
    rows = []
    for idx, date in enumerate(dates):
        weekend = int(date.dayofweek >= 5)
        payday = int(date.day in (25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4, 5))
        for pid, name, category, price, baseline in PRODUCTS:
            if idx in pending[pid]:
                inventory[pid] += pending[pid].pop(idx)
            # A restock is scheduled when opening inventory reaches reorder threshold.
            lead_time_days = 3
            reorder_point = baseline * lead_time_days + 10
            if inventory[pid] <= reorder_point and not pending[pid]:
                pending[pid][idx + lead_time_days] = int(rng.integers(45, 81))
            promo = int(rng.random() < 0.08)
            demand_mean = baseline * (1.15 if weekend else 1.0) * (1.12 if payday else 1.0) * (1.25 if promo else 1.0)
            latent_demand = int(rng.poisson(demand_mean))
            opening_stock = inventory[pid]
            sold = min(latent_demand, opening_stock)
            inventory[pid] -= sold
            rows.append({
                "sale_date": date.date().isoformat(),
                "product_id": pid,
                "product_name": name,
                "category": category,
                "unit_price_idr": price,
                "day_of_week": DAY_NAMES[date.dayofweek],
                "is_weekend": weekend,
                "is_payday_period": payday,
                "promo_flag": promo,
                "stock_available_before_sale": opening_stock,
                "units_sold": sold,
                "revenue_idr": sold * price,
                "data_status": "SINTETIS_BUKAN_DATA_TRANSAKSI_ASLI",
            })
    out = Path(output)
    out.parent.mkdir(parents=True, exist_ok=True)
    pd.DataFrame(rows).to_csv(out, index=False)
    print(f"Generated {len(rows)} synthetic rows: {out}")
    return out

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--start", default="2026-05-01")
    parser.add_argument("--end", default="2026-10-31")
    parser.add_argument("--seed", type=int, default=2026)
    parser.add_argument("--output", default="data/synthetic_sales_generated.csv")
    args = parser.parse_args()
    generate(args.start, args.end, args.seed, args.output)
