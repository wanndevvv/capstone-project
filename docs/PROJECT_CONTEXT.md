# Project Context — Frozen Food Azizah

## Tujuan Proyek
Aplikasi kasir digital berbasis web untuk UMKM Frozen Food Azizah yang mencakup kasir POS, manajemen produk/stok, laporan omset, etalase publik modern, profil usaha "Tentang Kami", serta fitur Data Science & Gen AI (capstone Asah 2026).

## Profil UMKM & Lokasi Gerai
- **Nama Usaha**: Toko Frozen Food Azizah
- **Pemilik**: Ibu Ratna Wati
- **Alamat Resmi**: Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583
- **Zona Waktu**: WIB (UTC+7)
- **Jam Operasional**: Setiap Hari, 08:00 - 21:00 WIB
- **Peta Lokasi**: Terintegrasi Google Maps interaktif & WhatsApp direct ordering

## Stack dan Cara Menjalankan
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Framer Motion, Lucide React, Oxlint.
  - Tipografi Global: **Poppins** (weights 300, 400, 500, 600, 700, 800) untuk seluruh antarmuka.
  - PWA: Web App Manifest (`manifest.webmanifest`), Apple Touch Icon & iOS Mobile Web App Capable.
  - Animasi Interaktif: **Framer Motion** untuk entrance stagger, viewport reveals, dan hover lift pada seluruh card dan section.
  - Jalankan: `cd frontend && npm install && npm run dev` (default di port 5173).
  - Lint: `npm --prefix frontend run lint` (`oxlint`).
  - Build: `npm --prefix frontend run build` (`vite build`).
- **Backend & DB**: Node.js, Express, Prisma ORM, PostgreSQL (dalam tahap persiapan tim backend — frontend menggunakan mock terisolasi yang siap diganti endpoint API).
- **Analitik & AI**: Python (FastAPI/EDA), LLM API (dalam tahap persiapan tim Data Science & Gen AI).

## Struktur Folder Frontend (`feat/frontend-enhancements`)
```
frontend/
├── public/
│   ├── logo-azizah.png          # Logo resmi transparan Toko Azizah
│   ├── toko_azizah_hero.mp4     # Video gerai toko UMKM untuk looping hero showcase
│   └── manifest.webmanifest     # Konfigurasi PWA (Progressive Web App)
├── src/
│   ├── assets/                  # Aset gambar & logo resmi
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.jsx     # Shell tata letak widescreen + InteractiveGrid global
│   │   │   ├── Header.jsx       # Floating pill navbar frosted glass (gaya SAFEGRID) + hamburger drawer
│   │   │   ├── Footer.jsx       # Footer profesional F&B dan identitas UMKM Kapuas
│   │   │   └── BottomNav.jsx    # Navigasi bawah khusus kasir mobile
│   │   └── ui/
│   │       ├── Badge.jsx        # Komponen badge status (desain natural non-AI, kapsul putih kontras)
│   │       ├── Button.jsx       # Tombol varian & ukuran
│   │       ├── Card.jsx         # Kontainer card modern berestetika bersih (bebas AI slop)
│   │       ├── EmptyState.jsx   # Status kosong pencarian produk
│   │       ├── Input.jsx        # Field input pencarian & form
│   │       ├── interactive-grid.jsx # 21st.dev interactive canvas grid background
│   │       ├── avatar.jsx       # Avatar Radix UI untuk profil pengguna & pemberi ulasan
│   │       ├── infinite-slider.jsx  # Slider vertikal loop tak hingga untuk testimoni
│   │       ├── testimonials-6.jsx   # Seksi testimoni pelanggan autentik Kapuas
│   │       └── Modal.jsx        # Dialog modal restok, struk, dan form kelola
│   ├── context/
│   │   ├── AuthContext.jsx      # Provider otentikasi mock
│   │   ├── auth-context-def.js  # Definisi konteks otentikasi
│   │   ├── useAuth.js           # Custom hook useAuth
│   │   ├── TransactionContext.jsx # Provider state CRUD riwayat transaksi kasir
│   │   ├── transaction-context-def.js # Definisi konteks transaksi
│   │   └── useTransactions.js   # Custom hook useTransactions
│   ├── data/
│   │   └── mockData.js          # Mock data resmi UMKM Kapuas, produk, dan transaksi
│   ├── pages/
│   │   ├── CatalogPage.jsx      # Beranda publik: Hero video adaptif mobile/tablet, Katalog, Keunggulan, Tentang Kami (2 Kolom: Profil & Testimoni), 3 Langkah Memesan Proporsional, Kontak & Maps
│   │   ├── CashierPage.jsx      # Kasir POS digital (responsif tablet: 7:5 split screen)
│   │   ├── ProductsPage.jsx     # Manajemen produk, mutasi stok (FR-PRD-06), dan kategori (FR-PRD-10)
│   │   ├── HistoryPage.jsx      # Riwayat transaksi CRUD, ekspor CSV (FR-RPT-07), & cetak struk
│   │   ├── ReportsPage.jsx      # Laporan pendapatan, kelola pegawai kasir (FR-AUTH-04), & ekspor CSV
│   │   ├── LoginPage.jsx        # Login simulasi staf & pemilik (bersih bebas navbar, tombol kembali ke beranda)
│   │   └── NotFoundPage.jsx     # Halaman 404
│   ├── routes/
│   │   ├── AppRoutes.jsx        # Router aplikasi
│   │   └── ProtectedRoute.jsx   # Pengaman rute internal
│   └── utils/
│       ├── csvExport.js         # Generator ekspor file CSV kompatibel Microsoft Excel (UTF-8 BOM)
│       └── formatters.js        # Formatter mata uang Rupiah & status stok
```

