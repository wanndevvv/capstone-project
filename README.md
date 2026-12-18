# Frozza — Frozen Food Azizah (Capstone Asah 2026 | A26-CS052)

**Frozza (Frozen Food Azizah)** adalah aplikasi manajemen operasional toko dan analitik bisnis berbasis web untuk UMKM **Toko Frozen Food Azizah** (mitra usaha Ibu Ratna Wati). Sistem ini menggabungkan katalog produk publik, Point of Sale (POS) kasir dengan perhitungan stok FEFO (*First-Expired, First-Out*), manajemen inventaris & laporan penjualan, layanan **Generative AI Business Assistant** (berbasis SQL tool-calling ke PostgreSQL), serta layanan **Data Science** untuk klasifikasi ABC, prediksi permintaan, dan rekomendasi restok.

## Tautan Layanan Live

- **Frontend (Web App & Katalog):** https://frozen-food-azizah.vercel.app/
- **Backend API (Swagger Docs):** https://capstone-project-backend-rust.vercel.app/api-docs/
- **Generative AI Service:** https://frozen-food-azizah-genai.vercel.app/health
- **Dashboard Data Science (Streamlit):** https://azizah-frozen-food-dashboard.streamlit.app/

## Struktur Direktori Utama

- `frontend/` — Antarmuka web berbasis **React + Vite + Tailwind CSS + Axios**.
- `backend/` — REST API berbasis **Express.js + Prisma ORM (PostgreSQL) + Joi**.
- `generative-ai-service/` — Layanan AI Business Assistant berbasis **FastAPI + Google Gemini (`google-genai`)**.
- `ds-service/` — Layanan analitik Data Science, model *Machine Learning*, dan dashboard **Streamlit**.
- `data-science/` — Paket eksperimen pipeline Data Science dan notebook EDA.

## Tautan & Lokasi Model Machine Learning (ML)

Model *Machine Learning* yang digunakan pada layanan Data Science tersedia langsung di dalam repositori ini (tidak perlu mengunduh dari tautan eksternal terpisah):

- **Artefak Model (Random Forest Regressor):** [`ds-service/models/rf_demand_model.joblib`](ds-service/models/rf_demand_model.joblib)
- **Metadata & Metrik Model:** [`ds-service/models/model_metadata.json`](ds-service/models/model_metadata.json)
- **Notebook Pelatihan & Evaluasi:** [`ds-service/notebooks/Data_umkm_v3.ipynb`](ds-service/notebooks/Data_umkm_v3.ipynb)
- **Contoh Cara Memuat Model (Python):**
  ```python
  import joblib
  model = joblib.load("ds-service/models/rf_demand_model.joblib")
  ```
- **Layanan Generative AI:** Menggunakan Google Gemini API (`gemini-3.5-flash-lite`) melalui SDK `google-genai` pada `generative-ai-service/`.

---

## Petunjuk Setup Environment

### Prasyarat
- **Node.js** v18+ dan **npm**
- **Python** 3.11+
- **PostgreSQL** (lokal atau Neon PostgreSQL)
- **Google Gemini API Key** (dari Google AI Studio)

### 1. Setup Environment Backend (`backend/`)
Salin template `backend/.env.example` menjadi `backend/.env`:
```bash
cp backend/.env.example backend/.env
```
Isi variabel pada `backend/.env`:
- `PORT`: Port server Express (default `3000`)
- `NODE_ENV`: `development` atau `production`
- `DATABASE_URL`: Connection string PostgreSQL untuk Prisma
- `JWT_SECRET`: Secret key untuk token JWT
- `GEN_AI_SERVICE_URL`: URL service FastAPI Gen AI (mis. `http://localhost:8000`)
- `INTERNAL_SERVICE_KEY`: Kunci internal antara Backend dan Gen AI service

### 2. Setup Environment Frontend (`frontend/`)
Salin template `frontend/.env.example` menjadi `frontend/.env`:
```bash
cp frontend/.env.example frontend/.env
```
Isi variabel pada `frontend/.env`:
- `VITE_API_BASE_URL`: URL dasar API Backend (mis. `http://localhost:3000/api/v1`)
- `VITE_STREAMLIT_URL`: URL dashboard Streamlit (lokal `http://localhost:8501` atau URL Streamlit Cloud)

### 3. Setup Environment Generative AI Service (`generative-ai-service/`)
Salin template `generative-ai-service/.env.example` menjadi `generative-ai-service/.env`:
```bash
cp generative-ai-service/.env.example generative-ai-service/.env
```
Isi variabel pada `generative-ai-service/.env`:
- `GEMINI_API_KEY`: API key Google Gemini yang valid
- `DATABASE_URL`: Connection string PostgreSQL (dipakai oleh tool `run_sql` secara read-only)
- `GEMINI_MODEL_MAIN` & `GEMINI_MODEL_ALT` *(opsional)*: Nama model Gemini (default `gemini-3.5-flash-lite`)

---

## Cara Menjalankan Aplikasi Secara Lokal

### 1. Menjalankan Backend (Express + Prisma)
```bash
cd backend
npm install
npx prisma generate
npx prisma db push
npm run dev
```
Backend berjalan di `http://localhost:3000` (dokumentasi Swagger tersedia di `/api-docs`).

### 2. Menjalankan Generative AI Service (FastAPI)
```bash
cd generative-ai-service
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Service Gen AI berjalan di `http://localhost:8000` (cek kesehatan di `/health`).

### 3. Menjalankan Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173`.

### 4. Menjalankan Dashboard Data Science (Streamlit)
```bash
cd ds-service
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run dashboard/dashboard.py
```
Dashboard Streamlit berjalan di `http://localhost:8501`.
