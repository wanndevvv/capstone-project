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
  - Animasi Interaktif: **Framer Motion** untuk entrance stagger, viewport reveals, dan hover lift pada seluruh card dan section.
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
│   │       ├── Badge.jsx        # Komponen badge status (desain natural non-AI, kapsul putih kontras)
│   │       ├── Button.jsx       # Tombol varian & ukuran
│   │       ├── Card.jsx         # Kontainer card modern berestetika bersih (bebas AI slop)
│   │       ├── EmptyState.jsx   # Status kosong pencarian produk
│   │       ├── Input.jsx        # Field input pencarian & form
│   │       ├── interactive-grid.jsx # 21st.dev interactive canvas grid background
│   │       ├── avatar.jsx       # Avatar Radix UI untuk profil pengguna & pemberi ulasan
│   │       ├── infinite-slider.jsx  # Slider vertikal loop tak hingga untuk testimoni
│   │       ├── testimonials-6.jsx   # Seksi testimoni pelanggan autentik Kapuas
│   │       └── Modal.jsx        # Dialog modal restok & struk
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
│   │   ├── CashierPage.jsx      # Kasir POS digital
│   │   ├── ProductsPage.jsx     # Manajemen produk & stok
│   │   ├── HistoryPage.jsx      # Riwayat transaksi CRUD & cetak struk
│   │   ├── ReportsPage.jsx      # Laporan pendapatan & omset toko
│   │   ├── LoginPage.jsx        # Login simulasi staf & pemilik (bersih bebas navbar, tombol kembali ke beranda)
│   │   └── NotFoundPage.jsx     # Halaman 404
│   ├── routes/
│   │   ├── AppRoutes.jsx        # Router aplikasi
│   │   └── ProtectedRoute.jsx   # Pengaman rute internal
│   └── utils/
│       └── formatters.js        # Formatter mata uang Rupiah & status stok
```

## Alur Utama Aplikasi
1. **Etalase Publik (`/`)**:
   - **Hero Section Full-Bleed Video (#beranda)**: Video gerai toko UMKM Toko Azizah berputar otomatis (looping) membentang penuh edge-to-edge dengan pencahayaan alami asli. Card berlebih dan pill bukti sosial dibersihkan untuk tampilan hero yang bersih, fokus, dan sinematik.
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
3. **Kasir POS (`/kasir`)**:
   - Pilih item → kalkulasi total otomatis → kolom uang yang diterima **WAJIB DIISI** oleh kasir maupun owner sebelum transaksi bisa diselesaikan.
   - Validasi ketat uang kurang dan kembalian otomatis.
   - Transaksi tersimpan langsung ke riwayat penjualan.
4. **Manajemen Produk (`/produk`)**: CRUD produk & stok, peringatan stok menipis/habis, modal restok cepat.
5. **Riwayat Transaksi (`/riwayat`)**:
   - CRUD Lengkap riwayat transaksi (Create manual, Read/detail struk, Update/edit koreksi salah pencet, dan Delete dengan dialog konfirmasi aman).
6. **Laporan & Omset (`/laporan`)**: Rekap pendapatan harian, mingguan, bulanan, margin laba, dan grafik tren penjualan.

## Konvensi Desain UI/UX & Gaya Bebas AI Slop
- **Tipografi**: Poppins di seluruh elemen antarmuka (`font-family: 'Poppins', sans-serif`).
- **Warna & Permukaan**: Putih bersih (`#ffffff`), Slate netral (`slate-900` judul, `slate-600` deskripsi), biru aksen toko (`blue-600`), dan emerald pemesanan WA (`emerald-600`). Menghindari gradien neon atau efek AI slop yang berlebihan.
- **Kartu & Komponen**: Garis batas slate tipis (`border-slate-200`), bayangan taktil natural (`shadow-xs` / `shadow-sm`), radius melengkung halus (`rounded-2xl` & `rounded-3xl`).
- **Interactive Grid**: Background grid interaktif 21st.dev aktif di seluruh body viewport.

## Pekerjaan Terakhir dan Status
- **Pekerjaan yang telah diselesaikan**:
  - Pemisahan tegas kapsul navbar mengambang (Floating Pill Navbar): Logo, Nav Menu, Pesan WA, dan Masuk Staf/Keluar dipisah secara mandiri dengan layout flex balanced (`flex-1` di kiri dan kanan) serta lebar kontainer lebar (`max-w-[1536px]`). Memastikan tombol Pesan WA dan menu operasional Owner/Kasir memiliki jarak renggang yang lega, tidak saling menempel atau bertubrukan (overlap).
  - Penyeragaman desain navbar Owner dan Kasir (layout 1 baris tanpa teks patah, 5 modul operasional seragam).
  - Posisi navbar desktop dipusatkan secara presisi (Dead-Center di tengah viewport) independen dari logo kiri dan tombol kanan, sehingga tidak lagi tampak miring/tertarik ke kiri.
  - Perbaikan navigasi Footer dengan dukungan tautan interaktif lengkap ke seluruh seksi etalase (`#beranda`, `#katalog`, `#keunggulan`, `#tentang`, `#kontak`) dan rute staf, dilengkapi auto smooth-scroll dan penanganan navigasi lintas-halaman yang handal.
  - Redesain ikon dan kartu informasi kontak di section Kontak & Lokasi: mengganti kotak pastel warna-warni AI slop (biru, hijau, ungu pastel) dengan badge putih taktil yang natural, grounded, dan elegan (`bg-white border-slate-200 text-slate-700 shadow-2xs`).
  - Validasi wajib isi untuk kolom uang diterima di Kasir POS (Owner & Kasir) sebelum transaksi diselesaikan.
  - Implementasi CRUD lengkap pada Riwayat Transaksi (Edit koreksi salah pencet, Hapus dengan modal konfirmasi proteksi, Tambah manual).
  - Manajemen state transaksi persisten via `TransactionContext`.
  - Kode bersih: 0 warning pada Oxlint dan build Vite sukses.
- **Status Branch**:
  - Dikerjakan secara independen di branch `feat/frontend-foundation`.
  - Tidak mengganggu folder backend, data science, atau AI. Siap dimerge oleh user ke repository utama.

## Tanggal Pembaruan
2026-11-01
