# Website Management Frozen Food Azizah

Website pendamping bagi pemilik UMKM toko frozen food untuk **mengetahui produk apa yang paling laku, kapan harus restok, membaca ringkasan laporan penjualan dengan cepat, dan bertanya langsung dalam bahasa Indonesia** tanpa perlu paham spreadsheet atau analisis data.


---

## Latar Belakang & Masalah yang Diselesaikan

Banyak pemilik toko frozen food skala kecil menghadapi masalah yang mirip:

| Masalah | Dampak |
|---|---|
| Tidak tahu produk mana yang benar-benar laris | Modal tertahan di produk yang lambat terjual |
| Restok berdasarkan perkiraan/insting | Sering kehabisan stok produk laris atau menumpuk stok yang akhirnya kedaluwarsa |
| Catatan penjualan berantakan (buku tulis, chat, Excel) | Sulit melihat gambaran bisnis secara utuh |
| Tidak punya waktu/keahlian menganalisis data | Keputusan bisnis diambil tanpa data |

Karena frozen food punya **masa simpan terbatas dan biaya penyimpanan beku (listrik/freezer)**, kesalahan restok jauh lebih mahal dibanding produk biasa. Aplikasi ini dibuat untuk membantu mengambil keputusan yang lebih tepat dengan cara yang sederhana.

---

## Fitur Utama

