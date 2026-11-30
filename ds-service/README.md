# Layanan Data Science — Frozen Food Azizah

Dokumentasi layanan Data Science, *machine learning forecasting*, dan dasbor analitik interaktif untuk UMKM **Frozen Food Azizah**. Proyek ini merupakan bagian dari **Capstone Asah 2026 — Dicoding x GoTo**, dengan mitra usaha Ibu **Ratna Wati** di Kapuas Kuala, Kalimantan Tengah.

Layanan ini mengolah dataset historis untuk membantu pemilik memahami penjualan dan membuat perkiraan kebutuhan stok. Dasbor Streamlit menyediakan visualisasi analitik serta simulator skenario; model yang disimpan digunakan untuk memprediksi permintaan harian per SKU.

## Tiga pilar analisis

1. **Tren dan kontribusi penjualan** — tren pendapatan, performa kategori dan produk, klasifikasi ABC menurut kontribusi pendapatan, serta pola hari ramai.
2. **Faktor eksternal dan anomali** — perbandingan rata-rata penjualan pada akhir pekan, periode gajian, dan saat promo aktif. Ringkasan historis menunjukkan *Weekend Boost* **+29,88%**, *Payday Effect* **+13,32%**, dan *Promo Impact* **+32,55%**. Deteksi anomali menandai penjualan yang melebihi stok sebelum penjualan (*Intraday Restock*) dan lonjakan dengan Z-score **> 2,5**.
3. **Perkiraan permintaan dan perencanaan tindakan** — prediksi penjualan harian menggunakan **Random Forest Regressor**, proyeksi kebutuhan tujuh hari, rekomendasi jumlah restok, serta perencana pengumuman promo bundle.

Persentase faktor eksternal adalah ringkasan dari dataset historis yang tersedia, bukan jaminan peningkatan penjualan di masa mendatang. Hasil visualisasi dapat berubah apabila dataset atau filter dasbor berubah.

## Struktur direktori

Berikut struktur berkas aktual `ds-service/`:

```text
ds-service/
├── dashboard/
│   ├── dashboard.py
│   └── main_data.csv
├── data/
│   └── dataset_penjualan_frozen_food_azizah_updated.xlsx
├── models/
│   ├── rf_demand_model.joblib
│   └── model_metadata.json
├── notebooks/
│   └── Data_umkm_v3.ipynb
├── output/
│   ├── product_insights.json
│   ├── products.json
│   ├── stocks.json
│   └── transactions.json
├── requirements.txt
└── README.md
```

| Berkas/folder | Fungsi |
|---|---|
| `dashboard/dashboard.py` | Aplikasi Streamlit: pemuatan data, filter, visualisasi, prediksi, dan simulator SKU. |
| `dashboard/main_data.csv` | Dataset CSV bawaan yang saat ini dipakai dasbor sebagai sumber data default. |
| `data/dataset_penjualan_frozen_food_azizah_updated.xlsx` | Dataset Excel yang digunakan dalam proses analisis dan tersedia untuk diunggah ke dasbor. |
| `models/rf_demand_model.joblib` | Artefak model Random Forest Regressor untuk inferensi permintaan. |
| `models/model_metadata.json` | Nama model, target, susunan fitur inferensi, jumlah fitur, dan metrik evaluasi. |
| `notebooks/Data_umkm_v3.ipynb` | Notebook pengumpulan, pemeriksaan, pembersihan data, rekayasa fitur, EDA, pemodelan, evaluasi, dan ekspor artefak. |
| `output/product_insights.json` | Ringkasan analitik, KPI, klasifikasi ABC, faktor eksternal, anomali, evaluasi model, dan proyeksi/restok. |
| `output/products.json` | Daftar produk dan atribut katalog dasar untuk integrasi. |
| `output/stocks.json` | Ringkasan stok terkini hasil dataset dan catatan mutasi stok yang diekspor. |
| `output/transactions.json` | Catatan penjualan berformat JSON untuk integrasi dan pemrosesan lanjutan. |
| `requirements.txt` | Dependensi Python yang diperlukan oleh aplikasi Data Science. |
| `README.md` | Dokumentasi layanan ini. |

Saat ini dasbor mencari CSV default di `data/main_data.csv`, lalu `data/dataset_penjualan_frozen_food_azizah_updated.csv`, kemudian `dashboard/main_data.csv`. Dari berkas yang tersedia pada struktur di atas, `dashboard/main_data.csv` menjadi sumber default. Berkas Excel di `data/` dapat diunggah melalui kontrol unggah dasbor.

## Fitur dasbor Streamlit

