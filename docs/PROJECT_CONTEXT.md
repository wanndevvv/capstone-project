# Project Context — Frozen Food Azizah

## Tujuan Proyek
Aplikasi kasir digital berbasis web untuk UMKM Frozen Food Azizah yang mencakup kasir POS, manajemen produk/stok, laporan omset, katalog publik modern, serta fitur Data Science & Gen AI (capstone Asah 2026).

## Profil UMKM & Lokasi Gerai
- **Nama Usaha**: Toko Frozen Food Azizah
- **Pemilik**: Ibu Ratna Wati
- **Alamat Resmi**: Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah 73583
- **Zona Waktu**: WIB (UTC+7)
- **Jam Operasional**: Setiap Hari, 08:00 - 21:00 WIB
- **Peta Lokasi**: Terintegrasi Google Maps interaktif & WhatsApp direct ordering

## Stack dan Cara Menjalankan
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide React, Oxlint.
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
│   │   │   ├── Header.jsx       # Floating pill navbar sticky + hamburger menu mobile
│   │   │   ├── Footer.jsx       # Footer profesional F&B dan identitas UMKM Kapuas
│   │   │   └── BottomNav.jsx    # Navigasi bawah khusus kasir mobile
│   │   └── ui/
│   │       ├── Badge.jsx        # Komponen badge status
│   │       ├── Button.jsx       # Tombol varian & ukuran
│   │       ├── Card.jsx         # Kontainer card modern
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
│   │   ├── CatalogPage.jsx      # Beranda & katalog publik (inspirasi Belfoods + Maps)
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
   - Showcase video gerai UMKM Toko Azizah berputar otomatis (loop).
   - Filter varian olahan (Nugget & Sosis, Dimsum, Bakso, Kentang).
   - Katalog produk dengan indikator stok otomatis & tombol pesan via WhatsApp.
   - Seksi "Kontak & Lokasi Toko Kami" dengan kartu informasi toko dan iframe interaktif Google Maps di Lupak Dalam, Kapuas Kuala.
2. **Navigasi Sticky Responsif**:
   - Floating pill dark navbar yang selalu mengikuti scroll (`sticky top-3 sm:top-5 z-50`).
   - Tombol hamburger responsif untuk perangkat mobile dengan drawer menu mengambang.
3. **Kasir POS (`/kasir`)**: Pilih item → kalkulasi total otomatis → konfirmasi bayar QRIS/Tunai/BCA → stok terpotong.
4. **Manajemen Produk (`/produk`)**: CRUD produk & stok, peringatan stok menipis/habis, modal restok cepat.
5. **Riwayat Transaksi (`/riwayat`)**: Log transaksi kasir, filter metode bayar, struk belanja cetak/modal.
6. **Laporan & Omset (`/laporan`)**: Khusus Owner — rekap pendapatan harian, mingguan, bulanan, margin laba, dan grafik tren penjualan.

## Konvensi yang Dipakai
- Monorepo folder terpisah: `frontend/`, `backend/`, `docs/`.
- Developer bekerja strictly pada scope **Frontend** di branch `feat/frontend-foundation`.
- Styling frontend memakai utility Tailwind CSS v4 dengan background putih/bersih dan `InteractiveGrid` 21st.dev di seluruh viewport layar.
- Widescreen desktop layout: `max-w-[1536px] 2xl:max-w-[1680px]` sehingga proporsional dan tidak sempit di tengah.
- Nominal uang disimpan integer (IDR). Waktu disimpan UTC, ditampilkan format WIB (UTC+7).

## Pekerjaan Terakhir dan TODO
- **Pekerjaan terakhir**:
  - Implementasi video looping toko UMKM di Hero section.
  - Implementasi seksi "Kontak & Lokasi Toko Kami" dengan kartu profil dan Google Maps interaktif.
  - Sticky floating pill header dengan mobile hamburger menu drawer.
  - Pembaruan seluruh alamat ke Jl. Keramat RT 05, Lupak Dalam, Kapuas Kuala, Kalteng.
  - Pembersihan komponen mati dan update PRD & Project Context.
- **TODO Selanjutnya**:
  - Review oleh user dan persiapan merge branch ke branch utama (main/develop).
  - Integrasi backend REST API saat tim backend selesai membuat service API.

## Tanggal Pembaruan
2026-11-01