1. [Rekomendasi Produk Terlaris](#1--rekomendasi-produk-terlaris)
2. [Saran Restok](#2--saran-restok)
3. [Ringkasan Laporan](#3--ringkasan-laporan)
4. [Asisten Tanya-Jawab Bahasa Indonesia](#4--asisten-tanya-jawab-bahasa-indonesia)

---

## 1.  Rekomendasi Produk Terlaris

### Apa yang dilakukan?
Menampilkan daftar produk dengan performa penjualan terbaik pada periode tertentu (harian, mingguan, bulanan), lengkap dengan alasan kenapa produk tersebut masuk daftar.

### Bagaimana cara kerjanya?
Produk **tidak hanya diurutkan dari jumlah terjual**. Sistem menghitung *skor performa* dari beberapa sinyal:

| Sinyal | Penjelasan | Contoh |
|---|---|---|
| **Volume terjual** | Total unit terjual pada periode | Nugget 500 g terjual 120 pcs |
| **Pendapatan** | Total omzet dari produk | Rp 3.600.000 |
| **Margin keuntungan** | Selisih harga jual dan harga beli | Margin 25% |
| **Tren** | Perbandingan dengan periode sebelumnya | Naik 18% dibanding minggu lalu |
| **Frekuensi transaksi** | Seberapa sering muncul di transaksi berbeda | Muncul di 85 dari 200 transaksi |

Contoh rumus skor (dapat disesuaikan di konfigurasi):

```
skor = (0.35 × volume_ternormalisasi)
     + (0.25 × pendapatan_ternormalisasi)
     + (0.20 × margin_ternormalisasi)
     + (0.20 × tren_ternormalisasi)
```

> Bobot di atas hanya contoh. Pemilik toko bisa memilih prioritas: *"paling banyak terjual"*, *"paling menguntungkan"*, atau *"paling cepat naik"*.

### Contoh keluaran

```
Top 3 Produk Terlaris Minggu Ini
1. Nugget Ayam 500 g     — 120 pcs  | Rp 3.600.000 | ▲ 18%
2. Sosis Sapi 1 kg       — 95 pcs   | Rp 4.275.000 | ▲ 5%
3. Dimsum Udang 20 pcs   — 80 pcs   | Rp 2.800.000 | ▼ 3%

Insight: Nugget Ayam naik konsisten 3 minggu berturut-turut.
```

### Manfaat bagi UMKM
- Tahu produk mana yang layak diprioritaskan di etalase dan promosi.
- Bisa membuat paket bundling dari produk terlaris.
- Menemukan produk "kurang laku" yang perlu didiskon atau dihentikan.

---

## 2. Saran Restok

### Apa yang dilakukan?
Memberi tahu **produk apa yang perlu dibeli lagi, berapa jumlahnya, dan kapan sebaiknya dipesan**, supaya stok tidak habis dan tidak berlebihan.

### Bagaimana cara kerjanya?

**Langkah 1 — Hitung rata-rata penjualan harian**

```
rata_rata_harian = total_terjual_n_hari_terakhir / n
```

**Langkah 2 — Tentukan titik pemesanan ulang (*reorder point*)**

```
reorder_point = (rata_rata_harian × lead_time_hari) + stok_pengaman
```

- `lead_time_hari`: lama waktu dari pesan ke supplier sampai barang tiba.
- `stok_pengaman`: cadangan untuk lonjakan permintaan, misalnya `rata_rata_harian × 2 hari`.

**Langkah 3 — Hitung jumlah restok yang disarankan**

```
jumlah_restok = (rata_rata_harian × target_hari_stok) − stok_saat_ini
```

- `target_hari_stok`: berapa hari stok ingin dijaga (misalnya 7 hari).
- Hasil dibatasi oleh **kapasitas freezer** dan **masa kedaluwarsa produk** agar tidak menumpuk.

**Langkah 4 — Tentukan tingkat urgensi**

| Status | Kondisi | Arti |
|---|---|---|
| 🔴 **Kritis** | Stok ≤ kebutuhan selama lead time | Pesan hari ini |
| 🟡 **Segera** | Stok ≤ reorder point | Pesan dalam 1–2 hari |
| 🟢 **Aman** | Stok di atas reorder point | Belum perlu restok |
| ⚪ **Berlebih** | Stok > kebutuhan melebihi masa simpan | Jangan restok, pertimbangkan promo |

**Faktor tambahan yang dipertimbangkan:**
- Tren musiman (misalnya menjelang Ramadan, Lebaran, Natal, tahun baru, atau hari libur).
- Tanggal kedaluwarsa (produk yang mendekati expired diprioritaskan terjual duluan — *FEFO*).
- Minimum order dari supplier.

### Contoh keluaran

```
Saran Restok Hari Ini
🔴 Nugget Ayam 500 g   | Stok: 12  | Habis ±2 hari | Pesan: 80 pcs
🟡 Sosis Sapi 1 kg     | Stok: 30  | Habis ±5 hari | Pesan: 50 pcs
⚪ Bakso Ikan 500 g    | Stok: 150 | Stok berlebih — tunda restok, buat promo
```

### Manfaat bagi UMKM
- Mengurangi risiko kehabisan produk laris (kehilangan penjualan).
- Mengurangi pemborosan akibat produk kedaluwarsa.
- Modal lebih efisien karena tidak tertahan di stok berlebih.

---

## 3. Ringkasan Laporan

### Apa yang dilakukan?
Mengubah data penjualan mentah menjadi **ringkasan singkat berbahasa Indonesia yang mudah dipahami**, tanpa perlu membaca tabel panjang.

### Isi ringkasan
- **Total omzet & jumlah transaksi** pada periode terpilih.
- **Perbandingan** dengan periode sebelumnya (naik/turun berapa persen).
- **Produk terlaris & produk paling lambat.**
- **Jam/hari tersibuk** penjualan.
- **Kondisi stok**: produk kritis dan produk berlebih.
- **Catatan & saran tindakan** (misalnya promo untuk produk lambat).

### Contoh keluaran

```
Ringkasan Minggu 1–7 Nov 2026

Omzet minggu ini Rp 18.450.000, naik 12% dari minggu lalu.
Terdapat 342 transaksi dengan rata-rata belanja Rp 53.900.

• Terlaris   : Nugget Ayam 500 g
• Terlambat  : Siomay Ikan 300 g (hanya terjual 4 pcs)
• Hari ramai : Sabtu & Minggu (±45% dari total penjualan)

Perlu perhatian:
- 3 produk stok kritis, segera restok.
- 2 produk stok berlebih dan mendekati kedaluwarsa, pertimbangkan diskon.
```

### Format keluaran
- Tampilan di dashboard (kartu ringkas + grafik).
- `TODO:` Ekspor ke PDF / Excel (opsional).

---

## 4. Asisten Tanya-Jawab Bahasa Indonesia

### Apa yang dilakukan?
Pemilik toko bisa **bertanya dengan bahasa sehari-hari**, dan asisten menjawab berdasarkan **data toko mereka sendiri**.

### Contoh pertanyaan yang bisa dijawab

| Kategori | Contoh pertanyaan |
|---|---|
| Penjualan | *"Produk apa yang paling laku bulan ini?"* |
| Stok | *"Stok apa yang mau habis?"* |
| Restok | *"Aku harus beli nugget berapa banyak minggu ini?"* |
| Laporan | *"Gimana penjualan minggu ini dibanding minggu lalu?"* |
| Keuntungan | *"Produk mana yang paling untung?"* |
| Saran | *"Produk apa yang sebaiknya aku diskon?"* |
| Bantuan | *"Cara menambah produk baru gimana?"* |

### Cara kerja singkat

```
Pertanyaan pengguna
        │
        ▼
Pahami maksud (intent) & ambil detail (produk, periode waktu)
        │
        ▼
Ambil data yang relevan dari database toko
        │
        ▼
Hitung / analisis (terlaris, restok, ringkasan)
        │
        ▼
Susun jawaban dalam bahasa Indonesia.
```


---

## Arsitektur Singkat

```
┌──────────────┐     ┌──────────────┐     ┌────────────────────┐
│  Frontend    │ ──▶ │   Backend    │ ──▶ │     Database       │
│  (Website)   │ ◀── │   (API)      │ ◀── │ produk, stok,      │
└──────────────┘     └──────┬───────┘     │ transaksi, supplier│
                            │             └────────────────────┘
              ┌─────────────┼─────────────────┐
              ▼             ▼                 ▼
        Modul Terlaris  Modul Restok   Modul Laporan
                            │
                            ▼
                  Asisten Tanya-Jawab (AI / NLP Bahasa Indonesia)
```

---

### Perbandingan Model Generative AI

cara menjalankan evaluasi :

```powershell

cd .\generative-ai-service


python -m evaluation.judge .\evaluation\results\answers_20261111_140237.json

```

| Model | RPM | TPM | RPD | Latensi rata-rata (ms) | Output token rata-rata |
|---|---|---|---|---|---|
| `Gemini-main(3.6 Flash)` | 5 | 250k | 20 | 17257.5 | 899.75 |
| `Gemini-alt(3.1 Flash Lite)` | 15 | 250k | 500 | 3132.5 | 732.5 |


| Model |  relevance | Actionability | Accuracy | Clarity | Skor rata-rata |
|---|---|---|---|---|---|
| `Gemini-main(3.6 Flash)` | 5.0 | 5.0 | 5.0 | 5.0 | 5.0 |
| `Gemini-alt(3.1 Flash Lite)` | 4.62 | 4.88 | 4.62 | 5.0 | 4.78 |

---

## Cara Menjalankan Proyek

Panduan berikut menjalankan **layanan AI FastAPI** secara lokal. Jalankan perintah dari PowerShell.

```powershell
# Dari root repository
cd .\generative-ai-service

# Buat dan aktifkan virtual environment Python
py -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install dependency
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

# Buat file konfigurasi lokal
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Buka .env dan isi GEMINI_API_KEY

# Jalankan API
python -m uvicorn app.main:app --reload
```

Jika PowerShell menolak aktivasi virtual environment, jalankan `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, lalu ulangi perintah aktivasi.

Isi `GEMINI_API_KEY` di file `.env` dengan API key Gemini milikmu sebelum menggunakan endpoint chat. Jangan unggah atau commit file `.env`. Model default dan model alternatif dapat diatur dengan `GEMINI_MODEL_MAIN`, `GEMINI_MODEL_ALT`, dan `DEFAULT_MODEL_KEY`.

Setelah server berjalan, buka:

- `http://127.0.0.1:8000/docs` untuk mencoba API lewat Swagger UI.
- `http://127.0.0.1:8000/health` untuk mengecek status layanan.
- `http://127.0.0.1:8000/models` untuk melihat pilihan model.

Hentikan server dengan `Ctrl+C` di terminal.

### Variabel Environment

| Variabel | Fungsi |
|---|---|
| `GEMINI_API_KEY` | API key Gemini yang dipakai endpoint chat |
| `GEMINI_MODEL_MAIN` | Model utama (default: `gemini-3.6-flash`) |
| `GEMINI_MODEL_ALT` | Model alternatif (default: `gemini-3.1-flash-lite`) |
| `DEFAULT_MODEL_KEY` | Konfigurasi model default (default: `gemini-main`) |

---

## Panduan Penggunaan Singkat

1. **Masukkan data produk** dan stok awal.
2. **Catat transaksi penjualan** (manual atau impor file CSV/Excel).
3. Buka **Dashboard** untuk melihat produk terlaris dan status stok.
4. Cek menu **Saran Restok** setiap hari sebelum memesan ke supplier.
5. Lihat **Ringkasan Laporan** mingguan/bulanan.
6. Gunakan **Asisten** kapan saja untuk bertanya.

---

## Batasan yang Perlu Diketahui

- Akurasi saran **bergantung pada kelengkapan dan kerapian data** yang dimasukkan. Semakin rutin pencatatan, semakin akurat saran.
- Saran restok menggunakan data historis dan belum memperhitungkan kejadian tak terduga (misalnya pemadaman listrik atau kenaikan harga mendadak).
- Pada toko baru dengan data sedikit, rekomendasi akan lebih umum sampai data cukup terkumpul.
- Jawaban asisten dapat keliru; pemilik toko disarankan memeriksa angka penting sebelum mengambil keputusan besar.


---

## Struktur file generative AI service


```text

generative-ai-service/
├── .env.example              # Contoh konfigurasi lokal. Salin menjadi .env dan isi API key;
│                             
├── requirements.txt          # Daftar dependency layanan dan evaluasi
│                             
├── README.md                 # Dokumentasi cara menjalankan API dan evaluasi model.
├── app/
│   ├── main.py               # Membuat aplikasi FastAPI, memasang router API, dan menyediakan
│   │                         # endpoint /health untuk mengecek status layanan.
│   ├── config.py             # Membaca konfigurasi dari environment/.env, seperti API key,
│   │                         # model utama dan alternatif, model default, serta batas riwayat.
│   ├── schemas.py            # Skema request dan response Pydantic. Mendefinisikan validasi
│   │                         # input chat dan bentuk data yang dikembalikan API.
│   ├── api/
│   │   ├── __init__.py       # Menandai folder api sebagai package Python.
│   │   └── routes.py         # Endpoint POST /chat dan GET /models. Mengatur request,
│   │                         # riwayat percakapan, pemilihan provider, dan response API.
│   └── services/
│       ├── __init__.py       # Menandai folder services sebagai package Python.
│       ├── prompts.py        # System prompt yang menetapkan peran dan aturan asisten bisnis.
│       └── llm/
│           ├── __init__.py   # Menandai folder llm sebagai package Python.
│           ├── registry.py   # Mendaftarkan konfigurasi model dan memilih provider melalui
│           │                 # get_provider(). Tambahkan entri di sini untuk membandingkan
│           │                 # konfigurasi model lain.
│           ├── base.py       # Kontrak umum LLMProvider dan bentuk hasil LLMResult, agar
│           │                 # endpoint tidak bergantung pada implementasi provider tertentu.
│           └── gemini.py     # Provider Gemini: mengirim prompt dan riwayat, mencoba ulang
│                             # saat gangguan server, serta mencatat latensi dan token.
├── data/
│   └── eval/
│       └── test_set.json     # Pertanyaan uji dan poin acuan untuk mengevaluasi jawaban model.
└── evaluation/
    ├── __init__.py           # Menandai folder evaluation sebagai package Python.
    ├── run_eval.py           # Menjalankan test set ke model terpilih dan menyimpan jawaban
    │                         # beserta metriknya ke evaluation/results/.
    ├── judge.py              # Menilai jawaban dengan model judge dan menghasilkan CSV detail
    │                         # serta ringkasan skor.
    └── results/              # Hasil evaluasi JSON dan CSV. File baru dibuat saat evaluasi
                              # dijalankan.
```

## cara jalanin project
Saya cek struktur proyek dan instruksi run-nya dulu, supaya langkahnya sesuai stack yang dipakai.

Requested chat rename
Completed with input: {
  "title": "Menjalankan project",
  "automatic": true
}

Find files matching `{README*,readme*,package.json,pnpm-lock.yaml,yarn.lock,package-lock.json,dock...`

Find files matching `**/{README*,package.json,pyproject.toml,requirements*.txt,.env.example,.env.s...`

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\package.json"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\frontend\\package.json"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\backend\\package.json"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\generative-ai-service\\README.md"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\generative-ai-service\\.env.example"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\backend\\.env.example"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\ds-service\\README.md"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\frontend\\README.md"
}

Find files matching `backend/prisma/**/*`

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\backend\\src\\App.js"
}

Search for `listen\(|VITE_|localhost|8000|3000|8501`

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\generative-ai-service\\requirements.txt"
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\ds-service\\requirements.txt"
}

Ada tiga aplikasi yang bisa dijalankan: frontend React, backend Express/Prisma, dan layanan Python (AI serta Streamlit). Saya cek konfigurasi database dan proxy agar perintah lengkapnya akurat.

Read , lines 1 to 40
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\backend\\prisma\\schema.prisma",
  "view_range": [
    1,
    40
  ]
}

