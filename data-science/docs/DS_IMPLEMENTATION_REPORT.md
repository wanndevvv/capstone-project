# Laporan Implementasi Data Science — Frozen Food Azizah

**PRD acuan:** Versi 1.4 (Draf Aktif)  
**Kelas:** DS-01  
**Peran:** Data Science Specialist  
**Dataset:** `dataset_penjualan_frozen_food_azizah.csv`  
**Status laporan:** Implementasi prototipe berbasis data sintetis; belum produksi.

## 1. Ringkasan eksekutif

Pekerjaan DS yang berhasil dibuat pada tahap ini meliputi validasi dataset, EDA dasar, ranking produk terlaris, klasifikasi ABC, moving average 7/14 hari, pola penjualan per hari dalam minggu, deteksi anomali penjualan harian, backtesting forecast baseline, serta format output untuk persiapan integrasi Backend.

Hasil tidak boleh dianggap sebagai performa penjualan aktual Frozen Food Azizah karena seluruh baris dataset ditandai `SINTETIS_BUKAN_DATA_TRANSAKSI_ASLI`.

## 2. Pemeriksaan dataset

| Pemeriksaan | Hasil |
|---|---:|
| Baris | 2,208 |
| Kolom | 13 |
| Produk unik | 12 |
| Kategori unik | 8 |
| Periode | 2026-05-01 s.d. 2026-10-31 |
| Hari unik | 184 |
| Nilai kosong | 0 |
| Baris duplikat | 0 |
| Duplikat tanggal-produk | 0 |
| Ketidaksesuaian rumus pendapatan | 0 |
| Penjualan melebihi stok sebelum penjualan | 40 |
| Baris penjualan nol | 34 |

Data memiliki satu baris per produk per hari (12 produk × 184 hari = 2.208 pasangan), tanpa tanggal-produk yang hilang. Kolom hari dan indikator akhir pekan cocok dengan tanggal. Seluruh baris memiliki penanda data sintetis.

**Catatan kualitas penting:** terdapat 40 baris dengan `units_sold > stock_available_before_sale`. Baris tidak diubah/dihapus oleh pipeline. Konflik ini harus dikonfirmasi/dibetulkan pada sumber jika `stock_available_before_sale` memang berarti stok tersedia sebelum penjualan. Script generator D-02 yang disertakan menghasilkan dataset simulasi terpisah dengan stok berurutan dan tidak memiliki konflik ini. Generator memakai asumsi ilustratif (baseline permintaan produk, uplift akhir pekan/payday/promo, lead time simulasi 3 hari, dan stok restok acak); parameter tersebut bukan fakta dari UMKM.

## 3. Hasil analitik

### 3.1 Produk terlaris (DS-01)

- Produk dengan jumlah unit terjual tertinggi: **Sosis Ayam**, 1,632 unit.
- Produk dengan pendapatan tertinggi: **Nugget Ayam 500g**, Rp46,976,000.
- Total unit dalam dataset: 11,917.
- Total pendapatan simulasi: Rp307,377,000.

Peringkat jumlah dan pendapatan dihitung terpisah karena produk dengan unit terbanyak belum tentu menghasilkan pendapatan tertinggi.

### 3.2 Klasifikasi ABC (DS-02)

ABC dihitung berdasarkan kontribusi pendapatan. Batas kerja: kelas A hingga sekitar 80% kumulatif, B hingga sekitar 95%, dan C sisanya. Produk yang melampaui ambang batas dimasukkan ke kelas sebelumnya (boundary-crossing convention).

| Kelas | Jumlah produk | Pendapatan | Kontribusi |
|---|---:|---:|---:|
| A | 9 | Rp259,196,000 | 84.33% |\n| B | 2 | Rp33,841,000 | 11.01% |\n| C | 1 | Rp14,340,000 | 4.67% |\n

### 3.3 Rata-rata penjualan 7/14 hari (DS-03)

Rata-rata dihitung dari tanggal terakhir dataset, yaitu 31 Oktober 2026, dengan jendela kalender 7 dan 14 hari. Output ada di `outputs/moving_averages.csv`. Nilai 7 hari dipetakan ke kolom `avg_daily_sales` pada mapping awal skema PRD; nilai 14 hari tetap disediakan sebagai kolom tambahan di file analitik.

### 3.4 Hari stok habis dan saran restok (DS-04/DS-05)

Belum dihitung sebagai rekomendasi operasional karena CSV tidak menyediakan snapshot stok terkini, lead time pemasok, dan safety stock. `stock_available_before_sale` pada setiap baris harian tidak otomatis sama dengan stok saat ini. Pipeline menyediakan `data/stock_inputs_template.csv`; setelah Backend/UMKM mengisi tiga input yang diperlukan, jalankan ulang dengan `--stock-inputs`.

Rumus sesuai PRD:
- `days_until_stockout = current_stock / avg_daily_sales`
- `suggested_restock_qty = max(0, avg_daily_sales × lead_time_days + safety_stock − current_stock)`, dibulatkan ke atas ke unit utuh.

### 3.5 Forecast 7 hari (DS-06)

Backtesting dilakukan secara kronologis menggunakan 4 fold × 7 hari terakhir (28 hari pengujian) untuk 12 produk, total 336 prediksi produk-hari. Tidak ada random shuffle.

| Metode | MAE (unit) | RMSE (unit) | WAPE | MAPE pada aktual nonnol |
|---|---:|---:|---:|---:|
| ETS additive weekly | 1.87 | 2.41 | 37.71% | 56.35% |
| Moving average 7 hari | 2.07 | 2.64 | 41.78% | 62.07% |
| Seasonal naive (minggu lalu) | 2.65 | 3.49 | 53.54% | 72.41% |