## Alur Utama Aplikasi
1. **Etalase Publik (`/`)**:
   - **Hero Section Full-Bleed Video (#beranda)**: Video gerai toko UMKM Toko Azizah berputar otomatis (looping) membentang penuh edge-to-edge dengan pencahayaan alami asli. Card berlebih dan pill bukti sosial dibersihkan untuk tampilan hero yang bersih, fokus, dan sinematik. Pada perangkat mobile & tablet, video menggunakan `object-contain` dengan ambient backdrop blur halus sehingga seluruh fasad toko terlihat penuh tanpa terpotong.
   - **Navigasi Kapsul Frosted Glass Terpusat**: Header sticky mengambang di tengah layar dengan layout seimbang. Tombol Pesan WA dan Masuk Staf seragam bergaya frosted glass transparan.
   - **Urutan Menu & Section Selaras**:
     1. Beranda (`#beranda`)
     2. Katalog (`#katalog`)
     3. Keunggulan (`#keunggulan`)
     4. Tentang Kami (`#tentang`)
     5. Kontak & Lokasi (`#kontak`)
   - **Smooth Scrolling & Active State**: Klik menu memicu pergeseran halus dan penanda aktif otomatis saat di-scroll.
   - **Animasi Framer Motion**: Seluruh kartu kategori, kartu produk, keunggulan, tentang kami, dan peta lokasi dianimasikan dengan fade-in, stagger, dan hover elevation.
2. **Navigasi Sticky Responsif**:
   - Floating pill header yang selalu mengikuti scroll (`sticky top-3 sm:top-5 z-50`).
   - Desain navbar kasir dan owner dibuat identik sama persis (Kasir POS, Produk & Stok, Riwayat Transaksi, Laporan Omset, Etalase Toko) dalam 1 baris tanpa wrapping teks.
   - Tombol hamburger responsif untuk perangkat mobile dengan drawer menu mengambang cerah.
   - Dioptimalkan untuk tablet (768px-1024px) dengan padding ringkas sehingga tidak saling menumpuk.
3. **Kasir POS (`/kasir`)**:
   - Tampilan tablet-first: Pada layar tablet (iPad / Android Tab), layout langsung membagi area menjadi 7 kolom katalog produk di kiri dan 5 kolom keranjang belanja sticky di kanan.
   - Pilih item → kalkulasi total otomatis → kolom uang yang diterima **WAJIB DIISI** oleh kasir maupun owner sebelum transaksi bisa diselesaikan.
   - Validasi ketat uang kurang dan kembalian otomatis.
   - Transaksi tersimpan langsung ke riwayat penjualan.
4. **Manajemen Produk, Stok & Kategori (`/produk`)**:
   - Tab 1: Katalog Produk & CRUD (Tambah produk baru via modal dialog `FR-PRD-01`, restok cepat).
   - Tab 2: Riwayat Mutasi Stok (`FR-PRD-06`) untuk audit barang masuk/keluar lengkap dengan PIC dan catatan, disertai tombol Ekspor CSV.
   - Tab 3: Manajemen Kategori (`FR-PRD-10`) untuk pemilik menambah varian baru.
5. **Riwayat Transaksi (`/riwayat`)**:
   - CRUD Lengkap riwayat transaksi (Create manual, Read/detail struk, Update/edit koreksi salah pencet, dan Delete dengan dialog konfirmasi aman).
   - Tombol "Ekspor CSV" (`FR-RPT-07`) untuk mengunduh rekaman transaksi yang kompatibel dengan Microsoft Excel dan Google Sheets.
6. **Laporan, Omset & Kelola Pegawai (`/laporan`)**:
   - Rekap pendapatan harian, mingguan, bulanan, margin laba, dan grafik tren penjualan.
   - Tombol "Kelola Pegawai" (`FR-AUTH-04`) khusus akun Owner untuk menambah kasir baru, mereset password, dan menonaktifkan akun staf.
   - Tombol "Ekspor Laporan (CSV)" untuk unduhan laporan bisnis.

## Konvensi Desain UI/UX & Gaya Bebas AI Slop
- **Tipografi**: Poppins di seluruh elemen antarmuka (`font-family: 'Poppins', sans-serif`).
- **Warna & Permukaan**: Putih bersih (`#ffffff`), Slate netral (`slate-900` judul, `slate-600` deskripsi), biru aksen toko (`blue-600`), dan emerald pemesanan WA (`emerald-600`). Menghindari gradien neon atau efek AI slop yang berlebihan.
- **Kartu & Komponen**: Garis batas slate tipis (`border-slate-200`), bayangan taktil natural (`shadow-xs` / `shadow-sm`), radius melengkung halus (`rounded-2xl` & `rounded-3xl`).
- **Interactive Grid**: Background grid interaktif 21st.dev aktif di seluruh body viewport.

## Pekerjaan Terakhir dan Status
- **Pekerjaan yang telah diselesaikan (Branch `feat/frontend-enhancements`)**:
  - Konfigurasi PWA (Progressive Web App): `manifest.webmanifest`, meta tags mobile web app, Apple touch icon.
  - Utilitas Ekspor CSV mandiri berstandar RFC 4180 dengan UTF-8 BOM (`\uFEFF`) agar dibuka rapi di Microsoft Excel.
  - Fitur Ekspor CSV pada Riwayat Transaksi (`HistoryPage.jsx`) dan Laporan Omset (`ReportsPage.jsx`).
  - Fitur Mutasi Stok / Stock Movement Log (`FR-PRD-06`) di `ProductsPage.jsx` dengan tracking riwayat restok dan ekspor CSV.
  - Fitur Manajemen Kategori (`FR-PRD-10`) dan Modal Tambah Produk Baru (`FR-PRD-01`) di `ProductsPage.jsx`.
  - Fitur Manajemen Pegawai / Kasir Toko (`FR-AUTH-04`) di `ReportsPage.jsx` (tambah kasir, toggle aktif/nonaktif, reset password, persisten di local storage).
  - Optimasi Responsivitas Tablet (768px - 1024px) menyeluruh:
    - Hero video: ambient backdrop blur dan `object-contain` aktif di mobile dan tablet agar toko terlihat penuh.
    - Kasir POS: layout split-screen 7:5 pada tablet sehingga kasir tidak perlu scroll ke bawah untuk melihat keranjang pesanan.
    - Floating Header: penyesuaian padding dan gap tablet agar kapsul navigasi tetap terpusat dan tidak bertubrukan.
  - Pemisahan isolasi penuh antara frontend dan backend (folder `backend/` tidak disentuh sama sekali).
  - Kode bersih: 0 error / warning pada Oxlint dan build Vite sukses.

## Tanggal Pembaruan
2026-11-03