Aplikasi pada `dashboard/dashboard.py` memiliki tiga tab analisis:

- **Problem 1 — Tren, Kategori & ABC:** tren pendapatan harian, pendapatan kategori, enam produk teratas berdasarkan volume, pola rata-rata penjualan per hari, dan kelas ABC berdasarkan kontribusi pendapatan kumulatif.
- **Problem 2 — Faktor Eksternal & Anomali:** perbandingan *weekend*, *payday*, dan promo; daftar kejadian *Intraday Restock* dan/atau Z-score > 2,5.
- **Problem 3 — Prediksi Restok ML:** metrik model, simulator prediksi untuk SKU, dan ringkasan status stok serta saran restok tujuh hari seluruh SKU.

Kontrol data dan simulator meliputi:

- Unggah dataset dinamis berformat **`.csv`** atau **`.xlsx`**. Kolom inti yang dibutuhkan antara lain tanggal penjualan, ID/nama produk, kategori, harga satuan, unit terjual, pendapatan, stok sebelum penjualan, serta penanda kalender/promo yang dipakai analisis. Kolom fitur waktu yang tidak tersedia dapat dibuat oleh aplikasi.
- Filter rentang tanggal, kategori produk, dan periode gajian: semua, hanya *payday*, atau bukan *payday*.
- Pilihan SKU serta input **harga jual toko**, **harga pasar kompetitor**, dan **stok fisik tersedia**.
- Pemilihan tanggal dan bulan simulasi, pilihan akhir pekan/hari kerja, serta rencana promo bundle: tanpa promo, akhir pekan, periode gajian, atau cuci gudang akhir bulan. Periode gajian dideteksi otomatis sebagai **tanggal 25 sampai tanggal 5** (termasuk pergantian bulan).
- Input lanjutan untuk rata-rata penjualan tujuh hari. Hasil simulasi menampilkan estimasi penjualan hari ini, proyeksi tujuh hari, estimasi hari sampai stok habis, dan saran jumlah restok.
- Kartu status dan tindakan otomatis:
  - **Hijau — Stok Aman:** stok diperkirakan mencukupi; dasbor memberi evaluasi harga pasar dan rekomendasi pengumuman promo bundle.
  - **Kuning — Siapkan Order:** stok diperkirakan segera menipis; siapkan pesanan dalam 1–2 hari dan pertimbangkan bundling dengan produk *slow-moving*.
  - **Merah — Segera Restok:** stok kritis; prioritaskan pemesanan dan tunda promo SKU tersebut agar tidak mendorong kehabisan stok.

Daftar pengumuman mempertimbangkan prioritas stok, perbandingan harga toko dengan harga pasar, dan pasangan bundle. Kandidat *slow-moving* yang tertulis pada implementasi dasbor antara lain Bakso Ikan, Otak-otak Ikan, Tempura, dan Kentang Goreng 1kg. Rekomendasi ini adalah hasil simulasi untuk membantu keputusan pemilik, bukan tindakan yang dieksekusi otomatis.

## Data dan metodologi model

Dataset pengembangan mencakup **2.208 catatan** untuk **12 SKU** selama **1 Mei–31 Oktober 2026** (Mei sampai Oktober). Notebook membentuk data dan fitur untuk analisis deret waktu per produk, termasuk:

- `lag_1_units` — unit terjual pada catatan/hari sebelumnya untuk produk terkait.
- `lag_7_units` — unit terjual tujuh hari sebelumnya.
- `rolling_mean_7d` — rata-rata bergerak tujuh hari dari riwayat penjualan.
- `stock_to_demand_ratio` — rasio stok tersedia terhadap estimasi permintaan bergerak.

Model memprediksi `units_sold`. Metadata model mencatat **RandomForestRegressor** dengan **30 fitur** (fitur stok, harga, kalender, promo, kategori/produk, dan fitur historis di atas). Notebook membandingkan model baseline dan model dengan rekayasa fitur pada data uji berbasis waktu; catatan notebook menyebut rentang uji **25 September–31 Oktober 2026** (442 baris).

Metrik model terpilih yang tercatat pada `models/model_metadata.json`:

| Metrik | Nilai | Makna singkat |
|---|---:|---|
| MAE | 1,89 unit | Rata-rata besar selisih absolut prediksi terhadap aktual. |
| RMSE | 2,42 unit | Besar kesalahan dengan penalti lebih tinggi untuk kesalahan besar. |
| R² | 0,308 | Proporsi variasi target yang dijelaskan model pada evaluasi tersebut. |

