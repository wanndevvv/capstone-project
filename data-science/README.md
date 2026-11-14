# Frozen Food Azizah — Data Science Package (Class DS-01)

Paket kerja Data Science untuk Frozen Food Azizah, berbasis **PRD v1.4**. Folder ini ditujukan untuk ditempatkan sebagai `data-science/` di repository tim.

> **Penting:** dataset yang digunakan dalam paket ini berlabel `SINTETIS_BUKAN_DATA_TRANSAKSI_ASLI`. Seluruh angka hanya untuk pengembangan/pengujian. Paket ini bukan hasil analisis transaksi nyata UMKM.

## Isi paket

```text
Frozen_Food_Azizah_DS_Package/
├── data/
│   ├── dataset_penjualan_frozen_food_azizah.csv   # dataset yang diberikan, tidak diubah
│   ├── synthetic_sales_generated_d02.csv          # data sintetis terpisah dari generator D-02
│   ├── stock_inputs_template.csv                  # current stock, lead time, safety stock (kosong)
│   └── product_id_mapping_template.csv             # mapping P001..P012 ke UUID Backend
├── src/
│   ├── ds_pipeline.py
│   └── generate_synthetic_data.py
├── notebooks/
│   └── EDA_and_DS_Pipeline.ipynb
├── outputs/
│   ├── product_ranking_and_abc.csv
│   ├── moving_averages.csv
│   ├── weekday_patterns.csv
│   ├── anomaly_and_data_quality_flags.csv
│   ├── forecast_backtest_metrics.csv
│   ├── forecast_metrics_by_product.csv
│   ├── forecast_backtest_predictions.csv
│   ├── forecast_7d_after_data_end.csv
│   ├── product_insights_prd_mapping_NOT_FOR_PRODUCTION.csv
│   ├── product_insights_extended.csv
│   ├── backend_payload_synthetic.json
│   └── data_quality_report.json
├── tests/
│   └── test_ds_pipeline.py
└── docs/
    ├── DS_IMPLEMENTATION_REPORT.md
    ├── BACKEND_INTEGRATION_CONTRACT_DRAFT.md
    ├── OWNER_INSIGHT_ONE_PAGER.md
    └── DS_PROJECT_PLAN_DRAFT.csv
```

## Cara menjalankan

Disarankan Python 3.11+.

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
python src/ds_pipeline.py --input data/dataset_penjualan_frozen_food_azizah.csv --output outputs
pytest -q
```

Buka notebook:
```bash
jupyter notebook notebooks/EDA_and_DS_Pipeline.ipynb
```

Generator dataset sintetis terpisah (tidak menimpa dataset sumber):
```bash
python src/generate_synthetic_data.py --start 2026-05-01 --end 2026-10-31 --seed 2026 --output data/synthetic_sales_generated_d02.csv
```

## Bila input restok sudah tersedia

Isi `data/stock_inputs_template.csv` untuk setiap `product_id` dengan:
- `current_stock`: stok terkini dari view/master Backend.
- `lead_time_days`: lama hari sejak pemesanan ke pemasok sampai barang diterima.
- `safety_stock`: unit stok pengaman yang disepakati dengan UMKM.

Lalu jalankan:
```bash
python src/ds_pipeline.py --input data/dataset_penjualan_frozen_food_azizah.csv --output outputs --stock-inputs data/stock_inputs_template.csv
```

Jangan mengisi input dengan angka tebakan. Jika belum tersedia, biarkan kosong; kolom saran restok tetap `NaN` dan berstatus pending.

## Ringkasan hasil prototipe dari dataset yang diberikan

- 2.208 baris, 12 produk, 8 kategori, 184 hari (1 Mei–31 Oktober 2026).
- Tidak ada null, duplikat, tanggal-produk hilang, atau mismatch revenue.
- 40 baris memiliki `units_sold > stock_available_before_sale`; perlu dikonfirmasi/perbaiki pada sumber sintetis.
- Total 11.917 unit dan Rp307.377.000 pendapatan simulasi.
- Sosis Ayam tertinggi berdasarkan volume; Nugget Ayam 500g tertinggi berdasarkan pendapatan.
- ETS additive weekly mengungguli seasonal-naive pada rolling backtest 4×7 hari, tetapi WAPE 37,71% dan MAPE nonnol 56,35% masih cukup besar.
- Forecast yang dihasilkan adalah 1–7 November 2026 setelah akhir dataset 31 Oktober 2026. Ini bukan forecast terkini per 14 November 2026.

## Batas implementasi yang belum selesai

1. Tidak ada `current_stock`, `lead_time_days`, `safety_stock` aktual: DS-04/05 belum dapat memberi rekomendasi operasional.
2. Tidak ada jam transaksi: DS-07 hanya weekday; pola jam belum tersedia.
3. Tidak ada `transaction_id`/baris item per transaksi: DS-08 belum dapat dijalankan.
4. Dataset memakai ID produk P001–P012, sedangkan database PRD menggunakan UUID: perlu mapping Backend.
5. Belum ada akses database/API tim, sehingga belum ada INSERT/UPSERT, endpoint live, atau scheduler harian.
6. Belum ada validasi hasil bersama Ibu Ratna Wati.

## Catatan arsitektur & PRD v1.4

- Backend tetap menjadi pintu akses data produksi. DS membaca view read-only.
- `product_insights_prd_mapping_NOT_FOR_PRODUCTION.csv` adalah file mapping awal, bukan SQL import siap produksi karena product_id dummy belum UUID.
- Kolom tambahan yang perlu disepakati: `rank_by_revenue`, `avg_daily_sales_14d`, `data_points`, `data_source_type`, dan `confidence_level`/`quality_status`.
- PRD menetapkan WIB (UTC+7), tetapi contoh view SQL memakai `Asia/Makassar` (WITA). Selaraskan sebelum membentuk agregasi harian.
- Ranking angka harus berasal dari analitik/query deterministik. Fitur Gen AI boleh menjelaskan, bukan menghitung ulang angka.

Lihat `docs/DS_IMPLEMENTATION_REPORT.md` untuk rincian hasil dan status D-01 sampai D-12.
