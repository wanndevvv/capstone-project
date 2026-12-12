# Product Requirements Document (PRD)
## Aplikasi Kasir, Stok, Laporan Pendapatan, dan Katalog Publik — Frozen Food Azizah

| Informasi | Keterangan |
|---|---|
| Program | Capstone Asah 2026 (Dicoding x GoTo) |
| UMKM Mitra | Frozen Food Azizah |
| PIC UMKM | Ibu Ratna Wati (Pemilik) |
| Lokasi Gerai | Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583 |
| Zona Waktu | WIB (UTC+7) |
| Sumber | Hasil wawancara terkonfirmasi, 7 Oktober 2026 |
| Versi | 2.0 (Finalisasi Backend PostgreSQL Neon, Integrasi Penuh REST API Frontend–Backend, Fitur Kasir Hold Cart & Katalog Multi-Item WA + Freezer Belt, Modul Gen AI, serta Rancangan & Publikasi Dasbor Data Science di Streamlit Cloud) |
| Status | Disetujui & Selaras dengan Implementasi Aktual (PR #1–#42) |
| Jenis produk | Aplikasi web responsif modern untuk Desktop, Tablet, dan HP (Android/iOS) |

---

## Daftar Isi

1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Latar Belakang dan Masalah](#2-latar-belakang-dan-masalah)
3. [Tujuan dan Indikator Keberhasilan](#3-tujuan-dan-indikator-keberhasilan)
4. [Ruang Lingkup](#4-ruang-lingkup)
5. [Pengguna dan Hak Akses](#5-pengguna-dan-hak-akses)
6. [Pembagian Role Tim](#6-pembagian-role-tim)
7. [Kebutuhan Fungsional](#7-kebutuhan-fungsional)
8. [Kebutuhan Non-Fungsional](#8-kebutuhan-non-fungsional)
10. [Arsitektur dan Tech Stack](#10-arsitektur-dan-tech-stack)
11. [Desain Database](#11-desain-database)
12. [Desain API](#12-desain-api)
13. [Detail Role 1A: Frontend](#13-detail-role-1a-frontend-developer)
14. [Detail Role 1B: Backend](#14-detail-role-1b-backend-developer)
15. [Detail Role 2: Data Science Specialist](#15-detail-role-2-data-science-specialist)
16. [Detail Role 3: Gen AI Engineer](#16-detail-role-3-gen-ai-engineer)
17. [Alur Kerja dan Dependensi Antar Role](#17-alur-kerja-dan-dependensi-antar-role)
18. [Rencana Pengujian dan Acceptance Criteria](#18-rencana-pengujian-dan-acceptance-criteria)
19. [Milestone Pengerjaan](#19-milestone-pengerjaan)
20. [Risiko dan Asumsi](#20-risiko-dan-asumsi)
21. [Lampiran](#21-lampiran)

---

## 1. Ringkasan Produk

Aplikasi ini adalah sistem berbasis web yang membantu Frozen Food Azizah menjalankan penjualan harian dengan lebih rapi. Fungsinya mencakup:

- **Kasir digital**: harga muncul otomatis, total dihitung otomatis, mendukung **Simpan Pesanan Sementara (Hold Cart)** untuk antrean kasir, tombol navigasi cepat keranjang/pencarian pada layar mobile, serta cetak struk thermal 58mm/80mm & salin teks WhatsApp.
- **Manajemen produk dan stok**: pemilik dan pegawai bisa tambah atau ubah produk, harga, foto, dan stok sendiri terhubung langsung ke database PostgreSQL Neon dengan kompresi otomatis WebP, pencatatan otomatis `stock_movements` (restok, koreksi, penjualan, void), serta manajemen tahun kustom laporan.
- **Riwayat dan laporan pendapatan**: pendapatan tercatat otomatis dari transaksi, dapat dibatalkan aman (*safe void* oleh Owner dengan pengembalian stok otomatis), bisa dilihat per periode (termasuk tahun kustom) dengan ekspor Excel (`.xls`) dan CSV.
- **Panduan Pengguna Interaktif (User Guide UMKM)**: onboarding interaktif mandiri 4 langkah yang muncul otomatis sekali untuk pengguna baru serta tombol "Panduan Toko" di sidebar navigasi.
- **Katalog publik & showcase interaktif**: etalase menu modern terinspirasi Belfoods, **Etalase Freezer Berjalan** (`SushiConveyorMenu`) berisi 8 produk lintas kategori dengan pesan langsung ke WhatsApp, **Keranjang Publik Multi-Item WhatsApp** dengan tautan titik antar Google Maps, testimoni pelanggan dengan skor rating rata-rata dinamis, video hero gerai toko, serta kartu kontak interaktif Google Maps tanpa login.
- **Fitur analitik Data Science & Dasbor Streamlit (`ds-fasttrack`)**:
  - *Riset & Pemodelan (`notebooks/` di Google Colab)*: 3 pertanyaan bisnis SMART, pembersihan **2.208 transaksi** (omzet **Rp 307.377.000**; **11.917 unit**), kamus data, fitur deret waktu `shift(1)` tanpa *data leakage*, analisis klasifikasi ABC serta dampak promo/gajian/akhir pekan, dan evaluasi perbandingan **Linear Regression** vs **Random Forest Regressor** untuk prediksi restok.
  - *Ekspor Data & Integrasi Tim (`data/`, `models/`, `output/`)*: dataset bersih (`main_data.csv`), artefak model terlatih (`rf_demand_model`), serta JSON terstruktur (`products.json`, `stocks.json`, `transactions.json`, `product_insights.json`) sebagai basis pengetahuan chatbot Gen AI.
  - *Pengembangan & Publikasi Dasbor (`dashboard/dashboard.py`)*: dasbor publik Streamlit + Plotly di `azizah-frozen-food-dashboard.streamlit.app` yang menyajikan ringkasan KPI utama dan **3 tab analisis** (**Tren & ABC**, **Faktor Eksternal & Anomali**, dan **Simulasi Prediksi Restok ML**).
- **Fitur cerdas Gen AI (terintegrasi)**: asisten tanya-jawab bisnis (`AiChatModal` via `/api/v1/ai/chat` & layanan FastAPI dengan fallback database), ringkasan eksekutif laporan (`/api/v1/ai/summarize-report`), dan generator caption promosi media sosial (`PromoCaptionModal` via `/api/v1/ai/generate-caption`).

Produk diposisikan sebagai **prototipe/MVP capstone** yang opsional untuk diadopsi UMKM. Tim tidak menjanjikan implementasi penuh atau integrasi operasional.

---

## 2. Latar Belakang dan Masalah

### 2.1 Kondisi saat ini (hasil wawancara)

| Proses | Kondisi sekarang | Dampak |
|---|---|---|
| Cari harga | Buka buku atau catatan HP, atau mengandalkan ingatan | Harga keliru, terutama saat banyak item |
| Hitung belanja | Kalkulator terpisah | Langkah kerja panjang, rawan salah hitung |
| Catat stok | Manual di buku atau HP | Lupa update, stok tidak sesuai |
| Update data produk | Ubah catatan lalu kabari pegawai secara lisan | Informasi tidak seragam |
| Rekap pendapatan | Belum otomatis | Sulit tahu pendapatan harian dengan cepat |
| Info ketersediaan ke pelanggan | Pelanggan media sosial sering bertanya manual | Pemilik harus menjawab satu per satu |

### 2.2 Kejadian nyata
Terjadi **harga keliru saat transaksi**, terutama ketika melayani beberapa item sekaligus atau saat penjaga lupa harga terbaru dan tidak sempat mengecek catatan.

### 2.3 Rumusan masalah
Pemilik dan pegawai/keluarga Frozen Food Azizah membutuhkan sistem terpusat di HP Android dan iOS agar transaksi bebas salah harga, stok terpantau otomatis, pendapatan tercatat rapi, dan pelanggan bisa melihat ketersediaan produk.

---

## 3. Tujuan dan Indikator Keberhasilan

### 3.1 Tujuan produk
1. Menghilangkan kesalahan harga pada transaksi.
2. Menghapus kebutuhan kalkulator dan buku harga saat melayani pembeli.
3. Membuat stok berkurang otomatis dan akurat setelah transaksi.
4. Menyediakan laporan pendapatan per periode yang mudah dibaca.
5. Menyediakan katalog publik dengan status stok yang akurat.
6. Memastikan pengguna non-teknis bisa mulai memakai aplikasi lewat panduan yang jelas.

### 3.2 Indikator keberhasilan (KPI)

| Kode | Indikator | Target | Cara uji |
|---|---|---|---|
| KPI-01 | Ketepatan total perhitungan kasir | 100% | Uji 20 skenario transaksi, bandingkan dengan hitungan manual |
| KPI-02 | Harga keliru saat transaksi | 0 kejadian pada uji coba | Harga selalu diambil dari data produk di sistem |
| KPI-03 | Akurasi pengurangan stok | 100% sesuai jumlah dibeli | Catat stok awal, transaksi uji, cek stok akhir |
| KPI-04 | Stok tidak pernah negatif | 0 kasus | Uji transaksi melebihi stok, harus ditolak |
| KPI-05 | Kecocokan laporan pendapatan | Sama dengan hitungan manual | Bandingkan total sistem dan manual pada skenario uji |
| KPI-06 | Pemilik bisa kelola produk mandiri | Berhasil tambah produk dan ubah harga/stok tanpa bantuan tim | UAT bersama Ibu Ratna |
| KPI-07 | Pengguna baru berhasil membuka dan login dengan panduan | Selesai dalam kurang dari 5 menit | UAT dengan pegawai/keluarga |
| KPI-08 | Halaman publik terbuka dengan cepat | Konten utama muncul kurang dari 3 detik di jaringan 4G | Uji Lighthouse |

---

## 4. Ruang Lingkup

### 4.1 Termasuk (In Scope)
- Login untuk pemilik dan pegawai/keluarga, halaman kelola dibatasi.
- Kasir digital (pilih produk, kuantitas, hitung otomatis, simpan transaksi).
- Manajemen produk (tambah, ubah, nonaktifkan, foto, deskripsi, harga, stok) terhubung langsung ke REST API database PostgreSQL Neon.
- Kompresi gambar otomatis ke format WebP di sisi peramban (Canvas HTML5) untuk menghemat penyimpanan database dan mempercepat loading.
- Panduan Pengguna Interaktif (User Guide) onboarding mandiri 4 langkah yang muncul otomatis sekali untuk pengguna baru serta tombol manual "Panduan Toko" di sidebar.
- Restok dan riwayat pergerakan stok.
- Sinkronisasi stok otomatis, stok tidak boleh negatif.
- Riwayat transaksi dan ringkasan pendapatan berdasarkan rentang waktu.
- Profil usaha dan katalog publik tanpa login pelanggan (dilengkapi showcase video gerai toko & kartu kontak interaktif terintegrasi Google Maps).
- Tampilan responsif modern untuk Desktop lebar, Tablet, dan HP Android/iOS.
- Modul analitik Data Science (dasbor Streamlit terdedikasi, pola tren penjualan weekend/payday/promo, dan simulator restok machine learning Random Forest).
- Modul Gen AI sebagai tahap lanjutan setelah data transaksi dasar terkumpul.

### 4.2 Tidak termasuk (Out of Scope)
- Pembayaran online atau payment gateway.
- Pemesanan dan checkout langsung oleh pelanggan di katalog publik (katalog hanya informasi dan pemesanan via direct chat WhatsApp).
- Akun pelanggan dan pengumpulan data pribadi pelanggan.
- Aplikasi native Android/iOS (store publish).
- Panduan PWA terpisah (ditiadakan demi kesederhanaan dan kepraktisan akses web langsung).
- Integrasi otomatis dengan pemasok, ekspedisi, atau marketplace.
- Mode offline penuh.

---

## 5. Pengguna dan Hak Akses

### 5.1 Peran pengguna di aplikasi

| Peran | Siapa | Akses |
|---|---|---|
| **Pemilik (owner)** | Ibu Ratna Wati | Semua fitur: kasir, produk, stok, laporan, kelola pegawai, profil usaha, analitik, AI |
| **Pegawai (staff)** | Pegawai/anggota keluarga | Kasir, lihat produk dan stok, restok (opsional sesuai pengaturan), riwayat transaksi sendiri. Tidak bisa hapus data, kelola pengguna, atau ubah profil usaha |
| **Pelanggan (publik)** | Warga sekitar dan pembeli online | Halaman katalog publik, showcase video toko, dan kontak lokasi via Google Maps & WhatsApp. Tanpa login, tanpa data pribadi |

### 5.2 Matriks hak akses

| Fitur | Owner | Staff | Publik |
|---|:--:|:--:|:--:|
| Lihat katalog publik | ✅ | ✅ | ✅ |
| Lihat panduan membuka aplikasi | ✅ | ✅ | ✅ |
| Login | ✅ | ✅ | ❌ |
| Kasir | ✅ | ✅ | ❌ |
| Lihat daftar produk (admin) | ✅ | ✅ | ❌ |
| Tambah/ubah/nonaktifkan produk | ✅ | ⚙️ (diatur owner) | ❌ |
| Ubah harga | ✅ | ❌ | ❌ |
| Restok / penyesuaian stok | ✅ | ✅ (restok), ❌ (koreksi) | ❌ |
| Riwayat transaksi | ✅ (semua) | ✅ (milik sendiri) | ❌ |
| Batalkan (void) transaksi | ✅ | ❌ | ❌ |
| Laporan pendapatan | ✅ | ❌ | ❌ |
| Kelola pengguna | ✅ | ❌ | ❌ |
| Profil usaha | ✅ | ❌ | ❌ |
| Analitik dan AI | ✅ | ❌ | ❌ |

---

## 6. Pembagian Role Tim

Proyek dikerjakan oleh tiga role utama. Role pertama dibagi dua sub-role.

| No | Role | Fokus utama | Output utama |
|---|---|---|---|
| 1A | **Fullstack Web: Frontend** | Antarmuka React + Tailwind, PWA, panduan onboarding | Aplikasi web responsif (kasir, admin, katalog, panduan) |
| 1B | **Fullstack Web: Backend** | REST API Express, database, auth, logika transaksi dan stok | API, skema database, migrasi, seeding, dokumentasi API |
| 2 | **Data Science Specialist** | Analisis data penjualan, produk terlaris, saran restok, peramalan sederhana | Pipeline analitik, model baseline, tabel hasil analitik, laporan insight |
| 3 | **Gen AI Engineer** | Ringkasan laporan bahasa natural, asisten tanya-jawab, generator caption/deskripsi | Layanan AI di backend, prompt, guardrail, evaluasi |

### 6.1 Prinsip kerja antar role
- Backend adalah satu-satunya pintu data. Data Science dan Gen AI **tidak** mengakses database produksi sembarangan, hanya lewat view/tabel yang disepakati atau endpoint API.
- Kontrak API (OpenAPI/Swagger) disepakati dulu sebelum Frontend dan Backend jalan paralel.
- Fitur AI bersifat **bantuan keputusan**, bukan pengambil keputusan. Hasilnya selalu bisa diabaikan pemilik.

---

## 7. Kebutuhan Fungsional

Prioritas: **P0** = wajib MVP, **P1** = penting, **P2** = tahap lanjutan.

### 7.1 Autentikasi dan Pengguna

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-AUTH-01 | Login memakai username/email dan password | P0 |
| FR-AUTH-02 | Password disimpan terenkripsi (hash), sesi memakai JWT | P0 |
| FR-AUTH-03 | Logout dan sesi kedaluwarsa otomatis | P0 |
| FR-AUTH-04 | Owner bisa menambah, menonaktifkan, dan reset password pegawai | P0 |
| FR-AUTH-05 | Halaman kelola tidak bisa dibuka tanpa login (redirect ke login) | P0 |
| FR-AUTH-06 | Pembatasan akses berdasarkan role (owner/staff) | P0 |
| FR-AUTH-07 | Pengaturan akun mandiri terpisah (profil kasir/owner, ubah kata sandi, preferensi printer struk thermal 58mm/80mm, auto-print & kirim via WhatsApp) | P0 |

### 7.2 Kasir Digital

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-POS-01 | Tampilkan daftar produk aktif beserta harga, dengan pencarian dan filter kategori | P0 |
| FR-POS-02 | Tambah produk ke keranjang, atur kuantitas (+/-), hapus item | P0 |
| FR-POS-03 | Subtotal dan total dihitung otomatis | P0 |
| FR-POS-04 | Harga diambil dari data produk di server, bukan dari input manual di kasir | P0 |
| FR-POS-05 | Tolak jumlah yang melebihi stok, tampilkan pesan jelas | P0 |
| FR-POS-06 | Pilih metode bayar (tunai/transfer/QRIS manual), input uang diterima, hitung kembalian | P1 |
| FR-POS-07 | Simpan transaksi, stok berkurang dalam satu proses atomik | P0 |
| FR-POS-08 | Tampilkan struk ringkas setelah transaksi (bisa dibagikan sebagai gambar/teks) | P1 |
| FR-POS-09 | Keranjang dan data kasir tidak hilang saat halaman tidak sengaja ter-refresh (penyimpanan lokal persisten localStorage) | P0 |
| FR-POS-10 | Catatan transaksi opsional (mis. nama pembeli kampung, tanpa data sensitif) | P2 |
| FR-POS-11 | **Simpan Pesanan Sementara / Hold Cart (Antrean Kasir)**: menahan keranjang pembeli yang masih memilih barang agar kasir dapat melayani pembeli berikutnya, lalu melanjutkan (*resume*) keranjang tersebut tanpa kehilangan item | P1 |
| FR-POS-12 | Tombol akses cepat gulir ke Keranjang & kembali ke Pencarian Produk khusus pada tampilan layar mobile/tablet | P1 |

### 7.3 Manajemen Produk dan Stok

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-PRD-01 | Tambah produk: nama, kategori, harga jual, deskripsi, foto, stok awal, satuan | P0 |
| FR-PRD-02 | Ubah data produk, perubahan harga tercatat di riwayat | P0 |
| FR-PRD-03 | Nonaktifkan produk (tidak dihapus permanen agar riwayat transaksi aman) | P0 |
| FR-PRD-04 | Upload foto produk dilengkapi fitur cropping & zoom canvas proporsional (ImageCropperModal 4:3 / 1:1) | P0 |
| FR-PRD-05 | Restok: tambah stok dengan jumlah, harga beli (opsional), dan catatan | P0 |
| FR-PRD-06 | Riwayat pergerakan stok (masuk, keluar, koreksi, batal) | P0 |
| FR-PRD-07 | Koreksi stok manual dengan alasan (hanya owner) | P1 |
| FR-PRD-08 | Ambang stok minimum dan penanda "stok menipis" | P1 |
| FR-PRD-09 | Stok tidak boleh negatif (validasi di aplikasi dan database) | P0 |
| FR-PRD-10 | Kelola kategori produk | P1 |
| FR-PRD-11 | Kompresi otomatis foto produk ke format WebP (`image/webp`) di sisi klien berbasis Canvas HTML5 (max width 600px, kualitas 82%) untuk menghemat kapasitas database PostgreSQL hingga 70-85% dan mempercepat pemuatan etalase | P0 |
| FR-PRD-12 | Integrasi REST API Produk & Kategori langsung ke database PostgreSQL (Neon) via Express + Prisma ORM (`/api/v1/products` dan `/api/v1/categories`), dengan penghapusan total data dummy tiruan | P0 |

### 7.4 Riwayat dan Laporan Penjualan

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-RPT-01 | Daftar riwayat transaksi dengan filter tanggal dan pencarian | P0 |
| FR-RPT-02 | Detail transaksi (item, harga saat itu, jumlah, total, kasir) | P0 |
| FR-RPT-03 | Ringkasan pendapatan harian, mingguan, bulanan, dan rentang kustom | P0 |
| FR-RPT-04 | Grafik tren pendapatan | P1 |
| FR-RPT-05 | Daftar produk terlaris pada periode tertentu | P1 |
| FR-RPT-06 | Batalkan (void) transaksi oleh owner, stok dikembalikan, tercatat di log | P1 |
| FR-RPT-07 | Ekspor laporan ke CSV dan Spreadsheet Excel (.xls) resmi dengan kop toko, pewarnaan badge, dan ringkasan metrik | P0 |
| FR-RPT-09 | Filter rekapitulasi omset multi-dimensi kompak (3 dropdown: rentang hari, metode pembayaran, dan petugas kasir) | P0 |
| FR-RPT-08 | Catatan peringatan: laporan hanya seakurat transaksi yang dimasukkan ke sistem | P0 |

### 7.5 Profil Usaha dan Katalog Publik

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-PUB-01 | Halaman profil usaha: nama, deskripsi, alamat/lokasi, jam buka, kontak WhatsApp, link media sosial | P0 |
| FR-PUB-02 | Katalog produk: foto, nama, harga, deskripsi, label **Tersedia** atau **Habis** | P0 |
| FR-PUB-03 | Status stok sinkron otomatis dengan stok sistem | P0 |
| FR-PUB-04 | Pencarian dan filter kategori di katalog | P1 |
| FR-PUB-05 | Tombol "Tanya via WhatsApp" dengan pesan otomatis berisi nama produk | P1 |
| FR-PUB-06 | Tanpa login pelanggan dan tanpa pengumpulan data pribadi | P0 |
| FR-PUB-07 | Link katalog bisa dibagikan ke media sosial dengan preview (judul, gambar) | P1 |
| FR-PUB-08 | Produk nonaktif tidak tampil di katalog | P0 |
| FR-PUB-09 | Jumlah stok pasti tidak ditampilkan ke publik (hanya Tersedia/Habis, opsional "Sisa sedikit") | P1 |
| FR-PUB-10 | Seksi Profil Usaha "Tentang Kami" (profil pemilik Ibu Ratna Wati, sejarah UMKM di Lupak Dalam RT 05, dan 3 komitmen mutu toko) | P0 |
| FR-PUB-11 | Hero section video toko UMKM looping edge-to-edge dengan navbar frosted glass transparan terapung di dalam hero | P0 |
| FR-PUB-12 | Kolom kanan Seksi Tentang Kami memuat Testimoni Pelanggan Setia menggunakan Infinite Vertical Slider (`testimonials-6`) berbasis Radix UI Avatar dengan tinggi penuh responsif dan skor rating rata-rata dinamis dari data ulasan aktual | P0 |
| FR-PUB-13 | Desain badge status stok alami non-AI (kapsul putih bersih, titik status kontras, bebas neon pastel artifisial) | P0 |
| FR-PUB-14 | Halaman masuk (login) bersih tanpa navbar publik, dilengkapi logo resmi Toko Frozen Food Azizah dan tombol kembali ke beranda | P0 |
| FR-PUB-15 | Hero section responsif adaptif mobile & tablet: video toko UMKM tampil utuh (`object-contain md:object-cover`) dengan ambient backdrop sehingga fasad toko tidak terpotong | P0 |
| FR-PUB-16 | Panduan 3 Langkah Memesan dengan tata letak proporsional seimbang penuh (kiri, kanan, atas, bawah) tanpa ruang kosong canggung | P0 |
| FR-PUB-17 | **Keranjang Publik Multi-Item WhatsApp & Peta Pengiriman**: pelanggan dapat memilih beberapa produk sekaligus, mengisi nama serta catatan/alamat pengiriman (dilengkapi tautan Google Maps titik antar otomatis), lalu mengirim daftar pesanan terformat ke WhatsApp toko | P1 |
| FR-PUB-18 | **Etalase Freezer Berjalan (`SushiConveyorMenu`)**: komponen interaktif 8 produk perwakilan lintas kategori dari database dengan fitur putar/jeda, detail menu, dan tombol pesan langsung ke WhatsApp | P1 |
| FR-PUB-19 | Sinkronisasi penuh seluruh halaman `/api/v1/public/products` (`limit=100` multi-halaman) dan tampilan seluruh produk kategori saat filter kategori spesifik dipilih tanpa pemotongan | P0 |

### 7.6 Fitur Analitik (Data Science, tahap lanjutan)

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-DS-01 | Peringkat produk terlaris (berdasarkan jumlah dan pendapatan) | P1 |
| FR-DS-02 | Klasifikasi produk ABC (kontribusi pendapatan) | P2 |
| FR-DS-03 | Saran restok per produk (jumlah dan perkiraan kapan habis) | P2 |
| FR-DS-04 | Perkiraan penjualan 7 hari ke depan per produk (baseline) | P2 |
| FR-DS-05 | Pola jam dan hari ramai | P2 |
| FR-DS-06 | Deteksi anomali sederhana (mis. transaksi atau penurunan stok tidak wajar) | P2 |
| FR-DS-07 | Tampilkan hasil di dashboard owner beserta tanggal pembaruan dan tingkat keyakinan | P2 |
| FR-DS-08 | Tautan Dasbor Eksternal Streamlit di header halaman Laporan (`https://azizah-frozen-food-dashboard.streamlit.app` / lokal `http://localhost:8501`) yang menyajikan ringkasan KPI dan 3 tab analisis (**Tren & ABC**, **Faktor Eksternal & Anomali**, **Simulasi Prediksi Restok ML**) | P0 |
| FR-DS-09 | Integrasi temuan analitik riset historis (**2.208 transaksi**, omzet **Rp 307.377.000**, **11.917 unit**) langsung pada kartu Tren Penjualan: *Weekend Boost (+29.88%)*, *Payday Effect (+13.32%)*, dan *Promo Impact (+32.55%)* | P0 |
| FR-DS-10 | Simulator Prediksi Kebutuhan Restok Harian berbasis Machine Learning *Random Forest Regressor* (dibandingkan dengan *Linear Regression*, fitur `shift(1)` bebas *data leakage*, MAE: 2.14 unit, R²: 0.356) dengan notifikasi peringatan restok otomatis | P0 |
| FR-DS-11 | Ekspor artefak JSON terstruktur (`products.json`, `stocks.json`, `transactions.json`, `product_insights.json`) serta dataset bersih `main_data.csv` dan model `rf_demand_model` untuk integrasi basis pengetahuan chatbot tim Gen AI dan backend | P1 |

### 7.7 Fitur Gen AI (tahap lanjutan)

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-AI-01 | Ringkasan laporan penjualan dalam bahasa Indonesia sederhana (`/api/v1/ai/summarize-report`) | P1 |
| FR-AI-02 | Asisten tanya-jawab data bisnis interaktif (`AiChatModal` via `/api/v1/ai/chat` + layanan FastAPI `generative-ai-service` & fallback database) | P1 |
| FR-AI-03 | Generator deskripsi produk dari nama dan kategori | P2 |
| FR-AI-04 | Generator draf caption promosi untuk media sosial (`PromoCaptionModal` via `/api/v1/ai/generate-caption`) | P1 |
| FR-AI-05 | Penjelasan hasil saran restok dalam bahasa natural berbasis `product_insights.json` | P2 |
| FR-AI-06 | Setiap hasil AI diberi label "dibuat oleh AI" dan bisa diedit sebelum dipakai | P1 |
| FR-AI-07 | Batas penggunaan harian dan pencatatan log permintaan AI (`ai_request_logs`) | P1 |

### 7.8 Dukungan Mode Gelap & Personalisasi Tema (Dark Mode System)

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-DRK-01 | Dukungan 3 mode tema fleksibel: Otomatis Sistem (`system`), Terang (`light`), dan Gelap (`dark`) | P0 |
| FR-DRK-02 | Komponen pengatur tema kapsul 3 ikon (`ThemeToggle`) sesuai acuan desain: Label "Tema" di kiri, kapsul tombol Monitor (Sistem), Sun (Terang), dan Moon (Gelap) dengan lingkaran aktif di sisi kanan | P0 |
| FR-DRK-03 | Penempatan switcher tema dashboard berdampingan dengan kartu profil akun dan tombol keluar di footer Sidebar serta TopBar | P0 |
| FR-DRK-04 | Persistensi preferensi tema di penyimpanan lokal peramban (`localStorage: 'theme_preference'`) dan sinkronisasi otomatis dengan media query OS `prefers-color-scheme` | P0 |
| FR-DRK-05 | Skrip anti-flicker pre-hydration inline di `index.html` untuk mencegah kedipan layar putih (*flash of white*) saat peramban dimuat ulang | P0 |
| FR-DRK-06 | Kontras warna teks dan latar belakang terstandarisasi WCAG di mode gelap (`dark:bg-slate-900`, `dark:bg-slate-950`, `dark:text-white`, `dark:text-slate-200`) serta foto produk tetap jernih & tajam | P0 |
| FR-DRK-07 | Dukungan mode gelap menyeluruh pada semua modul: Beranda & Katalog, POS Kasir, Manajemen Produk & Stok, Riwayat Transaksi, Laporan Bisnis, Form Masuk (Login), serta seluruh jendela dialog (Modal) | P0 |

### 7.9 Panduan Pengguna Interaktif (Interactive User Guide Modal)

| ID | Kebutuhan | Prioritas |
|---|---|:--:|
| FR-GDE-01 | Modal onboarding interaktif muncul otomatis sekali saja untuk pengguna baru (Owner & Kasir) saat pertama kali login ke dashboard (`localStorage: 'frozen_food_azizah_guide_seen_{role}'`) | P0 |
| FR-GDE-02 | Tombol akses cepat "Panduan Toko" di Sidebar navigasi untuk membuka kembali panduan kapan saja | P0 |
| FR-GDE-03 | Alur navigasi ringkas step-by-step (Langkah 1 s/d 4) dengan indikator titik progress, tombol *Sebelumnya*, *Selanjutnya*, *Lewati*, dan *Selesai & Tutup* | P0 |
| FR-GDE-04 | Konten panduan dinamis sesuai peran (Kasir: POS Keranjang, Pembayaran & Kembalian, Cetak Struk, Potong Stok; Owner: Laba Bersih, Produk & WebP, Riset Data Science, AI & Ekspor) | P0 |

## 8. Kebutuhan Non-Fungsional

| Kategori | Kebutuhan |
|---|---|
| **Kompatibilitas** | Chrome Android (2 versi terakhir), Safari iOS 15+. Layout responsif mobile-first mulai 320px |
| **Performa** | Halaman kasir siap dipakai kurang dari 3 detik di 4G. Respons API rata-rata kurang dari 500 ms |
| **Keamanan** | Hash password (bcrypt), JWT dengan masa berlaku, validasi input di server, rate limiting login, CORS terbatas, HTTPS, proteksi SQL injection (ORM dan parameterized query), sanitasi upload file |
| **Privasi** | Katalog publik tanpa login dan tanpa data pribadi pelanggan. Tidak menyimpan data sensitif pelanggan |
| **Integritas data** | Transaksi dan pengurangan stok atomik (database transaction), constraint stok >= 0, harga di item transaksi disimpan sebagai snapshot |
| **Ketersediaan** | Target 99% selama masa uji, backup database terjadwal |
| **Usability** | Tombol besar (minimal 44px), alur kasir maksimal 3 ketukan untuk menambah item, bahasa Indonesia sederhana |
| **Aksesibilitas** | Kontras warna memadai, label form jelas, tidak mengandalkan warna saja |
| **Maintainability** | Kode modular, ESLint dan Prettier, dokumentasi API, README, variabel lingkungan (`.env`) |
| **Observability** | Log error terstruktur, log audit untuk perubahan harga, koreksi stok, dan void transaksi |
| **Zona waktu** | Waktu disimpan UTC, ditampilkan WIB/WITA sesuai pengaturan (Banjarmasin: WITA) |
| **Mata uang** | Rupiah, disimpan sebagai integer (tanpa desimal) untuk menghindari kesalahan pembulatan |

---

## 10. Arsitektur dan Tech Stack

### 10.1 Gambaran arsitektur

```
┌──────────────────────────────────────────────┐
│  HP Android / iOS (Browser / PWA)            │
│  React JS + Tailwind CSS                     │
└───────────────────┬──────────────────────────┘
                    │ HTTPS (REST JSON)
┌───────────────────▼──────────────────────────┐
│  Backend: Node.js + Express                  │
│  Auth, Produk, Stok, Transaksi, Laporan,     │
│  Katalog Publik, Profil & Peta, AI Gateway   │
└───────┬───────────────┬──────────────┬───────┘
        │               │              │
┌───────▼──────┐ ┌──────▼───────┐ ┌────▼──────────────┐
│ PostgreSQL   │ │ Penyimpanan  │ │ Layanan Analitik  │
│ (database    │ │ foto produk  │ │ (Python, Data     │
│ utama)       │ │ (Cloudinary/ │ │ Science) + LLM API│
│              │ │ S3-compatible)│ │ (Gen AI)          │
└──────────────┘ └──────────────┘ └───────────────────┘
```

### 10.2 Tech stack

| Lapisan | Teknologi | Alasan singkat |
|---|---|---|
| Frontend | **React JS** (Vite) | Cepat dibangun dan performa tinggi |
| Styling | **Tailwind CSS v4** | Cepat membuat UI modern responsif |
| Routing | React Router v7 | Navigasi antar halaman |
| State & data fetching | Context API (Mock Prototype) / TanStack Query (fase integrasi backend) | Sinkronisasi data dan otentikasi role |
| Form & validasi | Input terstandarisasi + formatters | Validasi input rapi |
| Peta & Lokasi | Google Maps Embed API | Peta lokasi gerai toko interaktif |
| Background FX | 21st.dev Interactive Grid | Efek grid dinamis responsif kursor |
| Ikon | Lucide React | Ikonografi modern dan konsisten |
| Backend | **Node.js + Express** (port 3000) | Sesuai ketentuan tim, mendukung payload 15MB untuk foto WebP |
| ORM | Prisma ORM | Skema dan migrasi terstruktur |
| Database | **PostgreSQL (Neon Cloud Database)** | Transaksi ACID, constraint kuat, cocok untuk data keuangan sederhana |
| Auth | JWT + bcrypt | Autentikasi terstandarisasi role Owner & Staff |
| Validasi API | Joi | Validasi input skema |
| Upload & Kompresi | Canvas HTML5 Client-side WebP (`image/webp` max 600px, 82% quality) | Foto produk ringan di database (hemat 70-85% ruang) |
| Keamanan | helmet, cors | Praktik dasar keamanan header dan lintas-domain |
| Dokumentasi API | Swagger (OpenAPI 3.0 via `swagger-ui-express`) | Kontrak resmi di `/api-docs` untuk tim Frontend, DS, dan Gen AI |
| Layanan analitik | **Streamlit** (port 8501) + Plotly Express + scikit-learn (`RandomForestRegressor`) | Dasbor interaktif dan simulator prediksi restok (Problem 3) |
| Gen AI | LLM API (mis. Claude atau Gemini) via backend | Ringkasan dan tanya-jawab |
| Testing | Vitest + React Testing Library (FE), Jest + Supertest (BE), pytest (DS) | Pengujian per lapisan |
| Deploy | Frontend: Vercel/Netlify. Backend + DB: Railway/Render/VPS | Mudah dan murah untuk MVP |
| Repo & CI | GitHub + GitHub Actions | Lint dan test otomatis |

> **Catatan:** pilihan PostgreSQL, Prisma, dan platform deploy adalah usulan. Tim boleh menyesuaikan selama konsisten dan disepakati bersama.

### 10.3 Struktur repositori (aktual saat ini)

```
capstone-project/
├── frontend/                   # React + Vite + Tailwind v4 (Role 1A)
├── backend/                    # Node.js + Express + Prisma ORM + PostgreSQL Neon (Role 1B)
├── ds-service/                 # Riset & Dasbor Streamlit DS (`notebooks/`, `data/`, `models/`, `output/`, `dashboard/dashboard.py`) (Role 2)
├── data-science/               # Skrip & artefak pendukung analitik data science (Role 2)
├── generative-ai-service/      # Layanan Python FastAPI LLM + Function Calling (Role 3)
├── docs/
│   ├── PRD_Frozen_Food_Azizah.md
│   └── openapi.yaml
├── postman/                    # Koleksi uji API Postman
├── requirements.txt            # Dependensi Python terkunci untuk Streamlit Cloud
└── package.json                # Konfigurasi skrip root proyek
```

---

## 11. Desain Database

### 11.1 Prinsip desain
1. **Harga di transaksi disimpan sebagai snapshot** (`unit_price`), supaya perubahan harga produk tidak mengubah riwayat.
2. **Produk tidak dihapus permanen**, hanya dinonaktifkan (`is_active`).
3. **Stok punya dua lapis pengaman**: logika di backend dan `CHECK (stock >= 0)` di database.
4. **Semua perubahan stok dicatat** di `stock_movements` sebagai jejak audit.
5. **Uang disimpan sebagai integer** (rupiah).
6. **Data hasil Data Science dan AI dipisah** dari data transaksional agar tidak mengganggu operasional.

### 11.2 ERD

```mermaid
erDiagram
    USERS ||--o{ TRANSACTIONS : "melayani"
    USERS ||--o{ STOCK_MOVEMENTS : "mencatat"
    USERS ||--o{ AUDIT_LOGS : "melakukan"
    USERS ||--o{ USER_GUIDE_PROGRESS : "memiliki"
    CATEGORIES ||--o{ PRODUCTS : "mengelompokkan"
    PRODUCTS ||--o{ TRANSACTION_ITEMS : "terjual dalam"
    PRODUCTS ||--o{ STOCK_MOVEMENTS : "mengalami"
    PRODUCTS ||--o{ PRICE_HISTORY : "memiliki"
    PRODUCTS ||--o{ PRODUCT_INSIGHTS : "dianalisis"
    TRANSACTIONS ||--|{ TRANSACTION_ITEMS : "berisi"
    USERS ||--o{ AI_REQUEST_LOGS : "meminta"

    USERS {
        uuid id PK
        string name
        string username UK
        string password_hash
        enum role "OWNER, STAFF"
        boolean is_active
        timestamp created_at
    }
    CATEGORIES {
        uuid id PK
        string name UK
    }
    PRODUCTS {
        uuid id PK
        uuid category_id FK
        string name
        string description
        string image_url
        int price
        int stock
        int min_stock
        string unit
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    PRICE_HISTORY {
        uuid id PK
        uuid product_id FK
        int old_price
        int new_price
        uuid changed_by FK
        timestamp changed_at
    }
    TRANSACTIONS {
        uuid id PK
        string invoice_no UK
        uuid cashier_id FK
        int total_amount
        int amount_paid
        int change_amount
        enum payment_method "CASH, TRANSFER, QRIS"
        enum status "COMPLETED, VOID"
        string note
        timestamp created_at
        timestamp voided_at
        uuid voided_by FK
    }
    TRANSACTION_ITEMS {
        uuid id PK
        uuid transaction_id FK
        uuid product_id FK
        string product_name
        int unit_price
        int quantity
        int subtotal
    }
    STOCK_MOVEMENTS {
        uuid id PK
        uuid product_id FK
        enum type "RESTOCK, SALE, VOID_RETURN, ADJUSTMENT"
        int quantity_change
        int stock_before
        int stock_after
        int purchase_price
        string reference_id
        string note
        uuid created_by FK
        timestamp created_at
    }
    STORE_PROFILE {
        int id PK
        string name
        string description
        string address
        string whatsapp
        string opening_hours
        string instagram_url
        string logo_url
        timestamp updated_at
    }
    USER_GUIDE_PROGRESS {
        uuid id PK
        uuid user_id FK
        string guide_key
        boolean completed
        timestamp updated_at
    }
    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        string action
        string entity
        string entity_id
        json detail
        timestamp created_at
    }
    PRODUCT_INSIGHTS {
        uuid id PK
        uuid product_id FK
        date period_start
        date period_end
        int units_sold
        int revenue
        int rank_by_units
        int rank_by_revenue
        string abc_class
        float avg_daily_sales
        float avg_daily_sales_14d
        int forecast_7d
        int suggested_restock_qty
        int days_until_stockout
        int data_points
        string data_source_type
        string confidence_level
        string method
        timestamp generated_at
    }
    AI_REQUEST_LOGS {
        uuid id PK
        uuid user_id FK
        string feature
        string prompt_summary
        string model
        int input_tokens
        int output_tokens
        string status
        timestamp created_at
    }
```

### 11.3 Kamus tabel

| Tabel | Fungsi | Pemilik data |
|---|---|---|
| `users` | Akun owner dan staff | Backend |
| `categories` | Kategori produk (sosis, nugget, dll.) | Backend |
| `products` | Data produk, harga, stok saat ini | Backend |
| `price_history` | Riwayat perubahan harga | Backend |
| `transactions` | Header transaksi penjualan | Backend |
| `transaction_items` | Item per transaksi (snapshot nama dan harga) | Backend |
| `stock_movements` | Jejak semua perubahan stok | Backend |
| `store_profile` | Profil usaha untuk halaman publik (satu baris) | Backend |
| `user_guide_progress` | Status tur panduan per pengguna | Backend / Frontend |
| `audit_logs` | Log aksi penting (ubah harga, void, koreksi stok) | Backend |
| `product_insights` | Hasil analitik per produk per periode | **Data Science** |
| `ai_request_logs` | Log pemakaian fitur Gen AI | **Gen AI** |

### 11.4 Skema SQL (PostgreSQL)

```sql
-- ENUM
CREATE TYPE user_role AS ENUM ('OWNER', 'STAFF');
CREATE TYPE payment_method AS ENUM ('CASH', 'TRANSFER', 'QRIS');
CREATE TYPE transaction_status AS ENUM ('COMPLETED', 'VOID');
CREATE TYPE movement_type AS ENUM ('RESTOCK', 'SALE', 'VOID_RETURN', 'ADJUSTMENT');

-- USERS
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'STAFF',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CATEGORIES
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(80) NOT NULL UNIQUE
);

-- PRODUCTS
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  image_url TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INTEGER NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
  unit VARCHAR(20) NOT NULL DEFAULT 'pcs',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_products_active ON products(is_active);
CREATE INDEX idx_products_category ON products(category_id);

-- PRICE HISTORY
CREATE TABLE price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  old_price INTEGER NOT NULL,
  new_price INTEGER NOT NULL,
  changed_by UUID REFERENCES users(id),
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TRANSACTIONS
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no VARCHAR(30) NOT NULL UNIQUE,
  cashier_id UUID NOT NULL REFERENCES users(id),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  amount_paid INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  change_amount INTEGER NOT NULL DEFAULT 0 CHECK (change_amount >= 0),
  payment_method payment_method NOT NULL DEFAULT 'CASH',
  status transaction_status NOT NULL DEFAULT 'COMPLETED',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  voided_at TIMESTAMPTZ,
  voided_by UUID REFERENCES users(id)
);
CREATE INDEX idx_transactions_created ON transactions(created_at);
CREATE INDEX idx_transactions_status ON transactions(status);

-- TRANSACTION ITEMS
CREATE TABLE transaction_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name VARCHAR(120) NOT NULL,   -- snapshot
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0), -- snapshot
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0)
);
CREATE INDEX idx_items_transaction ON transaction_items(transaction_id);
CREATE INDEX idx_items_product ON transaction_items(product_id);

-- STOCK MOVEMENTS
CREATE TABLE stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id),
  type movement_type NOT NULL,
  quantity_change INTEGER NOT NULL,
  stock_before INTEGER NOT NULL,
  stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
  purchase_price INTEGER,
  reference_id UUID,
  note TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_movements_product ON stock_movements(product_id, created_at);

-- STORE PROFILE (satu baris)
CREATE TABLE store_profile (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name VARCHAR(120) NOT NULL,
  description TEXT,
  address TEXT,
  whatsapp VARCHAR(20),
  opening_hours TEXT,
  instagram_url TEXT,
  logo_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- GUIDE PROGRESS
CREATE TABLE user_guide_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  guide_key VARCHAR(50) NOT NULL,  -- mis. 'first_tour', 'checklist_first_product'
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, guide_key)
);

-- AUDIT LOGS
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(50) NOT NULL,   -- PRICE_CHANGE, VOID_TX, STOCK_ADJUST, ...
  entity VARCHAR(50) NOT NULL,
  entity_id VARCHAR(60),
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- HASIL DATA SCIENCE
CREATE TABLE product_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  units_sold INTEGER,
  revenue INTEGER,
  rank_by_units INTEGER,
  rank_by_revenue INTEGER,
  abc_class CHAR(1),
  avg_daily_sales NUMERIC(10,2),
  avg_daily_sales_14d NUMERIC(10,2),
  forecast_7d INTEGER,
  suggested_restock_qty INTEGER,
  days_until_stockout INTEGER,
  data_points INTEGER,
  data_source_type VARCHAR(30),   -- mis. 'LIVE', 'SYNTHETIC'
  confidence_level VARCHAR(30),   -- mis. 'HIGH', 'MEDIUM', 'LOW'
  method VARCHAR(50),             -- mis. 'moving_average_7d'
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, period_start, period_end, method)
);

-- LOG GEN AI
CREATE TABLE ai_request_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  feature VARCHAR(50) NOT NULL,   -- SUMMARY, QA, DESCRIPTION, CAPTION
  prompt_summary TEXT,
  model VARCHAR(60),
  input_tokens INTEGER,
  output_tokens INTEGER,
  status VARCHAR(20) NOT NULL,    -- SUCCESS, FAILED, BLOCKED
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 11.5 View untuk Data Science dan Gen AI

Role analitik dan AI **tidak membaca tabel mentah**, tetapi lewat view resmi bertimezone **WITA (`Asia/Makassar`)** (tersimpan di `backend/prisma/views_ds_wita.sql`) agar aman dan stabil.

```sql
-- 1. Penjualan harian per produk (hanya transaksi COMPLETED, agregasi tanggal WITA)
CREATE VIEW v_daily_product_sales AS
SELECT
  DATE(t.created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  ti.product_id,
  ti.product_name,
  SUM(ti.quantity)::INTEGER AS units_sold,
  SUM(ti.subtotal)::INTEGER AS revenue
FROM transactions t
JOIN transaction_items ti ON ti.transaction_id = t.id
WHERE t.status = 'COMPLETED'
GROUP BY 1, 2, 3;

-- 2. Ringkasan transaksi harian (hanya transaksi COMPLETED, agregasi tanggal WITA)
CREATE VIEW v_daily_summary AS
SELECT
  DATE(created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  COUNT(*)::INTEGER AS total_transactions,
  SUM(total_amount)::INTEGER AS total_revenue
FROM transactions
WHERE status = 'COMPLETED'
GROUP BY 1;

-- 3. Detail item transaksi untuk analisis jam ramai & market basket (WITA)
CREATE VIEW v_transaction_item_analytics AS
SELECT
  t.id AS transaction_id,
  t.invoice_no,
  t.created_at,
  (t.created_at AT TIME ZONE 'Asia/Makassar') AS created_at_wita,
  DATE(t.created_at AT TIME ZONE 'Asia/Makassar') AS sale_date,
  EXTRACT(HOUR FROM (t.created_at AT TIME ZONE 'Asia/Makassar'))::INTEGER AS sale_hour_wita,
  ti.product_id,
  ti.product_name,
  ti.unit_price,
  ti.quantity,
  ti.subtotal
FROM transactions t
JOIN transaction_items ti ON ti.transaction_id = t.id
WHERE t.status = 'COMPLETED';

-- 4. Snapshot stok produk terkini (untuk perhitungan days_until_stockout & restok)
CREATE VIEW v_product_stock_snapshot AS
SELECT
  p.id AS product_id,
  p.name AS product_name,
  c.name AS category_name,
  p.price,
  p.stock AS current_stock,
  p.min_stock,
  p.unit,
  p.is_active,
  p.updated_at
FROM products p
LEFT JOIN categories c ON c.id = p.category_id;
```

> Akun database khusus (`analytics_ro`) dibuat **read-only** dan hanya boleh `SELECT` pada view di atas, plus `INSERT/UPDATE` ke `product_insights`.

### 11.6 Aturan logika transaksi (penting)

Proses "simpan transaksi" harus berjalan dalam **satu database transaction**:

1. Mulai transaksi database.
2. Ambil produk yang dibeli dengan `SELECT ... FOR UPDATE` (kunci baris agar dua kasir tidak menjual stok yang sama).
3. Validasi: produk aktif, `stock >= quantity` untuk semua item.
4. Hitung ulang harga dari tabel `products` (abaikan harga dari klien).
5. Buat `transactions` dan `transaction_items` (snapshot nama dan harga).
6. Kurangi `products.stock`, catat `stock_movements` bertipe `SALE`.
7. `COMMIT`. Jika ada yang gagal, `ROLLBACK` dan tidak ada yang berubah.

Void transaksi: kebalikan prosesnya (stok dikembalikan, movement `VOID_RETURN`, status `VOID`, tercatat di `audit_logs`).

---

## 12. Desain API

Base URL: `/api/v1`. Format: JSON. Auth: `Authorization: Bearer <token>` kecuali endpoint publik.

### 12.1 Auth dan Pengguna

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/auth/login` | Publik | Login, mengembalikan token JWT dan profil user |
| GET | `/auth/me` | Login | Data pengguna aktif berdasarkan JWT |
| POST / PUT | `/auth/change-password` | Login | Ubah kata sandi mandiri (Owner / Kasir) |
| GET | `/users` | Owner | Daftar pengguna & kasir |
| POST | `/users` | Owner | Tambah pegawai / kasir |
| PUT / PATCH | `/users/:id` | Owner | Ubah data atau aktif/nonaktifkan pegawai |
| POST | `/users/:id/reset-password` | Owner | Reset kata sandi pegawai |
| DELETE | `/users/:id` | Owner | Hapus akun pegawai |

### 12.2 Produk, Kategori, dan Stok

| Method | Endpoint | Akses | Fungsi | Status Implementasi |
|---|---|---|---|:---:|
| GET | `/products` | Publik / Staf | Ambil katalog produk lengkap (filter `search`, `categoryId`, `isActive`) | **Aktif & Teruji** |
| GET | `/products/:id` | Publik / Staf | Detail produk berdasarkan ID (UUID) | **Aktif & Teruji** |
| POST | `/products` | Owner | Tambah produk baru ke PostgreSQL Neon (dukung foto WebP) | **Aktif & Teruji** |
| PUT | `/products/:id` | Owner | Perbarui data produk lengkap (termasuk catat `price_history` bila harga berubah) | **Aktif & Teruji** |
| DELETE | `/products/:id` | Owner | Hapus produk dari database | **Aktif & Teruji** |
| POST | `/products/:id/stock` | Owner, Staff | Penyesuaian / pembaruan stok langsung per produk & catat `stock_movements` | **Aktif & Teruji** |
| GET | `/categories` | Publik / Staf | Ambil daftar kategori produk beserta jumlah produk | **Aktif & Teruji** |
| GET | `/categories/:id` | Publik / Staf | Detail satu kategori produk | **Aktif & Teruji** |
| POST | `/categories` | Owner | Tambah kategori baru ke database | **Aktif & Teruji** |
| PUT | `/categories/:id` | Owner | Perbarui nama kategori | **Aktif & Teruji** |
| DELETE | `/categories/:id` | Owner | Hapus kategori produk | **Aktif & Teruji** |
| POST | `/stock/restock` | Owner, Staff | Restok produk & catat mutasi `RESTOCK` | **Aktif & Teruji** |
| POST | `/stock/adjust` | Owner | Koreksi stok dengan alasan & catat mutasi `ADJUSTMENT` | **Aktif & Teruji** |
| GET | `/stock/movements` | Login | Riwayat pergerakan stok (`stock_movements`) | **Aktif & Teruji** |
| GET | `/stock/low` | Login | Produk stok menipis | **Aktif & Teruji** |

### 12.3 Transaksi dan Laporan

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| POST | `/transactions` | Login | Simpan transaksi (atomik, potong stok & catat `SALE` di `stock_movements`) |
| GET | `/transactions` | Login | Riwayat transaksi (staff: milik sendiri) |
| GET | `/transactions/:id` | Login | Detail transaksi |
| POST | `/transactions/:id/void` | Owner | Batalkan transaksi (kembalikan stok & catat `VOID_RETURN`) |
| DELETE | `/transactions/:id` | Login | Safe void transaksi (memanggil `voidTransaction` dengan pengembalian stok) |
| GET | `/reports/summary?from=&to=` | Owner | Ringkasan pendapatan |
| GET | `/reports/daily?from=&to=` | Owner | Data harian untuk grafik |
| GET | `/reports/top-products?from=&to=` | Owner | Produk terlaris |
| GET | `/reports/export?from=&to=` | Owner | Ekspor laporan penjualan |

**Contoh request `POST /transactions`**
```json
{
  "items": [
    { "productId": "uuid-sosis", "quantity": 3 },
    { "productId": "uuid-nugget", "quantity": 2 }
  ],
  "paymentMethod": "CASH",
  "amountPaid": 100000,
  "note": ""
}
```

**Contoh response sukses**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "invoiceNo": "INV-20261026-0001",
    "items": [
      { "productName": "Sosis", "unitPrice": 15000, "quantity": 3, "subtotal": 45000 },
      { "productName": "Nugget", "unitPrice": 22000, "quantity": 2, "subtotal": 44000 }
    ],
    "totalAmount": 89000,
    "amountPaid": 100000,
    "changeAmount": 11000
  }
}
```

> Harga pada contoh hanya ilustrasi, bukan harga asli.

**Contoh response gagal (stok kurang)**
```json
{
  "success": false,
  "error": { "code": "INSUFFICIENT_STOCK", "message": "Stok Nugget tidak cukup. Sisa 1." }
}
```

### 12.4 Publik dan Profil Toko

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/public/store` | Publik | Profil usaha (nama, alamat Lupak Dalam Kapuas Kuala, jam operasional, link peta, kontak) |
| PUT | `/public/store` | Owner | Perbarui profil usaha toko |
| GET / PUT | `/profile` | Publik / Owner | Alias kompatibilitas ambil & perbarui profil usaha toko |
| GET | `/public/products` | Publik | Katalog publik dengan pagination `?page=&limit=` (`limit` maks 100; frontend mengambil seluruh halaman agar sinkron dengan dashboard) |
| GET | `/public/categories` | Publik | Daftar kategori makanan beku beserta jumlah produk aktif |

### 12.6 Analitik dan AI

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| GET | `/analytics/insights` | Owner / Service Key (`x-service-key`) | Hasil analitik terbaru per produk (`product_insights`) |
| GET | `/analytics/restock-suggestions` | Owner / Service Key (`x-service-key`) | Saran restok produk berdasarkan stok & estimasi habis |
| GET | `/analytics/trends` | Owner / Service Key (`x-service-key`) | Pola hari & jam ramai penjualan (WITA) |
| POST | `/analytics/insights/sync` | Owner / Service Key (`x-service-key`) | Sinkronisasi / UPSERT hasil analisis DS ke `product_insights` |
| POST | `/ai/chat` | Owner | Tanya-jawab konsultan bisnis AI (via FastAPI + fallback DB) |
| POST | `/ai/summarize-report` | Owner | Ringkasan eksekutif laporan penjualan bahasa natural |
| POST | `/ai/generate-caption` | Owner, Staff | Draf caption promosi media sosial produk |

### 12.7 Standar umum API
- Format respons seragam: `{ success, data, error, meta }`.
- Kode HTTP benar (200, 201, 400, 401, 403, 404, 409, 422, 500).
- Paginasi: `?page=1&limit=20`.
- Validasi input di setiap endpoint dan pesan error berbahasa Indonesia untuk pengguna.

---

## 13. Detail Role 1A: Frontend Developer

### 13.1 Tanggung jawab
- Membangun antarmuka React 19 + Tailwind v4 yang mobile-first, ramah layar tablet, dan mudah dipakai orang awam (Ibu Ratna Wati & staf).
- Menghadirkan dashboard kasir & owner berbasis navigasi Sidebar ergonomis tanpa elemen berisik (bebas badge angka notifikasi).
- Mengimplementasikan penyimpanan sementara persisten di browser (`localStorage`) agar data tidak hilang saat refresh.
- Menyediakan utilitas ekspor data resmi ke format Spreadsheet Excel (`.xls`) berwarna dan berkop toko.
- Mengintegrasikan antarmuka dengan mock service Data Science (peramalan tren penjualan) dan Gen AI (pemeringkatan produk terlaris).
- Membuat PWA agar aplikasi dapat dipasang di layar utama perangkat tablet/HP kasir.

### 13.2 Struktur halaman

| Area | Rute | Akses | Keterangan & Fitur Utama |
|---|---|---|---|
| Publik | `/` | Publik | Beranda utama: Hero full-bleed video toko, Katalog produk, 5 Keunggulan, Profil UMKM & Testimoni Infinite Slider, 3 Langkah Order, Kontak & Maps |
| Publik | `/katalog` | Publik | Katalog lengkap pratinjau konsumen (dilengkapi banner View Site dan tombol kembali ke dashboard) |
| Auth | `/masuk` | Publik | Halaman login staf kasir & owner (bersih bebas navbar, tombol kembali ke beranda) |
| Kasir | `/kasir` | Login (Staf/Owner) | Sistem POS kasir (tablet split-screen 7:5, keranjang belanja persisten localStorage, validasi pembayaran, modal cetak struk) |
| Produk | `/produk` | Login (Staf/Owner) | Manajemen produk (Tab 1: Katalog & CRUD Produk + modal Image Cropper, Tab 2: Mutasi Stok & Ekspor Excel, Tab 3: Kategori) |
| Riwayat | `/riwayat` | Login (Staf/Owner) | Riwayat transaksi CRUD (detail, cetak ulang struk, edit koreksi salah ketik, hapus transaksi) & Ekspor Excel (.xls) |
| Laporan | `/laporan` | Owner | Laporan omset multi-dimensi (3 dropdown kompak: hari, pembayaran, kasir), forecasting tren Data Science, rekomendasi produk Gen AI, & Ekspor Excel |
| Modal Akun | Dialog Global | Owner | `StaffManagementModal`: Tambah kasir baru, ganti username kasir, reset kata sandi, aktif/nonaktifkan kasir |
| Modal Setting| Dialog Global | Login (Staf/Owner) | `SettingsModal`: Pengaturan profil, sandi, preferensi printer struk thermal 58/80mm, serta backup/reset data localStorage |
| Modal Struk  | Dialog Global | Login (Staf/Owner) | `ReceiptModal`: Preview struk thermal POS 58mm/80mm, cetak printer/PDF, dan salin format teks WhatsApp |
| Modal Cropper| Dialog Global | Login (Staf/Owner) | `ImageCropperModal`: Unggah, zoom, rotasi, dan pemotongan canvas proporsional foto produk |
| Modal Panduan| Dialog Global | Login (Staf/Owner) | `UserGuideModal`: Panduan onboarding interaktif langkah-demi-langkah bagi Staf Kasir & Owner saat pertama masuk dashboard (auto-trigger sekali via `localStorage` + tombol manual di Sidebar) |


### 13.3 Struktur folder

```
frontend/
├── public/
│   ├── favicon.svg              # Favicon resmi
│   ├── logo-azizah.png          # Logo resmi transparan Toko Azizah
│   ├── toko_azizah_hero.mp4     # Video gerai toko UMKM untuk looping hero showcase
│   └── manifest.webmanifest     # Konfigurasi PWA (Progressive Web App)
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.jsx             # Shell tata letak widescreen + InteractiveGrid global + modal provider
│   │   │   ├── Header.jsx               # Floating pill navbar frosted glass (etalase publik) + drawer hamburger
│   │   │   ├── DashboardTopBar.jsx      # TopBar dashboard modul aktif, kasir online & hamburger mobile
│   │   │   ├── Sidebar.jsx              # Sidebar navigasi dashboard operasional (bersih tanpa badge angka)
│   │   │   ├── SettingsModal.jsx        # Modal pengaturan akun terpisah (Kasir vs Owner, preferensi printer 58/80mm)
│   │   │   ├── ReceiptModal.jsx         # Modal struk thermal kasir (cetak printer & share teks WhatsApp)
│   │   │   ├── StaffManagementModal.jsx # Modal kelola akun kasir (tambah, edit sandi/user, aktifkan/nonaktifkan)
│   │   │   ├── UserGuideModal.jsx       # Modal panduan onboarding interaktif bertahap bagi kasir & owner
│   │   │   ├── Footer.jsx               # Footer profesional F&B dan identitas UMKM Kapuas
│   │   │   └── BottomNav.jsx            # Navigasi bawah khusus kasir mobile (md:hidden)
│   │   └── ui/
│   │       ├── Badge.jsx                # Komponen badge status (kapsul putih kontras, desain natural)
│   │       ├── Button.jsx               # Tombol varian & ukuran
│   │       ├── Card.jsx                 # Kontainer card modern berestetika bersih (bebas AI slop)
│   │       ├── EmptyState.jsx           # Status kosong pencarian & filter
│   │       ├── ImageCropperModal.jsx    # Modal pemotong & zoom gambar kanvas proporsional (4:3 / 1:1)
│   │       ├── Input.jsx                # Field input pencarian & form
│   │       ├── interactive-grid.jsx     # 21st.dev interactive canvas grid background
│   │       ├── avatar.jsx               # Avatar Radix UI untuk profil pengguna & testimoni
│   │       ├── infinite-slider.jsx      # Slider vertikal loop tak hingga untuk testimoni
│   │       ├── testimonials-6.jsx       # Seksi testimoni pelanggan autentik Kapuas
│   │       └── Modal.jsx                # Dialog modal restok, struk, dan konfirmasi
│   ├── context/
│   │   ├── AuthContext.jsx              # Provider otentikasi mock & persisten localStorage
│   │   ├── auth-context-def.js          # Definisi konteks otentikasi
│   │   ├── useAuth.js                   # Custom hook useAuth
│   │   ├── TransactionContext.jsx       # Provider state CRUD transaksi kasir persisten localStorage
│   │   ├── transaction-context-def.js   # Definisi konteks transaksi
│   │   └── useTransactions.js           # Custom hook useTransactions
│   ├── data/
│   │   └── mockData.js                  # Mock data resmi UMKM Kapuas, produk, dan transaksi
│   ├── lib/
│   │   └── utils.js                     # Helper utilitas cn (clsx & twMerge)
│   ├── pages/
│   │   ├── CatalogPage.jsx              # Beranda publik: Hero video, Katalog, Keunggulan, Profil & Testimoni
│   │   ├── CashierPage.jsx              # Kasir POS digital (responsif tablet 7:5, cart persisten localStorage)
│   │   ├── ProductsPage.jsx             # Manajemen produk, mutasi stok, crop gambar, dan ekspor Excel
│   │   ├── HistoryPage.jsx              # Riwayat transaksi CRUD, cetak struk, dan ekspor Excel (.xls)
│   │   ├── ReportsPage.jsx              # Laporan omset, 3 dropdown filter kompak, peramalan DS & Gen AI
│   │   ├── LoginPage.jsx                # Login simulasi staf & pemilik (bersih bebas navbar)
│   │   └── NotFoundPage.jsx             # Halaman 404
│   ├── routes/
│   │   ├── AppRoutes.jsx                # Router aplikasi
│   │   └── ProtectedRoute.jsx           # Pengaman rute internal
│   ├── services/
│   │   ├── authService.js               # Layanan autentikasi REST API login kasir/owner & sesi token JWT
│   │   ├── productService.js            # Integrasi REST API backend PostgreSQL Neon untuk CRUD produk & kategori
│   │   ├── dataScienceService.js        # Titik integrasi mock peramalan tren penjualan deret waktu
│   │   └── aiRecommendationService.js   # Titik integrasi mock pemeringkatan produk terlaris Gen AI
│   └── utils/
│       ├── csvExport.js                 # Generator ekspor file CSV kompatibel Microsoft Excel (UTF-8 BOM)
│       ├── excelExport.js               # Generator tabel Excel (.xls) resmi dengan kop toko, border & pewarnaan
│       ├── formatters.js                # Formatter mata uang Rupiah & status stok
│       └── imageCompressor.js           # Kompresor gambar klien otomatis ke format WebP (ringan & ramah database)
```

### 13.4 Panduan desain UI
- **Tipografi Poppins Global**: Menggunakan Google Font Poppins di seluruh antarmuka (bobot 300, 400, 500, 600, 700, 800) untuk keterbacaan modern dan ramah pengguna.
- **Desain Bebas AI Slop**: Menolak gradien neon berlebihan, glow berlebih, border mint pastel palsu, atau ikon bintang artifisial. Mengutamakan kartu putih bersih (`bg-white`), garis tepi slate halus (`border-slate-200`), bayangan taktil natural (`shadow-xs`/`shadow-sm`), badge status kapsul putih berkontras tinggi dengan indikator titik solid alami, dan foto produk asli yang menggugah selera.
- **Navigasi Sidebar Dashboard Operasional Bebas Badge Angka**: Panel navigasi internal kasir & owner menggunakan sidebar kiri ergonomis dengan pengelompokan menu (Operasional Harian, Manajemen Toko, Etalase, dan Account). Sesuai umpan balik UMKM, badge angka notifikasi yang bising/cluttered dihilangkan sepenuhnya agar antarmuka tenang dan fokus.
- **Filter Multi-Dimensi Kompak pada Laporan Omset**: Menggantikan tombol strip lebar dengan 3 dropdown elegan berikon (Rentang Hari/Waktu, Metode Pembayaran, Petugas Kasir) sehingga hemat ruang dan sangat responsif di perangkat tablet maupun smartphone.
- **Penyimpanan Lokal Persisten (`localStorage`)**: Keranjang POS, produk, riwayat transaksi, dan staf kasir tersimpan di browser secara lokal, mencegah kehilangan data saat reload.
- **Pemotong Foto Produk Interaktif (`ImageCropperModal`)**: Memastikan foto produk yang diunggah pemilik memiliki proporsi rapi (4:3 / 1:1) tanpa terdistorsi.
- **Kompresi Gambar WebP Otomatis di Sisi Klien (`imageCompressor.js`)**: Saat pemilik mengunggah foto produk baru (format PNG/JPG), sistem secara otomatis mengompresi dan mengonversi gambar ke format WebP (dimensi maks 800px, kualitas 0.8) langsung di browser sebelum disimpan ke database, mencegah pembengkakan ukuran payload dan mempercepat loading katalog.
- **Panduan Pengguna Interaktif (Onboarding Step-by-Step)**: Modal panduan ramah pemula yang otomatis muncul sekali saat staf/pemilik pertama kali login (dengan tombol Next/Prev dan penanda `localStorage` `azizah_guide_seen_*`), serta dapat dibuka kembali kapan saja via tombol "Panduan Sistem" di sidebar.
- **Integrasi REST API Database Riil (PostgreSQL Neon)**: Menggantikan seluruh data dummy lokal dengan pemanggilan API nyata ke backend Express dan ORM Prisma untuk katalog produk, inventaris, dan kategori.
- **Ekspor Excel Spreadsheet XML (.xls) Resmi Berwarna**: Laporan transaksi, mutasi, dan omset dapat diunduh dalam tabel Excel lengkap dengan kop toko, border, pewarnaan badge status, dan format mata uang Rupiah.
- **Navigasi Kapsul Frosted Glass Terpusat (Inspirasi SAFEGRID)**: Header transparan terapung di atas video hero dengan menu `Beranda`, `Katalog`, `Keunggulan`, `Tentang Kami`, dan `Kontak & Lokasi`. Menu diposisikan presisi di tengah geometris viewport (Dead-Center) tanpa tertarik ke kiri/kanan oleh perbedaan lebar logo dan tombol aksi. Dilengkapi hamburger menu responsif pada layar mobile. Navbar disembunyikan khusus di halaman `/masuk` (login) agar fokus dan rapi, disertai logo resmi Frozen Food Azizah dan tombol kembali ke beranda.
- **Navigasi Footer Responsif Lintas-Rute**: Footer dilengkapi tautan lengkap ke 5 seksi utama dan rute staf dengan fungsi perutean otomatis (smooth scrolling saat di etalase beranda, auto-redirect + scroll saat berada di halaman lain).
- **Hero Video Edge-to-Edge & Adaptif Mobile/Tablet**: Video toko UMKM looping membentang penuh tanpa gutter samping. Pada mobile & tablet, video ditampilkan proporsional utuh (`object-contain md:object-cover`) dengan ambient backdrop video blur di belakangnya sehingga fasad toko fisik terlihat penuh tanpa terpotong.
- **Tata Letak 2 Kolom "Tentang Kami"**: Seksi profil usaha disusun berdampingan; kolom kiri memuat profil Ibu Ratna Wati, 3 komitmen mutu, dan video fasad fisik gerai Toko Azizah asli, kolom kanan memuat Testimoni Pelanggan Setia menggunakan Infinite Vertical Slider (`testimonials-6`) dengan avatar Radix UI.
- **Panduan 3 Langkah Memesan Proporsional**: Tata letak grid 3 kartu langkah terdistribusi seimbang penuh tanpa bottleneck lebar, dengan padding dan margin presisi atas-bawah dan kiri-kanan.
- **Mobile-first & Widescreen Desktop**: Responsif dari 320px (HP) hingga 1680px (layar desktop lebar), bottom navigation untuk menu operasional kasir.
- **Interactive Grid Background**: Canvas grid dinamis 21st.dev aktif di seluruh body background.
- **Loading, error, dan empty state** tersedia di setiap halaman.

### 13.5 Daftar tugas

| No | Tugas | Prioritas | Status |
|---|---|:--:|:--:|
| F-01 | Inisialisasi proyek Vite + React + Tailwind, ESLint, Prettier | P0 | [Selesai] |
| F-02 | Design system dasar (komponen UI) dan layout mobile/tablet | P0 | [Selesai] |
| F-03 | Halaman login, sesi persisten localStorage, ProtectedRoute | P0 | [Selesai] |
| F-04 | Halaman kasir POS (grid produk, keranjang, hitung total, validasi bayar) | P0 | [Selesai] |
| F-05 | Struk setelah transaksi & opsi pengaturan printer thermal 58/80mm | P0 | [Selesai] |
| F-06 | CRUD produk, upload foto dengan ImageCropperModal, ubah harga dan stok | P0 | [Selesai] |
| F-07 | Restok dan riwayat pergerakan stok mutasi + ekspor Excel | P0 | [Selesai] |
| F-08 | Riwayat transaksi CRUD, edit koreksi, void transaksi, & ekspor Excel | P0 | [Selesai] |
| F-09 | Laporan pendapatan, 3 dropdown filter kompak, peramalan tren DS & AI | P0 | [Selesai] |
| F-10 | Profil usaha dan katalog publik (hero video, infinite slider, maps) | P0 | [Selesai] |
| F-11 | Navigasi Sidebar operasional terstruktur bebas badge notifikasi angka | P0 | [Selesai] |
| F-12 | Modal pengaturan akun terpisah (Kasir vs Owner) & preferensi printer | P0 | [Selesai] |
| F-13 | Konfigurasi PWA (manifest, logo, iOS capable) | P0 | [Selesai] |
| F-14 | Modal Kelola Kasir (owner): tambah kasir, ganti password, aktif/nonaktif | P0 | [Selesai] |
| F-15 | Titik integrasi mock tren penjualan deret waktu (Data Science) | P0 | [Selesai] |
| F-16 | Titik integrasi mock pemeringkatan produk terlaris (Gen AI) | P0 | [Selesai] |
| F-17 | Uji responsif di Android, iPad/Tablet, dan Desktop Widescreen | P0 | [Selesai] |
| F-18 | Pembersihan aset usang & audit bundle agar hemat memori (0 error Oxlint) | P0 | [Selesai] |
| F-19 | Modal Panduan Pengguna Interaktif step-by-step (auto-first-time & trigger sidebar) | P0 | [Selesai] |
| F-20 | Kompresi gambar produk otomatis ke format WebP di sisi klien (`imageCompressor.js`) | P0 | [Selesai] |
| F-21 | Integrasi REST API riil backend PostgreSQL Neon untuk produk & kategori (bersihkan dummy) | P0 | [Selesai] |
| F-22 | Sinkronisasi kartu laporan analitik dengan temuan Data Science & simulator restok ML | P1 | [Selesai] |

### 13.6 Definition of Done (Frontend)
- Tampil benar dan teruji di 320px sampai 430px (HP), 768px-1024px (Tablet), dan >1200px (Desktop).
- Tidak ada error di konsol, lolos Oxlint dengan 0 error & 0 warning.
- Build Vite sukses tanpa kegagalan.
- Seluruh data operasional kasir tersimpan di browser via `localStorage` (aman dari refresh).
- Semua halaman punya loading, error, dan empty state.
- Teks antarmuka berbahasa Indonesia sederhana dan ramah pengguna UMKM.

---

## 14. Detail Role 1B: Backend Developer

### 14.1 Tanggung jawab
- Merancang dan membuat database, migrasi, dan seeding.
- Membangun REST API Express sesuai Bagian 12.
- Menjamin integritas transaksi dan stok.
- Mengelola autentikasi, otorisasi, dan keamanan.
- Menyediakan view dan akses aman untuk Data Science, serta gateway untuk Gen AI.
- Menulis dokumentasi API (Swagger) dan tes.

### 14.2 Struktur folder

```
apps/api/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.js            # owner awal, kategori, produk contoh
├── src/
│   ├── config/            # env, db, cloudinary
│   ├── middlewares/       # auth, role, validate, errorHandler, rateLimiter, upload
│   ├── modules/
│   │   ├── auth/          # routes, controller, service, schema
│   │   ├── users/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── stock/
│   │   ├── transactions/
│   │   ├── reports/
│   │   ├── public/
│   │   ├── guide/
│   │   ├── analytics/     # membaca product_insights
│   │   └── ai/            # gateway ke LLM (bersama Role 3)
│   ├── utils/             # invoice generator, response helper
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
└── package.json
```

Pola per modul: `routes → controller → service → repository (Prisma)`. Logika bisnis hanya di `service`.

### 14.3 Daftar tugas

| No | Tugas | Prioritas |
|---|---|:--:|
| B-01 | Inisialisasi proyek Express, struktur modul, env, error handler | P0 |
| B-02 | Finalisasi ERD dan skema Prisma, migrasi, seeding | P0 |
| B-03 | Autentikasi JWT, bcrypt, middleware role | P0 |
| B-04 | CRUD pengguna (owner kelola pegawai) | P0 |
| B-05 | CRUD produk dan kategori, riwayat harga, upload foto | P0 |
| B-06 | Restok, koreksi stok, riwayat pergerakan stok | P0 |
| B-07 | **Endpoint transaksi atomik** (lock baris, validasi stok, snapshot harga) | P0 |
| B-08 | Void transaksi dan pengembalian stok | P1 |
| B-09 | Endpoint laporan (ringkasan, harian, produk terlaris) | P0 |
| B-10 | Endpoint publik (profil dan katalog dengan status Tersedia/Habis) | P0 |
| B-11 | Endpoint progres panduan | P1 |
| B-12 | Audit log untuk aksi penting | P1 |
| B-13 | Keamanan: helmet, CORS, rate limit login, sanitasi upload | P0 |
| B-14 | Dokumentasi Swagger/OpenAPI | P0 |
| B-15 | View database untuk analitik dan akun `analytics_ro` | P1 |
| B-16 | Endpoint analitik (baca `product_insights`) | P2 |
| B-17 | Gateway AI: autentikasi, rate limit, log (bersama Role 3) | P2 |
| B-18 | Tes unit dan integrasi (khususnya transaksi dan stok) | P0 |
| B-19 | Deploy API dan database, backup terjadwal | P0 |

### 14.4 Skenario uji wajib (backend)

| Skenario | Hasil yang diharapkan |
|---|---|
| Transaksi 1 item, stok cukup | Berhasil, stok berkurang tepat |
| Transaksi banyak item | Total sama dengan hitungan manual |
| Jumlah melebihi stok | Ditolak, tidak ada perubahan data |
| Harga dikirim klien berbeda dari database | Diabaikan, memakai harga database |
| Dua transaksi bersamaan untuk stok terakhir | Hanya satu berhasil |
| Void transaksi | Stok kembali, status VOID, tercatat di log |
| Staff mengakses endpoint owner | 403 Forbidden |
| Token kedaluwarsa | 401 Unauthorized |
| Produk nonaktif di katalog publik | Tidak tampil |

### 14.5 Definition of Done (Backend)
- Semua endpoint P0 terdokumentasi di Swagger dan lolos tes.
- Tidak ada akses ke data tanpa otorisasi yang sesuai.
- Skenario uji transaksi di atas lulus semua.
- `.env.example` lengkap dan README menjelaskan cara menjalankan lokal.

---

## 15. Detail Role 2: Data Science Specialist

### 15.1 Tanggung jawab
- Memahami data transaksi dan merancang analisis yang berguna bagi pemilik.
- Membangun pipeline analitik (penjualan terlaris, klasifikasi ABC, saran restok, peramalan baseline).
- Menyimpan hasil ke `product_insights` untuk ditampilkan di aplikasi.
- Menyediakan data tiruan (synthetic) yang realistis untuk pengembangan dan uji, karena data asli belum ada saat awal.
- Mendokumentasikan metode, asumsi, dan keterbatasan dengan jujur.

### 15.2 Catatan penting: keterbatasan data
Aplikasi baru akan mulai menghasilkan data setelah dipakai. Di awal, data transaksi sangat sedikit dan model yang rumit tidak bisa dipercaya. Karena itu:
- Mulai dengan **metode sederhana dan bisa dijelaskan** (rata-rata bergerak, aturan titik pesan ulang), bukan model kompleks.
- Machine learning baru dipertimbangkan bila data sudah cukup (misalnya minimal beberapa minggu transaksi harian yang konsisten).
- Hasil harus menampilkan **tingkat keyakinan** dan jumlah data yang dipakai.
- Data tiruan dipakai hanya untuk pengembangan dan **harus diberi label jelas**, tidak dicampur dengan data asli.
- Insight hanya valid jika transaksi benar-benar dicatat di sistem (sesuai catatan penting di dokumen wawancara).

### 15.3 Sumber data

| Sumber | Isi | Akses |
|---|---|---|
| `v_daily_product_sales` | Penjualan harian per produk | Read-only |
| `v_daily_summary` | Ringkasan harian | Read-only |
| `stock_movements` (via view) | Pola restok dan stok | Read-only |
| `products` (via view) | Harga, stok saat ini, stok minimum | Read-only |
| Daftar produk dan riwayat restok dari UMKM | Data awal (bila Ibu Ratna bersedia membagikan) | Atas izin |

### 15.4 Use case analitik

| ID | Use case | Metode | Output |
|---|---|---|---|
| DS-01 | Produk terlaris | Agregasi jumlah dan pendapatan per periode | Peringkat produk |
| DS-02 | Klasifikasi ABC | Analisis Pareto (kontribusi pendapatan kumulatif: A ≈ 80%, B ≈ 15%, C ≈ 5%) | Kelas A/B/C per produk |
| DS-03 | Rata-rata penjualan harian | Rata-rata bergerak 7 dan 14 hari | `avg_daily_sales` |
| DS-04 | Prediksi hari stok habis | `stok saat ini / rata-rata penjualan harian` | `days_until_stockout` |
| DS-05 | Saran jumlah restok | Titik pesan ulang: `(avg harian x lead time) + safety stock` dikurangi stok | `suggested_restock_qty` |
| DS-06 | Perkiraan penjualan 7 hari | Baseline: rata-rata bergerak, musiman mingguan sederhana. Pembanding: exponential smoothing | `forecast_7d` |
| DS-07 | Pola hari dan jam ramai | Agregasi per hari dalam minggu dan jam | Data untuk grafik |
| DS-08 | Produk sering dibeli bersamaan | Analisis keranjang sederhana (support, confidence, lift) bila data cukup | Saran paket/bundling (P2) |
| DS-09 | Deteksi anomali | Z-score atau IQR pada penjualan harian dan selisih stok | Peringatan untuk dicek pemilik |

### 15.5 Alur kerja & arsitektur rancangan Data Science (`ds-service`)

Alur kerja tim Data Science disusun dalam empat tahap terstruktur:

1. **Riset & Pemodelan (`notebooks/` di Google Colab)**:
   - Merumuskan **3 pertanyaan bisnis SMART**, membersihkan **2.208 transaksi** (total omzet **Rp 307.377.000**; **11.917 unit**), menyusun kamus data, dan membuat fitur deret waktu **`shift(1)`** tanpa *data leakage*.
   - Menganalisis klasifikasi **ABC** serta dampak faktor eksternal (promo, gajian, dan akhir pekan), hingga mengevaluasi perbandingan model **Linear Regression** vs **Random Forest Regressor** untuk prediksi restok.
2. **Ekspor Data & Integrasi Tim (`data/`, `models/`, `output/`)**:
   - Menyimpan dataset bersih (**`main_data.csv`**), artefak model terlatih (**`rf_demand_model`**), serta mengekspor file JSON terstruktur (**`products.json`**, **`stocks.json`**, **`transactions.json`**, dan **`product_insights.json`**) sebagai basis pengetahuan chatbot tim Gen AI dan sinkronisasi backend (`/api/v1/analytics/*`).
3. **Pengembangan Dasbor (`dashboard/dashboard.py`)**:
   - Membangun antarmuka interaktif berbasis **Streamlit** dan **Plotly** yang menyajikan ringkasan KPI utama serta **3 tab analisis**:
     - **Tab 1 — Tren & ABC**: Grafik tren penjualan dan klasifikasi kontribusi produk Pareto ABC.
     - **Tab 2 — Faktor Eksternal & Anomali**: Dampak akhir pekan (*Weekend Boost*), gajian (*Payday Effect*), promo (*Promo Impact*), dan deteksi anomali.
     - **Tab 3 — Simulasi Prediksi Restok ML**: Simulator kebutuhan restok berbasis model *Random Forest Regressor*.
4. **Version Control & Publikasi (`ds-fasttrack` → Streamlit Cloud)**:
   - Mengelola kode secara terpisah di branch **`ds-fasttrack`** melalui Git/VS Code, mengunci dependensi pada **`requirements.txt`**, melakukan merge ke repositori utama (`main`), serta men-deploy aplikasi secara publik di **`azizah-frozen-food-dashboard.streamlit.app`** agar dapat diakses tim tanpa login.

```
Google Colab (notebooks/) ──► Pembersihan 2.208 transaksi & fitur shift(1)
        │
        ├──► data/main_data.csv & models/rf_demand_model
        ├──► output/*.json (products, stocks, transactions, product_insights) ──► Gen AI & Backend
        └──► dashboard/dashboard.py (Streamlit + Plotly, 3 Tab) ──► azizah-frozen-food-dashboard.streamlit.app
```

### 15.6 Evaluasi
- **Peramalan**: MAE dan MAPE dengan backtest (latih di data awal, uji di minggu berikutnya). Bandingkan dengan baseline naif (penjualan minggu lalu). Model hanya dipakai bila lebih baik dari baseline.
- **Saran restok**: validasi bersama pemilik ("apakah saran ini masuk akal menurut Ibu?") dan simulasi pada data historis.
- Laporkan keterbatasan: jumlah data, musiman (hari gajian, akhir pekan, momen tertentu), produk baru tanpa riwayat.

### 15.7 Daftar tugas

| No | Tugas | Prioritas |
|---|---|:--:|
| D-01 | Pahami skema database dan definisi metrik bersama tim | P0 |
| D-02 | Buat generator data tiruan yang realistis (pola akhir pekan, produk laris/lambat) | P0 |
| D-03 | EDA awal pada data tiruan, dokumentasi di notebook | P1 |
| D-04 | Implementasi DS-01 sampai DS-05 (metrik dan saran restok) | P1 |
| D-05 | Implementasi peramalan baseline DS-06 dan evaluasi | P2 |
| D-06 | Pola hari/jam ramai DS-07 | P2 |
| D-07 | Deteksi anomali DS-09 | P2 |
| D-08 | Keranjang belanja DS-08 (hanya bila data cukup) | P2 |
| D-09 | Pipeline terjadwal yang menulis ke `product_insights` | P1 |
| D-10 | Tes validasi data dan tes unit fungsi metrik (pytest) | P1 |
| D-11 | Dokumentasi metode, asumsi, dan keterbatasan (bahasa sederhana untuk pemilik) | P1 |
| D-12 | Uji coba hasil dengan pemilik, kumpulkan masukan | P2 |

### 15.8 Tech stack Data Science

| Kebutuhan | Alat |
|---|---|
| Bahasa | Python 3.11+ |
| Olah data | pandas, numpy |
| Statistik dan time series | statsmodels (Holt-Winters/ETS), scipy |
| Machine learning (bila perlu) | scikit-learn |
| Koneksi DB | SQLAlchemy + psycopg2 |
| Visualisasi (eksplorasi) | matplotlib, seaborn, plotly |
| Notebook | Jupyter |
| Layanan (opsional) | FastAPI (bila ingin endpoint terpisah) |
| Tes | pytest |
| Penjadwalan | cron / GitHub Actions / scheduler platform |

### 15.9 Deliverables
- Notebook EDA dan metodologi.
- Skrip pipeline yang bisa dijalankan ulang.
- Tabel `product_insights` terisi dan terdokumentasi.
- Dokumen metrik (definisi, rumus, interpretasi).
- Laporan evaluasi dan keterbatasan.
- Ringkasan insight satu halaman untuk pemilik dalam bahasa sederhana.

### 15.10 Definition of Done (Data Science)
- Pipeline bisa dijalankan ulang dari awal sampai akhir dengan satu perintah.
- Setiap metrik punya definisi dan contoh perhitungan.
- Hasil di aplikasi menampilkan tanggal pembaruan dan dasar data yang dipakai.
- Metode lebih kompleks dari baseline hanya dipakai bila terbukti lebih baik pada evaluasi.

---

## 16. Detail Role 3: Gen AI Engineer

### 16.1 Tanggung jawab
- Merancang dan membangun fitur berbasis LLM yang berguna dan aman untuk pemilik UMKM.
- Menyusun prompt, struktur output, dan guardrail.
- Membangun layanan AI di backend (lewat modul `ai/` di Express, atau layanan terpisah yang dipanggil Express).
- Mengevaluasi kualitas jawaban dan mencegah jawaban yang mengarang angka.
- Mengelola biaya, batas pemakaian, dan log.

### 16.2 Prinsip rancangan
1. **LLM tidak menghitung angka.** Angka berasal dari database dan modul analitik. LLM hanya menjelaskan dan merangkum angka yang diberikan kepadanya.
2. **Tidak ada SQL bebas dari LLM.** Tanya-jawab data memakai daftar "alat" (fungsi) yang sudah ditentukan, misalnya `get_sales_summary(from, to)`, `get_top_products(from, to, limit)`, `get_low_stock()`, `get_restock_suggestions()`. LLM memilih alat, backend menjalankannya dengan validasi.
3. **Hanya baca (read-only).** Fitur AI tidak boleh mengubah harga, stok, atau transaksi.
4. **Jujur soal ketidakpastian.** Bila data tidak cukup, jawaban harus menyebutnya, bukan menebak.
5. **Manusia memutuskan.** Draf teks selalu bisa diedit, dan ada label "dibuat oleh AI".
6. **Privasi.** Tidak mengirim data pribadi pelanggan (memang tidak dikumpulkan) maupun kredensial ke LLM. Kirim data agregat seperlunya.

### 16.3 Use case

| ID | Fitur | Input | Output | Catatan |
|---|---|---|---|---|
| AI-01 | Ringkasan laporan | Data ringkasan periode (dari endpoint laporan) | Paragraf singkat bahasa Indonesia: naik/turun, produk laris, hal yang perlu diperhatikan | Angka dari DB, LLM hanya merangkai kalimat |
| AI-02 | Asisten tanya-jawab | Pertanyaan pemilik | Jawaban singkat + data pendukung | Via tool calling ke fungsi terdefinisi |
| AI-03 | Deskripsi produk | Nama, kategori, catatan singkat | 2-3 kalimat deskripsi menarik | Tidak boleh mengarang klaim (mis. halal, bahan, kandungan) yang tidak diberikan |
| AI-04 | Caption promosi | Produk, harga, gaya (santai/formal) | 2-3 pilihan caption + hashtag | Harga dan ketersediaan dari DB |
| AI-05 | Penjelasan saran restok | Hasil dari `product_insights` | Penjelasan alasan dalam bahasa natural | Tidak mengubah angka saran |

### 16.4 Alur tanya-jawab (AI-02)

```
Pemilik: "Produk apa yang paling laku minggu ini?"
        │
        ▼
Express /ai/ask  ──► cek login, role Owner, rate limit
        │
        ▼
LLM (dengan daftar alat yang diizinkan) ──► memilih get_top_products(from, to, limit)
        │
        ▼
Backend menjalankan fungsi (query terparameter, tervalidasi)
        │
        ▼
Hasil data ──► LLM menyusun jawaban bahasa Indonesia berdasarkan hasil saja
        │
        ▼
Respons ke pemilik + log ke ai_request_logs
```

### 16.5 Contoh pedoman prompt (system prompt)

```text
Kamu adalah asisten untuk pemilik usaha frozen food kecil bernama Frozen Food Azizah.
Jawab dalam bahasa Indonesia yang sederhana, singkat, dan ramah.

Aturan:
- Gunakan HANYA data yang diberikan oleh alat atau konteks. Jangan menebak angka.
- Jika data tidak cukup, katakan terus terang dan sebutkan data apa yang kurang.
- Jangan memberi klaim produk (halal, bahan, kandungan, manfaat kesehatan) yang tidak ada di data.
- Kamu tidak dapat mengubah data. Hanya memberi ringkasan dan saran.
- Jika diminta hal di luar penjualan dan stok usaha, tolak dengan sopan.
- Tampilkan angka dalam format Rupiah (Rp 15.000).
```

### 16.6 Guardrail dan keamanan

| Risiko | Mitigasi |
|---|---|
| LLM mengarang angka | Angka hanya dari alat/DB, jawaban dicek terhadap data yang dikembalikan |
| Prompt injection (mis. dari nama produk atau catatan) | Data dari DB diperlakukan sebagai data, bukan instruksi. Batasi alat. Sanitasi input |
| Kebocoran data antar pengguna | Fitur AI hanya untuk owner, data dibatasi pada usaha ini |
| Biaya membengkak | Rate limit per hari, batas token, cache untuk permintaan sama, model ekonomis untuk tugas sederhana |
| LLM tidak tersedia | Fallback ke pesan jelas, aplikasi inti tetap jalan |
| Klaim produk menyesatkan di caption | Larangan di prompt + review manual sebelum dipakai |
| Kunci API bocor | Disimpan di `.env` backend, tidak pernah di frontend |

### 16.7 Evaluasi
Siapkan **set uji** (minimal 30 pertanyaan dan skenario) yang mencakup:
- Pertanyaan normal (produk terlaris, pendapatan, stok menipis).
- Pertanyaan ambigu (periode tidak jelas).
- Pertanyaan data kosong (belum ada transaksi).
- Pertanyaan di luar topik.
- Percobaan prompt injection.

Kriteria penilaian:

| Kriteria | Target |
|---|---|
| Akurasi angka (cocok dengan DB) | 100% |
| Tidak mengarang saat data kosong | 100% |
| Bahasa mudah dipahami pemilik | Penilaian manual |
| Penolakan topik di luar cakupan | Konsisten |
| Latensi respons | Kurang dari 8 detik (rata-rata) |

### 16.8 Daftar tugas

| No | Tugas | Prioritas |
|---|---|:--:|
| G-01 | Pilih model dan penyedia LLM, buat konfigurasi, estimasi biaya | P1 |
| G-02 | Buat modul `ai/` di backend (klien LLM, rate limit, log) bersama Role 1B | P1 |
| G-03 | Definisikan daftar alat (fungsi) dan skema parameter | P1 |
| G-04 | Fitur AI-01 ringkasan laporan | P2 |
| G-05 | Fitur AI-02 tanya-jawab dengan tool calling | P2 |
| G-06 | Fitur AI-03 dan AI-04 (deskripsi produk dan caption) | P2 |
| G-07 | Fitur AI-05 penjelasan saran restok (terhubung ke Role 2) | P2 |
| G-08 | Guardrail, uji prompt injection, penanganan error | P1 |
| G-09 | Set uji dan skrip evaluasi otomatis | P1 |
| G-10 | Dokumentasi prompt, versi prompt, dan panduan biaya | P1 |
| G-11 | Bekerja dengan Frontend untuk UI (label AI, tombol edit, umpan balik jempol) | P2 |

### 16.9 Tech stack Gen AI

| Kebutuhan | Alat |
|---|---|
| Integrasi | SDK resmi penyedia LLM (Node.js) di dalam Express |
| Tool calling | Fitur function/tool calling bawaan LLM API |
| Validasi output | Zod (output terstruktur JSON) |
| Cache | In-memory/Redis (opsional) untuk permintaan berulang |
| Evaluasi | Skrip Node/Python dengan set uji |
| Log | Tabel `ai_request_logs` |

> Penyedia dan model LLM masih terbuka. Rancangan dibuat agnostik terhadap penyedia agar mudah diganti.

### 16.10 Definition of Done (Gen AI)
- Set uji lulus dengan akurasi angka 100% dan tidak ada jawaban mengarang pada skenario data kosong.
- Tidak ada kunci API di sisi klien.
- Rate limit dan log aktif.
- Semua output AI berlabel dan bisa diedit.
- Aplikasi inti tetap berfungsi penuh saat layanan AI mati.

---

## 17. Alur Kerja dan Dependensi Antar Role

### 17.1 Kontrak antar role

| Dari | Ke | Yang diserahkan |
|---|---|---|
| Backend | Frontend | OpenAPI/Swagger, server staging, akun uji |
| Backend | Data Science | View read-only, akun `analytics_ro`, aturan skema |
| Backend | Gen AI | Fungsi layanan (service) yang bisa dipanggil sebagai alat, middleware auth dan rate limit |
| Data Science | Backend | Tabel `product_insights` dan jadwal pipeline |
| Data Science | Gen AI | Format hasil insight untuk dijelaskan |
| Gen AI | Frontend | Spesifikasi endpoint AI dan format respons |
| Frontend | Semua | Masukan kegunaan dari uji pengguna |

### 17.2 Urutan ketergantungan

```
[Semua] Finalisasi PRD & ERD & kontrak API
        │
        ├─► [Backend] Auth, Produk, Stok, Transaksi ──┐
        │                                              ├─► [Frontend] terhubung ke API asli
        ├─► [Frontend] UI dengan mock API ─────────────┘
        │
        ├─► [Data Science] Data tiruan + EDA + metrik ──► (data asli masuk) ──► Pipeline ke product_insights
        │
        └─► [Gen AI] Desain prompt & alat ──► (setelah API laporan & insight siap) ──► Fitur AI
```

### 17.3 Aturan kolaborasi
- Branching: `main` (stabil), `develop`, `feature/<nama>`. Pull request wajib direview minimal satu anggota.
- Commit mengikuti Conventional Commits (`feat:`, `fix:`, `docs:`).
- Perubahan skema database hanya lewat migrasi dan diumumkan ke tim.
- Perubahan kontrak API wajib memperbarui OpenAPI dan memberi tahu Frontend, DS, dan Gen AI.
- Rapat singkat berkala dan papan tugas (GitHub Projects/Trello).

---

## 18. Rencana Pengujian dan Acceptance Criteria

### 18.1 Jenis pengujian

| Jenis | Penanggung jawab | Alat |
|---|---|---|
| Unit test backend | Backend | Jest |
| Integrasi API | Backend | Supertest |
| Unit test komponen | Frontend | Vitest + RTL |
| Uji perangkat nyata (Android dan iOS) | Frontend + semua | HP asli |
| Uji performa halaman publik | Frontend | Lighthouse |
| Uji metrik dan data | Data Science | pytest |
| Uji AI (set uji) | Gen AI | Skrip evaluasi |
| UAT bersama UMKM | Semua | Skenario di bawah |

### 18.2 Skenario UAT bersama Ibu Ratna Wati

| No | Skenario | Kriteria lulus | KPI terkait |
|---|---|---|---|
| UAT-01 | Pegawai membuka aplikasi dari panduan, memasang ke layar utama, login | Berhasil tanpa bantuan lisan | KPI-07 |
| UAT-02 | Melayani transaksi 5 produk berbeda | Total sama dengan hitungan manual, tanpa buku/kalkulator | KPI-01, 02 |
| UAT-03 | Mencoba membeli melebihi stok | Sistem menolak dengan pesan jelas | KPI-04 |
| UAT-04 | Catat stok awal, transaksi uji, cek stok akhir | Stok berkurang tepat | KPI-03 |
| UAT-05 | Pemilik menambah produk baru dan mengubah harga | Berhasil mandiri, kasir langsung memakai harga baru | KPI-06 |
| UAT-06 | Bandingkan laporan pendapatan dengan hitungan manual | Angka sama | KPI-05 |
| UAT-07 | Calon pembeli membuka katalog publik dari HP | Info produk dan status stok terlihat tanpa login | KPI-08 |
| UAT-08 | Pegawai mencoba membuka halaman laporan atau pengguna | Akses ditolak | Keamanan |
| UAT-09 | Pemilik melihat saran restok (bila tahap lanjutan sudah jalan) | Pemilik menilai masuk akal atau tidak | DS |
| UAT-10 | Pemilik membuat caption/deskripsi dengan AI dan mengeditnya | Hasil bisa dipakai setelah diedit | AI |

---

## 19. Milestone Pengerjaan

> Ringkasan jadwal pelaksanaan capstone dan status pencapaian integrasi tim multi-role.

| Fase | Fokus | Backend | Frontend | Data Science | Gen AI | Status |
|---|---|---|---|---|---|:--:|
| **0. Persiapan** | PRD, ERD, kontrak API, repo | ERD dan skema Prisma | Wireframe dan design system Tailwind v4 | Pahami data, metrik, data tiruan | Riset arsitektur LLM & prompt | **Selesai** |
| **1. Fondasi** | Auth & Integrasi Database Riil | Auth JWT, REST API Produk & Kategori Neon PostgreSQL, Joi validation | Login, layout, CRUD produk terhubung REST API backend, kompresi WebP klien | EDA & data preprocessing `main_data.csv` | Rancang alat dan prompt dasar | **Selesai** |
| **2. Inti operasional** | Kasir, stok, laporan | Transaksi atomik, mutasi stok, laporan | Kasir POS tablet 7:5, restok, riwayat, laporan multi-dimensi | Problem 1: Analisis Tren & Penjualan Harian | Modul ringkasan otomatis laporan | **Selesai** |
| **3. Publik & panduan** | Katalog, onboarding, PWA | Endpoint publik & katalog | Katalog publik hero video, Modal Panduan Onboarding (`UserGuideModal`), PWA | Problem 2: Peramalan Permintaan Stok (Forecasting) | Template caption & deskripsi promo | **Selesai** |
| **4. Cerdas & DS** | Analitik lanjutan, Gen AI & Streamlit Cloud | Endpoint `/analytics/*` & `/ai/*` (PR #25, #39, #41) | `AiChatModal`, `PromoCaptionModal`, sinkronisasi kartu DS & simulator restok (PR #31, #34) | Riset 2.208 transaksi (`notebooks/`), `rf_demand_model`, JSON `output/`, `dashboard/dashboard.py` & deploy `azizah-frozen-food-dashboard.streamlit.app` (`ds-fasttrack`) | Layanan FastAPI `generative-ai-service` & integrasi function calling JSON | **Selesai / Terintegrasi** |
| **5. Uji & serah terima**| UAT, finalisasi, dokumentasi | Finalisasi backend & skema Prisma Neon (PR #41) | Sinkronisasi katalog publik penuh, Hold Cart, Multi-Item WA Cart + Maps, dan 0 error Oxlint | Dokumentasi metrik, model `rf_demand_model`, dan `requirements.txt` terkunci | Evaluasi output & safety guardrail | **Menuju Final** |

Titik kendali (checkpoint):
- **CP1** (Fase 1 Selesai): Login kasir/owner berjalan, database PostgreSQL Neon ter-seed dan tersambung penuh ke CRUD produk & kategori via REST API.
- **CP2** (Fase 2 Selesai): POS kasir responsif, cetak struk thermal 58/80mm, serta ekspor spreadsheet Excel (.xls) berwarna berjalan mulus.
- **CP3** (Fase 3 Selesai): Modal Panduan Pengguna onboarding interaktif pertama kali aktif, foto produk otomatis terkompresi WebP di browser, dan etalase publik siap pakai.
- **CP4** (Fase 4 Berjalan): Riset Data Science (Problem 1, 2, dan 3 - Simulator Restok ML Random Forest) berhasil dimodelkan dan divisualisasikan pada Dasbor Streamlit multi-tab.
- **CP5** (Fase 5 Menjelang Demo): UAT bersama Ibu Ratna Wati dan serah terima aplikasi.

---

## 20. Risiko dan Asumsi

### 20.1 Asumsi
1. Pemilik dan pegawai punya HP dengan internet yang cukup stabil saat berjualan (sesuai wawancara).
2. Semua transaksi akan dimasukkan ke sistem. Jika tidak, laporan dan analitik tidak mencerminkan penjualan sebenarnya.
3. Daftar produk, harga, dan foto bisa disediakan UMKM untuk data awal.
4. Skala usaha kecil (puluhan produk, puluhan sampai ratusan transaksi per hari), sehingga infrastruktur sederhana sudah cukup.
5. Satu toko dan satu lokasi.

### 20.2 Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Internet putus saat transaksi | Transaksi tidak bisa disimpan | Pesan error jelas, keranjang tidak hilang, pertimbangkan antrean offline sederhana di tahap lanjut |
| Pengguna tidak terbiasa aplikasi | Aplikasi tidak dipakai | Fitur panduan, UI sederhana, pendampingan saat demo |
| Transaksi tidak semuanya dicatat | Laporan dan insight tidak akurat | Peringatan di halaman laporan, edukasi saat demo |
| Data terlalu sedikit untuk analitik | Saran restok tidak andal | Metode sederhana, tampilkan tingkat keyakinan, jangan dipaksakan |
| Scope terlalu besar untuk waktu capstone | Fitur tidak selesai | Prioritas P0/P1/P2, fitur cerdas bisa menyusul setelah inti stabil |
| Jawaban AI salah atau mengarang | Pemilik salah keputusan | Angka dari DB, set uji, label AI, fitur read-only |
| Biaya LLM | Anggaran capstone terlampaui | Rate limit, cache, pilih model ekonomis |
| Perbedaan perilaku PWA di iOS | Fitur pasang ke layar utama berbeda | Uji di iPhone nyata, panduan terpisah iOS |
| Kebocoran data atau akses tidak sah | Kerugian usaha | Auth, role, rate limit, HTTPS, audit log |
| Perubahan harga membuat riwayat berubah | Laporan tidak konsisten | Harga disimpan sebagai snapshot di item transaksi |
| Ketergantungan antar role menghambat | Jadwal molor | Kontrak API dini, mock API, data tiruan |

### 20.3 Pertanyaan terbuka (perlu konfirmasi dengan UMKM)
1. Apakah pegawai boleh menambah produk dan restok, atau hanya pemilik?
2. Metode pembayaran apa saja yang dipakai (tunai saja, transfer, QRIS)?
3. Apakah ada satuan jual selain pcs (bungkus, kg, pack)? Apakah satu produk punya beberapa ukuran dan harga?
4. Apakah ada harga berbeda untuk pelanggan tertentu (grosir/eceran) atau diskon?
5. Apakah pemilik ingin struk dibagikan ke pembeli (misalnya via WhatsApp)?
6. Apakah stok publik cukup "Tersedia/Habis", atau ingin menampilkan jumlah sisa?
7. Berapa lama biasanya pemesanan ulang ke pemasok (lead time) untuk saran restok?
8. Apakah ada data restok dan penjualan lama yang bisa dipakai sebagai data awal?
9. Perlu ada nama domain khusus atau cukup link dari platform deploy?

---

## 21. Lampiran

### 21.1 Pemetaan hasil wawancara ke fitur

| Temuan wawancara | Fitur yang menjawab | Kode |
|---|---|---|
| Harga keliru saat transaksi | Kasir dengan harga otomatis dari database | FR-POS-01, 04 |
| Hitung manual pakai kalkulator | Total otomatis | FR-POS-03 |
| Stok dicatat manual di buku/HP | Stok terpotong otomatis, riwayat stok | FR-POS-07, FR-PRD-06 |
| Ubah data produk dan kabari lisan | Halaman admin produk | FR-PRD-01 sampai 04 |
| Pendapatan harian sulit direkap | Laporan pendapatan per periode | FR-RPT-03 |
| Pelanggan media sosial sering tanya stok | Katalog publik dengan status stok | FR-PUB-02, 03 |
| Pengguna di HP Android dan iOS | Web responsif, PWA, panduan terpisah | FR-GUIDE-02, 03 |
| Pemilik dan pegawai berbeda hak akses | Role owner dan staff | FR-AUTH-06 |
| Katalog tanpa login dan tanpa data pribadi | Halaman publik tanpa akun | FR-PUB-06 |
| Rekomendasi AI sebagai tahap lanjutan | Modul Data Science dan Gen AI | FR-DS, FR-AI |
| Pengguna perlu tahu cara membuka aplikasi | Fitur panduan | FR-GUIDE-01 sampai 07 |

### 21.2 Glosarium

| Istilah | Arti sederhana |
|---|---|
| PRD | Dokumen yang menjelaskan apa yang akan dibuat dan mengapa |
| MVP | Versi pertama yang sudah bisa dipakai untuk fungsi inti |
| PWA | Situs web yang bisa dipasang di layar utama HP seperti aplikasi |
| API | Jalur komunikasi antara tampilan (frontend) dan server (backend) |
| ERD | Gambar hubungan antar tabel database |
| JWT | Token tanda login yang dikirim di setiap permintaan |
| Atomik | Beberapa langkah dianggap satu kesatuan: semua berhasil atau semua dibatalkan |
| Snapshot harga | Harga yang "difoto" saat transaksi agar tidak berubah walau harga produk diganti |
| ABC Analysis | Pengelompokan produk menurut kontribusi pendapatan |
| Safety stock | Cadangan stok untuk jaga-jaga penjualan lebih tinggi dari biasanya |
| Lead time | Lama waktu dari pesan ke pemasok sampai barang datang |
| LLM | Model bahasa besar, teknologi di balik asisten AI |
| Tool calling | LLM memilih fungsi tertentu untuk mengambil data, bukan menebak |
| Prompt injection | Upaya menyisipkan instruksi tersembunyi agar AI berperilaku tidak semestinya |

### 21.3 Checklist kesiapan sebelum demo ke UMKM
- [ ] Data produk asli (nama, harga, foto) sudah dimasukkan.
- [ ] Akun owner dan minimal satu akun pegawai dibuat.
- [ ] Link aplikasi dan QR code siap dibagikan.
- [ ] Tampilan responsif web (desktop lebar, tablet, HP Android dan iOS) sudah diuji di berbagai perangkat.
- [ ] Skenario UAT-01 sampai UAT-08 sudah dicoba tim.
- [ ] Backup database aktif.
- [ ] Tim menyampaikan bahwa aplikasi adalah prototipe dan adopsinya opsional.
- [ ] Peringatan bahwa laporan hanya akurat bila semua transaksi dicatat sudah disampaikan.

---

*Dokumen ini disusun berdasarkan hasil wawancara terkonfirmasi dengan Ibu Ratna Wati pada 7 Oktober 2026. Isi dapat direvisi seiring masukan tim dan UMKM.*
