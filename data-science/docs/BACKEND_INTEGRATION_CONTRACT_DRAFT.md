# Kontrak Integrasi Data Science ↔ Backend (Draft untuk disepakati)

Dokumen ini merupakan usulan teknis berbasis PRD v1.4. Ini bukan kontrak API final dan belum diuji terhadap server tim.

## 1. Data yang dibutuhkan DS

| Sumber yang diperlukan | Kebutuhan DS | Status pada CSV sintetis |
|---|---|---|
| `v_daily_product_sales` | tanggal, product_id, nama produk, units_sold, revenue | Ada versi agregat harian, tetapi product_id masih P001–P012 |
| View stok produk (nama final disepakati Backend) | product UUID, current_stock, min_stock | Tidak ada snapshot stok terkini dalam CSV |
| View stock movements | tanggal mutasi, tipe, jumlah, stok sebelum/sesudah | Tidak ada riwayat mutasi dalam CSV |
| Detail transaksi (view baru yang diusulkan) | transaction_id, waktu, product_id, quantity, subtotal | Tidak ada; dibutuhkan untuk jam ramai dan basket |
| Master produk | UUID, nama, kategori, harga, status aktif | Dummy product_id perlu dipetakan ke UUID |

Backend merupakan satu-satunya jalur akses data produksi. DS hanya membaca view read-only yang disepakati, bukan tabel produksi mentah.

## 2. Output yang diserahkan DS

- `product_insights_prd_mapping_NOT_FOR_PRODUCTION.csv`: mapping awal kolom `product_insights` dengan kolom guard tambahan; jangan diimpor sebagai data live.
- `product_insights_extended.csv`: termasuk status data, jumlah data, rata-rata 7/14 hari, dan status perhitungan restok.
- `backend_payload_synthetic.json`: contoh payload simulasi untuk pengembangan UI.

ID produk P001–P012 adalah ID sintetis. Kolom `product_insights.product_id` pada PRD adalah UUID. Backend harus menyediakan mapping ke UUID sebelum INSERT/UPSERT.

## 3. Usulan penyempurnaan skema `product_insights`

Skema PRD sekarang belum memuat semua informasi yang diminta di bagian 15.2/15.10 maupun dua ukuran ranking/rata-rata. Usulan kolom tambahan:
- `rank_by_revenue INTEGER`
- `avg_daily_sales_14d NUMERIC(10,2)`
- `data_points INTEGER`
- `data_source_type VARCHAR(30)` (mis. `SYNTHETIC`, `LIVE`)
- `confidence_level VARCHAR(30)` atau `quality_status VARCHAR(30)`

`confidence_level` sebaiknya merupakan kategori kualitas/kelayakan yang definisinya disepakati; jangan menyebutnya probabilitas akurasi model kecuali sudah dikalibrasi. Untuk payload dummy saat ini gunakan label `NOT_CALIBRATED_SYNTHETIC_DATA`.

## 4. Definisi output

- `units_sold`: jumlah unit pada periode.
- `revenue`: jumlah pendapatan Rupiah pada periode (integer).
- `rank_by_units`: ranking turun berdasarkan unit.
- `rank_by_revenue`: ranking turun berdasarkan pendapatan (kolom tambahan atau respons API).
- `abc_class`: klasifikasi berdasarkan kontribusi pendapatan kumulatif.
- `avg_daily_sales`: mapping awal ke moving average 7 hari.
- `avg_daily_sales_14d`: moving average 14 hari (kolom tambahan).
- `forecast_7d`: total unit prediksi pada tujuh hari setelah tanggal akhir data; file prediksi per hari terpisah.
- `days_until_stockout`: current_stock dibagi avg_daily_sales 7 hari, jika rata-rata positif.
- `suggested_restock_qty`: ceil(max(0, avg_daily_sales × lead_time_days + safety_stock − current_stock)).

## 5. Endpoint yang tercantum di PRD v1.4

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/api/v1/analytics/insights` | Owner | Hasil analitik terbaru per produk |
| GET | `/api/v1/analytics/restock-suggestions` | Owner | Saran restok |
| GET | `/api/v1/analytics/trends` | Owner | Pola hari/jam ramai |

Prefix `/api/v1` mengikuti rancangan PRD. Kontrak request/response final wajib diselaraskan di OpenAPI/Swagger.

## 6. Isu yang harus disepakati bersama

1. PRD menyebut timezone WIB (UTC+7), tetapi contoh SQL view menggunakan `Asia/Makassar` (WITA). Samakan definisi timezone sebelum agregasi harian. Bila WIB tetap menjadi keputusan, ganti contoh menjadi `Asia/Jakarta` dan pastikan timestamp disimpan/dikonversi konsisten.
2. ID sintetis `P001`–`P012` tidak dapat langsung menjadi UUID foreign key.
3. PRD meminta tingkat keyakinan dan jumlah data; skema saat ini belum punya kolom khusus.
4. Fitur jam ramai memerlukan waktu transaksi; market basket memerlukan transaction_id dan item transaksi.
5. DS tidak bisa menghitung restok operasional tanpa stok terkini, lead time, dan safety stock.
6. Scheduler harian dan write ke PostgreSQL belum dibuat karena akses, secret, view, dan kontrak final belum tersedia.

## 7. Contoh SQL view tambahan (usulan)

Nama/kolom harus disesuaikan dengan implementasi Backend:

```sql
-- Untuk DS-07 hourly & DS-08 market basket:
CREATE VIEW v_transaction_item_analytics AS
SELECT
  t.id AS transaction_id,
  t.created_at,
  ti.product_id,
  ti.product_name,
  ti.quantity,
  ti.subtotal
FROM transactions t
JOIN transaction_items ti ON ti.transaction_id = t.id
WHERE t.status = 'COMPLETED';

-- Untuk DS-07 gunakan jam lokal sesuai zona waktu yang disepakati.
-- Jangan memakai AT TIME ZONE 'Asia/Makassar' bila konfigurasi yang disetujui adalah WIB.
```

View ini tetap read-only untuk akun analitik.
