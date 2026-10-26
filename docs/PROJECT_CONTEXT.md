# Project Context — Frozen Food Azizah

## Tujuan Proyek

Aplikasi kasir digital berbasis web (PWA) untuk UMKM Frozen Food Azizah. Mencakup kasir, manajemen produk & stok, laporan pendapatan, katalog publik, serta fitur cerdas (Data Science & Gen AI). Dikembangkan sebagai capstone Asah 2026 (Dicoding × GoTo).

## Stack dan Cara Menjalankan

| Lapisan    | Teknologi                                |
|------------|------------------------------------------|
| Frontend   | React JS (Vite), Tailwind CSS, React Router, TanStack Query, Zustand |
| Backend    | Node.js, Express, Prisma ORM             |
| Database   | PostgreSQL                               |
| Auth       | JWT + bcrypt                             |
| Analitik   | Python (pandas, scikit-learn, FastAPI)    |
| Gen AI     | LLM API (Claude / Gemini) via backend    |
| Deploy     | Frontend: Vercel/Netlify — Backend: Railway/Render |

**Belum bisa dijalankan** — proyek masih di tahap perencanaan, belum ada kode aplikasi.

## Struktur Folder

```
capstone-project/
├── backend/          # Kode backend (Node.js + Express) — masih kosong
├── frontend/         # Kode frontend (React + Vite) — masih kosong
└── docs/
    ├── PRD_Frozen_Food_Azizah.md   # PRD lengkap (~1564 baris)
    ├── README.md                   # Kosong, belum diisi
    └── PROJECT_CONTEXT.md          # File ini
```

## Alur Utama (dari PRD)

1. **Kasir**: pegawai pilih produk → harga otomatis → hitung total → bayar → stok berkurang otomatis.
2. **Manajemen produk**: pemilik CRUD produk (nama, harga, foto, stok) tanpa ubah kode.
3. **Laporan**: pendapatan tercatat dari transaksi, bisa difilter per periode.
4. **Katalog publik**: pelanggan lihat produk, harga, dan status stok tanpa login.
5. **Panduan**: halaman publik cara buka & pasang PWA, tur pertama kali login.
6. **Fitur cerdas** (P2): rekomendasi produk terlaris, saran restok (DS), ringkasan laporan & asisten tanya-jawab (Gen AI).

## Pembagian Role Tim

| Role | Tanggung Jawab |
|------|---------------|
| Role 1A — Frontend Developer | React, UI kasir, katalog, dashboard |
| Role 1B — Backend Developer  | Express API, Prisma, auth, transaksi |
| Role 2 — Data Science        | Analitik penjualan, saran restok, model |
| Role 3 — Gen AI Engineer     | Ringkasan AI, asisten tanya-jawab, deskripsi produk |

## Konvensi yang Dipakai

- Bahasa dokumen: Indonesia.
- PRD memakai format Markdown dengan tabel dan Mermaid ERD.
- Arsitektur: monorepo dengan pemisahan `frontend/`, `backend/`, `docs/`.
- Mata uang disimpan integer (rupiah). Waktu disimpan UTC, tampilkan WITA.

## Hal yang Belum Jelas atau Berisiko

- **Belum ada kode sama sekali** — semua folder masih kosong.
- `docs/README.md` kosong, belum ada panduan untuk kontributor.
- Struktur di PRD menyebut `apps/web/`, `apps/api/`, `apps/analytics/` (monorepo), tapi folder aktual pakai `frontend/` dan `backend/`. Perlu disepakati mana yang dipakai.
- Belum ada `package.json`, konfigurasi lint, atau setup CI/CD.
- Platform deploy dan database hosting belum ditentukan final.

## Pekerjaan Terakhir dan TODO

- Commit terakhir: push PRD Frozen Food Azizah.
- TODO: inisialisasi proyek frontend (Vite + React), backend (Express + Prisma), setup database, dan CI/CD.

## Commit Terakhir

`197b569` — push file prd froozen food azizah

## Tanggal Pembaruan

2026-10-27