Read 
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\frontend\\vite.config.js"
}

Read , lines 1 to 30
Completed with input: {
  "path": "C:\\Users\\alif\\capstone-project\\backend\\.env",
  "view_range": [
    1,
    30
  ]
}

Find files matching `generative-ai-service/.env`

Find files matching `backend/.env`

---

## Cara cepat menjalankan aplikasi web

Buka terminal **PowerShell** di root project:

```powershell
cd C:\Users\alif\capstone-project
npm run dev
```

Perintah ini otomatis:

- Copy `backend\.env.example` bila belum ada
- Install dependency frontend/backend
- Jalankan Prisma generate
- Jalankan backend + frontend

Buka:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Swagger: `http://localhost:3000/api-docs`

Prasyarat:

- Node.js dan npm
- Python
- Koneksi database PostgreSQL sudah disediakan di `backend\.env`

## Menjalankan layanan Generative AI

Terminal baru:

```powershell
cd C:\Users\alif\capstone-project\generative-ai-service
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Isi `GEMINI_API_KEY` pada `generative-ai-service/.env`, lalu buka:

- `http://127.0.0.1:8000/docs`
- `http://127.0.0.1:8000/health`

## Menjalankan dashboard Data Science

Terminal baru:

```powershell
cd C:\Users\alif\capstone-project
.\.venv\Scripts\python.exe -m pip install -r ds-service\requirements.txt
.\.venv\Scripts\python.exe -m streamlit run ds-service\dashboard\dashboard.py --server.port 8501
```

Buka `http://localhost:8501`.

Detail konfigurasi proyek ada di `README.md` dan `ds-service/README.md`.

---

> ### ⚠️ Caution
>
> File ini bersifat dinamis. cek secara berkala untuk update 

---