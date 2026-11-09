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
Susun jawaban dalam bahasa Indonesia yang sederhana
```

### Prinsip jawaban asisten
- **Berbahasa Indonesia santai namun jelas**, tidak memakai istilah teknis berlebihan.
- **Berdasarkan data toko**, bukan tebakan. Jika data tidak cukup, asisten akan jujur mengatakannya.
- **Menyertakan angka & alasan** supaya pemilik bisa memahami dasar sarannya.
- **Saran bersifat pendukung keputusan**; keputusan akhir tetap di tangan pemilik toko.

### Contoh percakapan

> **Pengguna:** Nugget minggu ini aman nggak stoknya?
>
> **Asisten:** Stok nugget ayam 500 g tinggal 12 pcs. Rata-rata terjual 40 pcs per hari, jadi diperkirakan habis dalam kurang dari 1 hari. Disarankan restok sekitar 80 pcs hari ini supaya cukup untuk 2 hari ke depan sambil menunggu pengiriman supplier.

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

## Teknologi yang Digunakan

> `TODO:` Sesuaikan dengan stack proyekmu.

| Bagian | Teknologi |
|---|---|
| Frontend | `TODO` (contoh: React / Next.js / Vue) |
| Backend | `TODO` (contoh: Node.js / Laravel / FastAPI) |
| Database | `TODO` (contoh: PostgreSQL / MySQL) |
| Asisten AI | `TODO` (contoh: Claude API / model NLP lain) |
| Visualisasi | `TODO` (contoh: Chart.js / Recharts) |

---

## Struktur Data Minimal

Agar fitur berjalan, sistem membutuhkan data berikut:

**Produk**
| Kolom | Keterangan |
|---|---|
| `id`, `nama`, `kategori` | Identitas produk |
| `harga_beli`, `harga_jual` | Untuk hitung margin |
| `stok_saat_ini` | Jumlah stok terkini |
| `tanggal_kedaluwarsa` | Untuk prioritas jual & peringatan |
| `lead_time_hari`, `min_order` | Info supplier untuk saran restok |

**Transaksi**
| Kolom | Keterangan |
|---|---|
| `id`, `tanggal` | Identitas & waktu transaksi |
| `produk_id`, `jumlah`, `harga` | Detail item terjual |

---

## Cara Menjalankan Proyek

> `TODO:` Sesuaikan perintah dengan stack yang dipakai.

```bash
# 1. Clone repositori
git clone https://github.com/username/nama-repo.git
cd nama-repo

# 2. Install dependensi
npm install

# 3. Salin file environment
cp .env.example .env
# Isi variabel seperti DATABASE_URL dan API_KEY asisten

# 4. Jalankan migrasi database (jika ada)
npm run migrate

# 5. Jalankan aplikasi
npm run dev
```

Buka `http://localhost:3000` di browser.

### Variabel Environment

| Variabel | Fungsi |
|---|---|
| `DATABASE_URL` | Koneksi ke database |
| `AI_API_KEY` | Kunci API untuk asisten tanya-jawab |
| `DEFAULT_SAFETY_STOCK_DAYS` | Cadangan stok default (hari) |
| `DEFAULT_TARGET_STOCK_DAYS` | Target hari stok default |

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

> ### ⚠️ Caution
>
> File ini bersifat dinamis. cek secara berkala untuk update 