Nilai tersebut berasal dari artefak dan metadata lokal saat ini. PRD mencantumkan benchmark awal yang berbeda (MAE 2,14 dan R² 0,356); angka benchmark PRD bukan nilai dalam metadata model terpilih yang digunakan dasbor. Kinerja model masih terbatas dan perlu divalidasi dengan data transaksi aktual sebelum menjadi dasar keputusan operasional.

## Instalasi dan menjalankan lokal

Gunakan Python yang sesuai dengan dependensi proyek dan jalankan perintah dari direktori root repository:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r ds-service/requirements.txt
python -m streamlit run ds-service/dashboard/dashboard.py --server.port 8501
```

Buka alamat lokal Streamlit yang ditampilkan di terminal (secara default `http://localhost:8501`). Dependensi pada `requirements.txt` meliputi Streamlit, pandas, NumPy, Plotly, scikit-learn, joblib, dan openpyxl.

Jika PowerShell membatasi aktivasi skrip virtual environment, gunakan interpreter di `.venv\Scripts\python.exe` secara langsung, contohnya:

```powershell
.\.venv\Scripts\python.exe -m pip install -r ds-service/requirements.txt
.\.venv\Scripts\python.exe -m streamlit run ds-service/dashboard/dashboard.py --server.port 8501
```

## Kontrak output JSON dan integrasi

Berkas di `output/` merupakan artefak ekspor terstruktur untuk konsumsi backend PostgreSQL dan/atau *tool calling* asisten Gen AI. Secara garis besar:

| JSON | Bentuk dan isi utama | Kegunaan integrasi |
|---|---|---|
| `product_insights.json` | Objek dengan `metadata`, `kpi_summary`, `product_ranking_and_abc`, `busy_day_pattern`, `category_performance`, `external_factors_insight`, `detected_anomalies`, `ml_model_evaluation`, dan `restock_and_7d_forecast`. | Menyediakan agregat dan insight siap baca, misalnya untuk fungsi tanya-jawab terdefinisi seperti ringkasan penjualan, produk teratas, anomali, dan saran restok. |
| `products.json` | Array katalog produk dengan `product_id`, `product_name`, `category`, dan `unit_price_idr`. | Referensi produk dan kategori untuk pemetaan katalog. |
| `stocks.json` | Objek berisi `current_stocks` dan `stock_mutations`; antara lain memuat ID/nama produk, tanggal, stok sebelum penjualan, unit terjual, dan estimasi `current_stock`. | Referensi ringkasan inventaris dan mutasi yang diekspor untuk pemetaan ke data stok backend. |
| `transactions.json` | Array catatan penjualan yang antara lain memuat `transaction_id`, tanggal/hari, ID/nama produk, kategori, harga, kuantitas, pendapatan, serta penanda *weekend*, *payday*, dan promo. | Data terstruktur untuk ingest atau pemrosesan analitik lanjutan. |

Sebelum data di-*upsert* atau digunakan *tool calling*, backend perlu memvalidasi skema, tipe data, kunci, dan pemetaan ID produk. ID produk pada artefak ini berbentuk kode seperti `P001`–`P012`; pemetaan ke ID internal database mungkin diperlukan. Berkas JSON adalah hasil ekspor lokal, bukan koneksi langsung ke PostgreSQL: aplikasi Streamlit tidak menulis transaksi, stok, atau insight ke database utama. Untuk asisten Gen AI, angka dan hasil agregasi sebaiknya diambil dari fungsi backend yang tervalidasi; model bahasa dapat menjelaskan hasil, bukan menghitung ulang angka secara bebas.

## Asumsi dan keterbatasan

- Dataset yang tersedia merupakan **data simulasi historis untuk pengembangan**, bukan bukti transaksi aktual Frozen Food Azizah. Periode historis pada berkas adalah Mei–Oktober 2026.
- Hasil faktor eksternal, klasifikasi produk, prediksi, dan rekomendasi restok bergantung pada data serta fitur yang tersedia. Metrik evaluasi tidak menjamin akurasi pada periode atau kondisi baru.
- Simulasi SKU di Streamlit adalah **analisis skenario (*what-if analysis*)** berdasarkan input pengguna dan model lokal. Mengubah harga, stok, tanggal, atau promo hanya mengubah hasil simulasi di dasbor.
- Simulator tidak membuat pesanan, mengumumkan promo, mengubah data transaksional, ataupun menyinkronkan stok ke database utama secara langsung.
- Rekomendasi operasional perlu diperiksa pemilik dan disesuaikan dengan stok fisik, waktu pasok, harga pemasok, serta kondisi pasar aktual.
