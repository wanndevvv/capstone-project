from pathlib import Path
import streamlit as st
import pandas as pd
import plotly.express as px

# -----------------------------------------------------------------------------
# CONFIG HALAMAN STREAMLIT
# -----------------------------------------------------------------------------
st.set_page_config(
    page_title="Dashboard Analisis Penjualan Frozen Food",
    page_icon="🧊",
    layout="wide"
)

# -----------------------------------------------------------------------------
# 1. PENANGANAN PATH DATASET DINAMIS & VALIDASI LOKASI FILE
# -----------------------------------------------------------------------------
# Ambil lokasi absolut dari folder tempat dashboard.py berada
BASE_DIR = Path(__file__).resolve().parent

# Daftar nama file yang mungkin digunakan (prioritas main_data.csv, lalu file upload alternatif)
POSSIBLE_FILES = [
    BASE_DIR / "main_data.csv",
    BASE_DIR / "main_data (1).csv",
    BASE_DIR / "main_data (1)_2.csv"
]

DATA_PATH = None
for file_path in POSSIBLE_FILES:
    if file_path.exists():
        DATA_PATH = file_path
        break

# Validasi Keberadaan File Sebelum Pemuatan Data (Poin Evaluasi Reviewer)
if DATA_PATH is None:
    st.error("❌ **FileNotFoundError**: File dataset tidak ditemukan pada direktori:")
    st.code(str(BASE_DIR))
    st.info("💡 **Solusi**: Ubah nama file CSV yang diunggah menjadi `main_data.csv` dan simpan di folder `ds-service/dashboard/`.")
    st.stop()

# -----------------------------------------------------------------------------
# 2. PEMUATAN DATA DENGAN CACHING
# -----------------------------------------------------------------------------
@st.cache_data
def load_data(path_to_file):
    df = pd.read_csv(path_to_file)
    df["sale_date"] = pd.to_datetime(df["sale_date"])
    return df

main_df = load_data(DATA_PATH)

# -----------------------------------------------------------------------------
# 3. SIDEBAR / FILTER INTERAKTIF
# -----------------------------------------------------------------------------
st.sidebar.header("🎯 Filter Data")

# Filter Rentang Tanggal
min_date = main_df["sale_date"].min().date()
max_date = main_df["sale_date"].max().date()

start_date, end_date = st.sidebar.date_input(
    label="Pilih Rentang Tanggal",
    min_value=min_date,
    max_value=max_date,
    value=(min_date, max_date)
)

# Filter Kategori Produk
categories = ["Semua Kategori"] + sorted(main_df["category"].dropna().unique().tolist())
selected_category = st.sidebar.selectbox("Pilih Kategori Produk", categories)

# Filter Periode Gajian
payday_option = st.sidebar.radio("Periode Gajian (Payday)", ["Semua", "Hanya Payday", "Bukan Payday"])

# Penerapan Filter ke Dataframe
filtered_df = main_df.copy()
filtered_df = filtered_df[
    (filtered_df["sale_date"].dt.date >= start_date) & 
    (filtered_df["sale_date"].dt.date <= end_date)
]

if selected_category != "Semua Kategori":
    filtered_df = filtered_df[filtered_df["category"] == selected_category]

if payday_option == "Hanya Payday":
    filtered_df = filtered_df[filtered_df["is_payday_period"] == 1]
elif payday_option == "Bukan Payday":
    filtered_df = filtered_df[filtered_df["is_payday_period"] == 0]

# -----------------------------------------------------------------------------
# 4. DASHBOARD UTAMA & METRIK KUNCI
# -----------------------------------------------------------------------------
st.title("🧊 Dashboard Penjualan UMKM Frozen Food")
st.markdown("Visualisasi performa penjualan, tren harian, dan analisis produk terlaris.")

# Baris Metrik Utama (Scorecard)
col1, col2, col3, col4 = st.columns(4)

total_revenue = filtered_df["revenue_idr"].sum()
total_units = filtered_df["units_sold"].sum()
total_transactions = len(filtered_df)
avg_transaction_value = total_revenue / total_transactions if total_transactions > 0 else 0

with col1:
    st.metric("Total Pendapatan", f"Rp {total_revenue:,.0f}".replace(",", "."))
with col2:
    st.metric("Total Unit Terjual", f"{total_units:,} pcs".replace(",", "."))
with col3:
    st.metric("Total Transaksi", f"{total_transactions:,}".replace(",", "."))
with col4:
    st.metric("Rata-rata Transaksi", f"Rp {avg_transaction_value:,.0f}".replace(",", "."))

st.markdown("---")

# -----------------------------------------------------------------------------
# 5. VISUALISASI INTERAKTIF (PLOTLY)
# -----------------------------------------------------------------------------
row1_col1, row1_col2 = st.columns(2)

with row1_col1:
    st.subheader("📈 Tren Pendapatan Harian")
    daily_revenue = filtered_df.groupby("sale_date")["revenue_idr"].sum().reset_index()
    fig_trend = px.line(
        daily_revenue, 
        x="sale_date", 
        y="revenue_idr",
        labels={"sale_date": "Tanggal", "revenue_idr": "Pendapatan (Rp)"},
        markers=True,
        template="plotly_white"
    )
    fig_trend.update_traces(line_color="#2b5c8f")
    st.plotly_chart(fig_trend, use_container_width=True)

with row1_col2:
    st.subheader("📊 Pendapatan per Kategori Produk")
    cat_revenue = filtered_df.groupby("category")["revenue_idr"].sum().reset_index().sort_values(by="revenue_idr", ascending=True)
    fig_cat = px.bar(
        cat_revenue, 
        x="revenue_idr", 
        y="category", 
        orientation="h",
        labels={"revenue_idr": "Total Pendapatan (Rp)", "category": "Kategori"},
        template="plotly_white",
        color="revenue_idr",
        color_continuous_scale="Blues"
    )
    st.plotly_chart(fig_cat, use_container_width=True)

row2_col1, row2_col2 = st.columns(2)

with row2_col1:
    st.subheader("🏆 Top 5 Produk Terlaris (Unit Terjual)")
    top_products = filtered_df.groupby("product_name")["units_sold"].sum().reset_index().sort_values(by="units_sold", ascending=False).head(5)
    fig_prod = px.bar(
        top_products,
        x="units_sold",
        y="product_name",
        orientation="h",
        labels={"units_sold": "Unit Terjual", "product_name": "Nama Produk"},
        template="plotly_white",
        color="units_sold",
        color_continuous_scale="Viridis"
    )
    fig_prod.update_layout(yaxis={"categoryorder": "total ascending"})
    st.plotly_chart(fig_prod, use_container_width=True)

with row2_col2:
    st.subheader("🗓️ Perbandingan Penjualan: Payday vs Non-Payday")
    payday_summary = filtered_df.groupby("is_payday_period")["revenue_idr"].sum().reset_index()
    payday_summary["Label"] = payday_summary["is_payday_period"].map({1: "Periode Payday", 0: "Bukan Payday"})
    fig_payday = px.pie(
        payday_summary, 
        values="revenue_idr", 
        names="Label", 
        hole=0.4,
        color_discrete_sequence=["#1f77b4", "#aec7e8"]
    )
    st.plotly_chart(fig_payday, use_container_width=True)

# -----------------------------------------------------------------------------
# 6. TABEL DETAIL DATASET
# -----------------------------------------------------------------------------
with st.expander("📄 Tampilkan Detail Data Transaksi"):
    st.dataframe(
        filtered_df.sort_values(by="sale_date", ascending=False),
        use_container_width=True
    )