ETS additive weekly lebih baik daripada baseline seasonal-naive dalam pengujian sintetis ini (penurunan MAE sekitar 29,57% dibanding baseline). Namun, WAPE 37.71% dan MAPE nonnol 56.35% masih menunjukkan kesalahan yang cukup besar. Performa belum layak diklaim sebagai akurasi operasional.

**Peringatan kesegaran:** dataset berakhir pada 31 Oktober 2026. Forecast setelah akhir dataset adalah **1–7 November 2026**, bukan forecast terkini pada 11 November 2026. Untuk prediksi yang benar-benar baru, dataset harus diperbarui hingga tanggal terbaru dan pipeline dijalankan kembali.

### 3.6 Pola hari ramai (DS-07)

Dari data sintetis, hari dengan volume unit tertinggi adalah **Sabtu** (2,153 unit selama periode). Analisis jam ramai belum dapat dilakukan karena tidak ada kolom waktu/jam transaksi.

### 3.7 Deteksi anomali (DS-09)

Metode IQR per produk digunakan untuk menandai outlier jumlah penjualan harian. Pipeline juga menandai ketidaksesuaian antara jumlah terjual dan stok tersedia sebelum penjualan. Output di `outputs/anomaly_and_data_quality_flags.csv`. Flag adalah kandidat pemeriksaan, bukan bukti kecurangan atau kesalahan transaksi.

### 3.8 Market basket (DS-08)

Belum dapat dilakukan secara sahih karena dataset merupakan agregasi per produk per hari dan tidak mempunyai `transaction_id` maupun daftar item per transaksi. Data transaksi tingkat item diperlukan untuk support, confidence, dan lift.

## 4. Integrasi Backend

Artefak yang disiapkan:
- `outputs/product_insights_prd_mapping_NOT_FOR_PRODUCTION.csv`: bentuk ringkas mendekati kolom tabel PRD dengan guard provenance tambahan.
- `outputs/product_insights_extended.csv`: hasil lebih lengkap, termasuk data points, data status, rata-rata 14 hari, dan status rekomendasi stok.
- `outputs/backend_payload_synthetic.json`: contoh payload, ditandai jelas sebagai sintetis.
- `data/product_id_mapping_template.csv`: pemetaan ID produk dummy ke UUID produk Backend.
- `data/stock_inputs_template.csv`: input stok terkini, lead time, dan safety stock.

**Belum dilakukan:** INSERT/UPSERT ke PostgreSQL, scheduler harian, atau panggilan API live. Ini membutuhkan view read-only, kredensial/akses yang disetujui, definisi UUID produk, dan endpoint/kontrak API dari Backend. Dataset memakai ID `P001`–`P012`, sedangkan rancangan database menggunakan UUID; mapping wajib sebelum penulisan ke `product_insights`.

## 5. Status pekerjaan terhadap task PRD

| Task PRD | Status saat ini | Catatan |
|---|---|---|
| D-01 | Sebagian | Skema CSV dan definisi awal metrik sudah ditelaah; finalisasi view/kontrak masih dengan Backend |
| D-02 | Draft implementasi | Generator reproducible tersedia dengan pola akhir pekan, payday, promo, kebutuhan tiap produk, dan simulasi stok/restok; angka asumsi perlu disetujui UMKM |
| D-03 | Prototipe selesai | EDA dan QA awal tersedia |
| D-04 | Sebagian | Ranking, ABC, dan moving average selesai; stockout/restok menunggu input |
| D-05 | Prototipe selesai | Backtesting 3 baseline; data sintetis saja dan error masih cukup besar |
| D-06 | Sebagian | Pola hari tersedia; pola jam menunggu timestamp transaksi |
| D-07 | Prototipe selesai | IQR penjualan dan flag konflik stok |
| D-08 | Terblokir data | Butuh transaction_id dan item per transaksi |
| D-09 | Persiapan | CSV/JSON output siap; DB write dan scheduler belum ada |
| D-10 | Prototipe selesai | 6 unit test lulus |
| D-11 | Draft selesai | Dokumentasi metode dan keterbatasan disertakan |
| D-12 | Belum dilakukan | Perlu uji/masukan Ibu Ratna Wati |

## 6. Isu lintas-role yang perlu diputuskan

1. PRD menetapkan zona waktu WIB (UTC+7), tetapi SQL view contoh memakai `Asia/Makassar` (WITA). Backend perlu menyelaraskan dengan konfigurasi WIB yang disepakati; jika lokasi usaha/konfigurasi berubah, konfirmasi ke UMKM.
2. Frontend task F-16 menyebut mock pemeringkatan produk terlaris sebagai Gen AI, sedangkan FR-DS-01 dan Role DS menempatkan ranking produk sebagai analitik Data Science. Sebaiknya sumber angka ranking tetap dari query/analitik deterministik, bukan LLM.
3. `product_insights` belum menyimpan `rank_by_revenue`, `avg_daily_sales_14d`, jumlah data yang digunakan, dan status/jenis sumber data. Perlu keputusan Backend apakah kolom tambahan atau JSON metadata.
4. Forecast horizon dan arti `forecast_7d` harus disepakati. Mapping yang disiapkan mengartikan `forecast_7d` sebagai total unit prediksi selama 7 hari; file forecast harian tersedia terpisah.
5. `v_daily_product_sales` tidak memuat jam maupun transaction_id. Untuk DS-07/DS-08, Backend perlu mempertimbangkan view detail transaksi yang aman dan read-only.

## 7. Cara menjalankan

Lihat `README.md`. Pipeline dapat dijalankan dengan satu perintah dari folder root package dan menghasilkan ulang output CSV/JSON. Saat ini belum ada koneksi database atau scheduler live.
