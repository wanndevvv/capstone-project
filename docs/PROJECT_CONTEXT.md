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
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide React, Oxlint.
  - Tipografi Global: **Poppins** (weights 300, 400, 500, 600, 700, 800) untuk seluruh antarmuka.
  - Jalankan: `cd frontend && npm install && npm run dev` (default di port 5173).
  - Lint: `npm --prefix frontend run lint` (`oxlint`).
  - Build: `npm --prefix frontend run build` (`vite build`).
- **Backend & DB**: Node.js, Express, Prisma ORM, PostgreSQL (dalam tahap persiapan tim backend).
- **Analitik & AI**: Python (FastAPI/EDA), LLM API (dalam tahap persiapan tim Data Science & Gen AI).

## Struktur Folder Frontend (`feat/frontend-foundation`)
```
frontend/
├── public/
│   ├── logo-azizah.png          # Logo resmi transparan Toko Azizah
│   └── toko_azizah_hero.mp4     # Video gerai toko UMKM untuk looping hero showcase
├── src/
│   ├── assets/                  # Aset gambar & logo resmi
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.jsx     # Shell tata letak widescreen + InteractiveGrid global
│   │   │   ├── Header.jsx       # Floating pill navbar frosted glass (gaya SAFEGRID) + hamburger drawer
│   │   │   ├── Footer.jsx       # Footer profesional F&B dan identitas UMKM Kapuas
│   │   │   └── BottomNav.jsx    # Navigasi bawah khusus kasir mobile
│   │   └── ui/
│   │       ├── Badge.jsx        # Komponen badge status
│   │       ├── Button.jsx       # Tombol varian & ukuran
│   │       ├── Card.jsx         # Kontainer card modern berestetika bersih (bebas AI slop)
│   │       ├── EmptyState.jsx   # Status kosong pencarian produk
│   │       ├── Input.jsx        # Field input pencarian & form
│   │       ├── interactive-grid.jsx # 21st.dev interactive canvas grid background
│   │       └── Modal.jsx        # Dialog modal restok & struk
│   ├── context/
│   │   ├── AuthContext.jsx      # Provider otentikasi mock
│   │   ├── auth-context-def.js  # Definisi konteks otentikasi
│   │   └── useAuth.js           # Custom hook useAuth
│   ├── data/
│   │   └── mockData.js          # Mock data resmi UMKM Kapuas, produk, dan transaksi
│   ├── pages/
│   │   ├── CatalogPage.jsx      # Beranda publik: Hero video full-bleed, Tentang Kami, Katalog, Keunggulan, Kontak & Maps
│   │   ├── CashierPage.jsx      # Kasir POS digital
│   │   ├── ProductsPage.jsx     # Manajemen produk & stok
│   │   ├── HistoryPage.jsx      # Riwayat transaksi & cetak struk
│   │   ├── ReportsPage.jsx      # Laporan pendapatan & omset toko
│   │   ├── LoginPage.jsx        # Login simulasi staf & pemilik
│   │   └── NotFoundPage.jsx     # Halaman 404
│   ├── routes/
│   │   ├── AppRoutes.jsx        # Router aplikasi
│   │   └── ProtectedRoute.jsx   # Pengaman rute internal
│   └── utils/
│       └── formatters.js        # Formatter mata uang Rupiah & status stok
```

## Alur Utama Aplikasi
1. **Etalase Publik (`/`)**:
   - **Hero Section Full-Bleed Video**: Video gerai toko UMKM Toko Azizah berputar otomatis (looping) membentang penuh edge-to-edge dengan kecerahan alami (tidak gelap), scrim ambient lembut, tipografi Poppins besar tebal, serta counter bukti sosial tanpa bintang (`1.000+ Keluarga Kapuas Memilih Toko Azizah`).
   - **Navigasi Kapsul Frosted Glass (Inspirasi SAFEGRID)**: Header mengambang transparan di dalam hero section dengan menu `Home`, `Katalog`, `Tentang Kami`, `Keunggulan`, dan `Kontak & Lokasi`. Menu "Varian" dilebur karena varian sudah menjadi bagian dari filter katalog.
   - **Seksi "Tentang Kami" (`#tentang`)**: Profil resmi UMKM Frozen Food Azizah, pemilik Ibu Ratna Wati, komitmen 100% Halal MUI, suhu beku -18°C terjaga, serta harga bersahabat warga Kapuas.
   - **Katalog Produk Interaktif (`#katalog`)**: Filter kategori olahan, kartu produk bersih bebas AI slop dengan border slate halus, indikator stok, dan tombol direct order WhatsApp.
   - **Seksi "Keunggulan" (`#keunggulan`)**: Standar mutu rantai dingin, kebersihan, dan pengantaran cepat.
   - **Seksi "Kontak & Lokasi Toko Kami" (`#kontak`)**: Kartu informasi profil toko lengkap dan peta interaktif Google Maps di Lupak Dalam RT 05.
2. **Navigasi Sticky Responsif**:
   - Floating pill header yang selalu mengikuti scroll (`sticky top-3 sm:top-5 z-50`).
   - Tombol hamburger responsif untuk perangkat mobile dengan drawer menu mengambang cerah.
3. **Kasir POS (`/kasir`)**: Pilih item → kalkulasi total otomatis → konfirmasi bayar QRIS/Tunai/BCA → stok terpotong.
4. **Manajemen Produk (`/produk`)**: CRUD produk & stok, peringatan stok menipis/habis, modal restok cepat.
5. **Riwayat Transaksi (`/riwayat`)**: Log transaksi kasir, filter metode bayar, struk belanja cetak/modal.
6. **Laporan & Omset (`/laporan`)**: Khusus Owner — rekap pendapatan harian, mingguan, bulanan, margin laba, dan grafik tren penjualan.

## Konvensi Desain UI/UX & Gaya Bebas AI Slop
- **Tipografi**: Poppins di seluruh elemen antarmuka (`font-family: 'Poppins', sans-serif`).
- **Warna & Permukaan**: Putih bersih (`#ffffff`), Slate netral (`slate-900` judul, `slate-600` deskripsi), biru aksen toko (`blue-600`), dan emerald pemesanan WA (`emerald-600`). Menghindari gradien neon atau efek AI slop yang berlebihan.
- **Kartu & Komponen**: Garis batas slate tipis (`border-slate-200`), bayangan taktil natural (`shadow-xs` / `shadow-sm`), radius melengkung halus (`rounded-2xl` & `rounded-3xl`).
- **Interactive Grid**: Background grid interaktif 21st.dev aktif di seluruh body viewport.

## Pekerjaan Terakhir dan Status
- **Pekerjaan yang telah diselesaikan**:
  - Hero Section full-bleed edge-to-edge dengan video natural tanpa dark filter.
  - Floating pill header frosted glass transparan terinspirasi SAFEGRID dengan menu "Tentang Kami".
  - Seksi baru "Tentang Kami" lengkap dengan profil UMKM Ibu Ratna Wati di Lupak Dalam.
  - Standardisasi tipografi Poppins di seluruh aplikasi.
  - Perbaikan dan pembersihan kode (0 warning, 0 error pada Oxlint dan Vite build).
- **Status Branch**:
  - Dikerjakan secara independen di branch `feat/frontend-foundation`.
  - Tidak mengganggu folder backend, data science, atau AI. Siap dimerge oleh user ke repository utama.

## Tanggal Pembaruan
2026-11-01
