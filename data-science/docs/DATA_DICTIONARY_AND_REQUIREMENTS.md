# Data Dictionary dan Kebutuhan Data — Data Science Frozen Food Azizah

## A. Kolom pada CSV yang diberikan

| Kolom | Arti | Kegunaan DS | Catatan |
|---|---|---|---|
| `sale_date` | Tanggal penjualan | Urutan waktu, agregasi harian, weekday, backtesting | Satu tanggal per produk; tidak mengandung jam |
| `product_id` | ID produk | Pengelompokan data | `P001`–`P012` adalah ID sintetis, bukan UUID DB |
| `product_name` | Nama produk | Label dan pelaporan | Perlu standardisasi master produk |
| `category` | Kategori produk | Segmentasi | Perlu diselaraskan dengan master kategori Backend |
| `unit_price_idr` | Harga jual satuan simulasi | Validasi revenue dan analisis pendapatan | Nilai konstan per produk di dataset ini |
| `day_of_week` | Nama hari | Analisis pola mingguan | Konsisten dengan tanggal |
| `is_weekend` | Penanda akhir pekan | Segmentasi pola | 1 = Sabtu/Minggu |
| `is_payday_period` | Penanda periode gajian | Segmentasi | Definisi periode dalam dataset perlu dikonfirmasi |
| `promo_flag` | Penanda promosi | Segmentasi | Tidak ada detail jenis/besar diskon |
| `stock_available_before_sale` | Stok sebelum penjualan per baris harian | Validasi kewajaran stok | Bukan current_stock; ada 40 konflik sold > stock |
| `units_sold` | Jumlah unit terjual per hari dan produk | Ranking, MA, forecast, anomaly | Data sintetis; sebagian bisa dibatasi stok jika simulasi |
| `revenue_idr` | Pendapatan simulasi | Ranking pendapatan, ABC | 100% cocok dengan unit_price × units_sold |
| `data_status` | Penanda sumber data | Provenance | Seluruh data berlabel sintetis |

## B. Data yang belum tersedia dan diperlukan

| Kebutuhan | Kolom/data minimum | Use case |
|---|---|---|
| Stok terkini | `product_id` UUID, `current_stock`, `min_stock` | DS-04/05 |
| Parameter pemasok | `lead_time_days` | DS-05 |
| Stok pengaman | `safety_stock` per produk | DS-05 |
| Mutasi stok | waktu, product UUID, type, quantity_change, stock_before, stock_after | DS-09 inventory anomaly |
| Detail transaksi | `transaction_id`, `created_at`, `product_id`, `quantity`, `subtotal` | DS-07 jam ramai dan DS-08 market basket |
| Master produk | UUID, nama baku, kategori, status aktif, satuan | Integrasi seluruh analitik |
| Kalender operasional | hari toko buka/tutup bila berbeda dari kalender umum | Rata-rata penjualan yang tidak bias oleh hari tutup |

## C. Definisi operasional yang harus disepakati

1. Hari tanpa transaksi: apakah dianggap penjualan nol atau data tidak tercatat? Jangan mengubah missing date menjadi nol sebelum status operasional toko diketahui.
2. `stock_available_before_sale`: pastikan apakah itu stok awal hari, stok sebelum satu order, atau snapshot lain.
3. Periode ranking/ABC: seluruh data, 30 hari terakhir, atau rentang tanggal yang dipilih owner.
4. Perkiraan 7 hari: apakah output API berupa total tujuh hari atau tujuh nilai harian? Paket ini menyediakan keduanya: `forecast_7d` total dan file harian terpisah.
5. Lead time: satu angka global atau berbeda per pemasok/produk.
6. Confidence: definisikan sebagai kualitas/kecukupan data atau hasil kalibrasi model; jangan menampilkan seolah probabilitas prediksi tanpa metode kalibrasi.

## D. Zona waktu

PRD v1.4 menyebut WIB (UTC+7), sementara contoh view menggunakan `Asia/Makassar`. Agregasi harian perlu memakai timezone yang benar-benar disepakati untuk toko. Jika WIB dipastikan, contoh SQL perlu diselaraskan menjadi `Asia/Jakarta`.
