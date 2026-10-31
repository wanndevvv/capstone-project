# Project Context — Frozen Food Azizah

## Tujuan Proyek
Aplikasi kasir digital berbasis web (PWA) untuk UMKM Frozen Food Azizah yang mencakup kasir, manajemen produk/stok, laporan pendapatan, katalog publik, serta fitur Data Science & Gen AI (capstone Asah 2026).

## Stack dan Cara Menjalankan
- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Oxlint.
  - Jalankan: `cd frontend && npm install && npm run dev` (default di port 5173).
- **Backend & DB**: Node.js, Express, Prisma ORM, PostgreSQL (belum diinisialisasi).
- **Analitik & AI**: Python (FastAPI/EDA), LLM API (belum diinisialisasi).

## Struktur Folder
```
capstone-project/
├── backend/          # Node.js + Express API (masih kosong, hanya .gitkeep)
├── frontend/         # React 19 + Vite + Tailwind CSS v4 (starter template)
│   ├── src/          # Entry point (main.jsx, App.jsx, index.css)
│   └── package.json  # Script dev, build, lint (oxlint)
└── docs/             # PRD_Frozen_Food_Azizah.md & PROJECT_CONTEXT.md
```

## Alur Utama (Rencana PRD)
1. **Kasir**: pilih item → kalkulasi total otomatis → konfirmasi bayar → stok terpotong.
2. **Manajemen Produk**: CRUD produk & stok via dashboard pemilik.
3. **Laporan & Katalog**: kalkulasi pendapatan per periode & katalog publik tanpa login.
4. **Fitur Cerdas (P2)**: rekomendasi restok (DS) dan asisten tanya-jawab / insight (Gen AI).

## Modul / Fungsi Penting
- `frontend/src/App.jsx`: Tampilan counter default Vite starter (belum ada UI bisnis).
- `frontend/src/index.css`: Injeksi styling `@import "tailwindcss";`.
- `frontend/vite.config.js`: Konfigurasi plugin React & Tailwind CSS v4.

## Konvensi yang Dipakai
- Monorepo folder terpisah: `frontend/`, `backend/`, `docs/`.
- Styling frontend memakai utility Tailwind CSS v4. Linter menggunakan `oxlint`.
- Nominal uang disimpan integer (IDR). Waktu disimpan UTC, ditampilkan format WITA.

## Hal yang Belum Jelas atau Berisiko
- Frontend belum dipasang React Router, Zustand, atau TanStack Query sesuai PRD.
- Backend dan skema database (Prisma) belum dibuat sama sekali.
- Layanan hosting (Vercel/Railway/Render) dan database belum dikonfigurasi.

## Pekerjaan Terakhir dan TODO
- **Pekerjaan terakhir**: Setup boilerplate frontend React 19 + Vite + Tailwind CSS v4.
- **TODO**: Setup routing dan komponen dasar UI frontend, inisialisasi Express & Prisma di `backend/`, konfigurasi koneksi database.

## Commit Terakhir
`3ebf4a5` — setup frontend React + Vite + Tailwind CSS v4

## Tanggal Pembaruan
2026-10-31
