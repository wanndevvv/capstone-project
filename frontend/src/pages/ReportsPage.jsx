import React, { useState, useEffect, useMemo } from 'react';
import { MOCK_REVENUE_SUMMARY } from '../data/mockData';
import { formatRupiah } from '../utils/formatters';
import { exportToExcelTable } from '../utils/excelExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  BarChart2,
  Calendar,
  Users,
  Award,
  Cpu,
  RefreshCw,
  CheckCircle2,
  FileSpreadsheet,
  Database,
  Filter,
  RotateCcw,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useTransactions } from '../context/useTransactions';
import { fetchSalesTrendData } from '../services/dataScienceService';
import { fetchAiTopProducts } from '../services/aiRecommendationService';

function isDateInRange(dateStr, periodFilter) {
  if (periodFilter === 'all') return true;
  const now = new Date();
  const trxDate = new Date(dateStr);

  if (periodFilter === 'today') {
    return trxDate.toDateString() === now.toDateString();
  }
  if (periodFilter === 'yesterday') {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    return trxDate.toDateString() === yesterday.toDateString();
  }
  if (periodFilter === 'week') {
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    return trxDate >= sevenDaysAgo;
  }
  if (periodFilter === 'month') {
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    return trxDate >= thirtyDaysAgo;
  }
  return true;
}

/**
 * Halaman Laporan Pendapatan & Bisnis Frozen Food Azizah (Khusus Owner).
 *
 * Fitur Utama:
 * 1. Filter Dinamis Rekapitulasi Pendapatan:
 *    - Filter Periode (Semua Waktu, Hari Ini, Kemarin, 7 Hari, 30 Hari)
 *    - Filter Metode Pembayaran (Semua, Tunai, QRIS/Transfer)
 *    - Filter Petugas Kasir (Semua Kasir atau Kasir Spesifik)
 *
 * 2. Ekspor Tunggal Excel (.xls) Resmi:
 *    - Satu tombol ekspor di header dengan format tabel Excel berwarna, kop toko, dan border rapi.
 *
 * 3. Titik Integrasi Tim Lain:
 *    - Tim Data Science (DS): Grafik tren penjualan deret waktu (Time-Series Forecaster).
 *    - Tim Gen AI: Pemeringkatan produk terlaris dengan skor keyakinan & rekomendasi restok.
 */
export function ReportsPage() {
  const { staffList, openStaffManagement } = useAuth();
  const { transactions } = useTransactions();

  // =========================================================
  // STATE FILTER REKAPITULASI PENDAPATAN
  // =========================================================
  const [periodFilter, setPeriodFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | 'week' | 'month'
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'TUNAI' | 'QRIS'
  const [cashierFilter, setCashierFilter] = useState('ALL'); // 'ALL' | string (nama kasir)

  // =========================================================
  // STATE INTEGRASI TIM DATA SCIENCE (DS) - TREN PENJUALAN
  // =========================================================
  const [dsData, setDsData] = useState({
    loading: false,
    source: '',
    modelName: '',
    data: [],
    forecastGrowth: 14.2,
    accuracyRate: 94.8,
  });

  // Ambil data tren dari model Data Science saat periode berubah
  useEffect(() => {
    let isMounted = true;
    const periodParam = periodFilter === 'today' ? 'today' : periodFilter === 'month' ? 'month' : 'week';

    fetchSalesTrendData(periodParam)
      .then((res) => {
        if (!isMounted) return;
        setDsData({
          loading: false,
          source: res.source,
          modelName: res.modelName,
          data: res.data || [],
          forecastGrowth: res.forecastGrowth || 14.2,
          accuracyRate: res.accuracyRate || 94.8,
        });
      })
      .catch(() => {
        if (isMounted) setDsData((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      isMounted = false;
    };
  }, [periodFilter]);

  // =========================================================
  // STATE INTEGRASI TIM GEN AI - PRODUK TERLARIS & INSIGHT
  // =========================================================
  const [aiData, setAiData] = useState({
    loading: false,
    source: '',
    engineName: '',
    products: [],
    modelSummary: '',
  });

  useEffect(() => {
    let isMounted = true;

    fetchAiTopProducts()
      .then((res) => {
        if (!isMounted) return;
        setAiData({
          loading: false,
          source: res.source,
          engineName: res.engineName,
          products: res.products || [],
          modelSummary: res.modelSummary || '',
        });
      })
      .catch(() => {
        if (isMounted) setAiData((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // =========================================================
  // KALKULASI REKAPITULASI PENDAPATAN TERFILTER
  // =========================================================
  const filteredRecapTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    return transactions.filter((trx) => {
      // 1. Filter Rentang Waktu
      if (!isDateInRange(trx.date, periodFilter)) return false;

      // 2. Filter Metode Pembayaran
      if (paymentFilter !== 'ALL') {
        const method = (trx.paymentMethod || 'TUNAI').toUpperCase();
        if (paymentFilter === 'TUNAI' && method !== 'TUNAI') return false;
        if (paymentFilter === 'QRIS' && method !== 'QRIS' && !method.includes('TRANSFER')) return false;
      }

      // 3. Filter Petugas Kasir
      if (cashierFilter !== 'ALL') {
        if (trx.cashierName !== cashierFilter) return false;
      }

      return true;
    });
  }, [transactions, periodFilter, paymentFilter, cashierFilter]);

  // Kalkulasi Angka Rekapitulasi dari Transaksi Terfilter
  const recapMetrics = useMemo(() => {
    // Jika ada transaksi yang cocok dengan filter
    if (filteredRecapTransactions.length > 0) {
      const totalRevenue = filteredRecapTransactions.reduce(
        (sum, t) => sum + (Number(t.totalAmount) || 0),
        0
      );
      const totalOrders = filteredRecapTransactions.length;
      const grossProfit = Math.round(totalRevenue * 0.263); // Rata-rata margin laba kotor 26.3%
      const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

      const cashRevenue = filteredRecapTransactions
        .filter((t) => (t.paymentMethod || 'TUNAI').toUpperCase() === 'TUNAI')
        .reduce((sum, t) => sum + (Number(t.totalAmount) || 0), 0);

      const qrisRevenue = filteredRecapTransactions
        .filter((t) => (t.paymentMethod || '').toUpperCase() !== 'TUNAI')
        .reduce((sum, t) => sum + (Number(t.totalAmount) || 0), 0);

      return {
        totalRevenue,
        totalOrders,
        grossProfit,
        averageOrderValue,
        cashRevenue,
        qrisRevenue,
        hasData: true,
      };
    }

    // Jika filter disetel ke 'all' namun belum ada rekaman kasir, gunakan fallback default
    if (periodFilter === 'all' && paymentFilter === 'ALL' && cashierFilter === 'ALL') {
      return {
        totalRevenue: MOCK_REVENUE_SUMMARY.monthlyRevenue,
        totalOrders: MOCK_REVENUE_SUMMARY.monthlyOrders,
        grossProfit: MOCK_REVENUE_SUMMARY.monthlyGrossProfit,
        averageOrderValue: 52400,
        cashRevenue: Math.round(MOCK_REVENUE_SUMMARY.monthlyRevenue * 0.65),
        qrisRevenue: Math.round(MOCK_REVENUE_SUMMARY.monthlyRevenue * 0.35),
        hasData: true,
      };
    }

    // Filter tidak menemukan kecocokan
    return {
      totalRevenue: 0,
      totalOrders: 0,
      grossProfit: 0,
      averageOrderValue: 0,
      cashRevenue: 0,
      qrisRevenue: 0,
      hasData: false,
    };
  }, [filteredRecapTransactions, periodFilter, paymentFilter, cashierFilter]);

  // Handler Reset Filter Rekap
  const handleResetFilters = () => {
    setPeriodFilter('all');
    setPaymentFilter('ALL');
    setCashierFilter('ALL');
  };

  const isFilterActive = periodFilter !== 'all' || paymentFilter !== 'ALL' || cashierFilter !== 'ALL';

  // Handler Sinkronkan Analisis
  const handleRefreshAnalytics = () => {
    setDsData((prev) => ({ ...prev, loading: true }));
    setAiData((prev) => ({ ...prev, loading: true }));

    const periodParam = periodFilter === 'today' ? 'today' : periodFilter === 'month' ? 'month' : 'week';
    fetchSalesTrendData(periodParam).then((res) => {
      setDsData({
        loading: false,
        source: res.source,
        modelName: res.modelName,
        data: res.data || [],
        forecastGrowth: res.forecastGrowth,
        accuracyRate: res.accuracyRate,
      });
    });

    fetchAiTopProducts().then((res) => {
      setAiData({
        loading: false,
        source: res.source,
        engineName: res.engineName,
        products: res.products || [],
        modelSummary: res.modelSummary,
      });
    });
  };

  // Ekspor Tunggal Excel Berwarna (.xls) Sesuai Filter Aktif
  const handleExportReportExcel = () => {
    const periodLabel =
      periodFilter === 'today'
        ? 'Hari Ini'
        : periodFilter === 'yesterday'
        ? 'Kemarin'
        : periodFilter === 'week'
        ? '7 Hari Terakhir'
        : periodFilter === 'month'
        ? 'Bulan Ini (30 Hari)'
        : 'Semua Periode';

    const summaryCards = [
      { label: 'Total Omset Terfilter', value: formatRupiah(recapMetrics.totalRevenue) },
      { label: 'Total Volume Pesanan', value: `${recapMetrics.totalOrders} Transaksi` },
      { label: 'Estimasi Laba Kotor', value: formatRupiah(recapMetrics.grossProfit) },
      { label: 'Rata-rata Keranjang (AOV)', value: formatRupiah(recapMetrics.averageOrderValue) },
      { label: 'Metode Pembayaran Tunai', value: formatRupiah(recapMetrics.cashRevenue) },
      { label: 'Metode Pembayaran QRIS', value: formatRupiah(recapMetrics.qrisRevenue) },
    ];

    const columns = [
      { key: 'rank', label: 'Peringkat', align: 'center', width: 60 },
      { key: 'name', label: 'Nama Produk Frozen Food', align: 'left', width: 220 },
      { key: 'unit', label: 'Kemasan Unit', align: 'left', width: 120 },
      { key: 'price', label: 'Harga Jual', align: 'right', width: 110 },
      { key: 'soldCount', label: 'Kuantitas Terjual', align: 'right', width: 110 },
      { key: 'totalRevenue', label: 'Akumulasi Pendapatan', align: 'right', width: 130 },
      { key: 'trendBadge', label: 'Status AI', align: 'center', isBadge: true, width: 120 },
      { key: 'aiConfidence', label: 'Skor AI', align: 'center', width: 80 },
    ];

    const rows = aiData.products.map((p, idx) => ({
      rank: `#${idx + 1}`,
      name: p.name,
      unit: p.unit,
      price: formatRupiah(p.price),
      soldCount: `${p.soldCount} unit`,
      totalRevenue: formatRupiah(p.totalRevenue),
      trendBadge: p.trendBadge,
      aiConfidence: p.aiConfidence,
    }));

    exportToExcelTable({
      filename: `laporan-rekap-pendapatan-azizah-${periodFilter}-${new Date().toISOString().slice(0, 10)}`,
      title: 'LAPORAN REKAPITULASI OMSET & ANALISIS BISNIS',
      subtitle: `Toko Frozen Food Azizah Lupak Dalam, Kapuas Kuala`,
      metadata: [
        { label: 'Filter Rentang Waktu', value: periodLabel },
        { label: 'Filter Metode Bayar', value: paymentFilter === 'ALL' ? 'Semua Metode' : paymentFilter },
        { label: 'Filter Kasir', value: cashierFilter === 'ALL' ? 'Semua Petugas Kasir' : cashierFilter },
        { label: 'Forecasting Data Science', value: `${dsData.modelName} (Akurasi ${dsData.accuracyRate}%)` },
      ],
      summaryCards,
      columns,
      rows,
      totals: {
        totalRevenue: formatRupiah(recapMetrics.totalRevenue),
      },
    });
  };

  // Daftar nama kasir unik untuk filter dropdown
  const uniqueCashiers = useMemo(() => {
    const fromStaff = staffList.map((s) => s.name);
    const fromTrx = transactions?.map((t) => t.cashierName).filter(Boolean) || [];
    return Array.from(new Set([...fromStaff, ...fromTrx]));
  }, [staffList, transactions]);

  return (
    <div className="space-y-6">
      {/* Header Halaman Utama */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Laporan Pendapatan & Bisnis
            </h1>
            <Badge variant="info">Khusus Owner</Badge>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/80 dark:border-emerald-900/60">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span>Penyimpanan Lokal Aktif (Data Aman Saat Refresh)</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pantau arus kas penjualan toko, filter rekap omset multi-dimensi, dan peramalan Data Science
          </p>
        </div>

        {/* Tombol Aksi Header: Kelola Kasir, Sinkronkan, Ekspor Excel, dan Tautan ke Streamlit DS */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Tautan Pintasan ke Dashboard Interaktif Python Streamlit milik Tim Data Science */}
          <a
            href="http://localhost:8501"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors shadow-2xs"
            title="Buka dashboard analisis interaktif Python Streamlit & Plotly milik tim Data Science di tab baru"
          >
            <BarChart2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Dasbor Streamlit (DS)</span>
            <ExternalLink className="w-3 h-3 text-blue-500 opacity-80" />
          </a>

          <Button
            size="sm"
            variant="outline"
            onClick={openStaffManagement}
            icon={<Users className="w-4 h-4 text-blue-600" />}
            className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold rounded-xl text-xs"
            title="Kelola kasir, tambah akun, ganti username, dan reset kata sandi"
          >
            Kelola Kasir ({staffList.length})
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleRefreshAnalytics}
            icon={<RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${dsData.loading || aiData.loading ? 'animate-spin' : ''}`} />}
            className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold rounded-xl text-xs"
            title="Hitung ulang kalkulasi omset & sinkronkan model AI terbaru. Data transaksi toko tetap aman dan tidak terhapus."
          >
            Sinkronkan Analisis
          </Button>

          {/* SATU TOMBOL EKSPOR RESMI (EXCEL TABEL BERWARNA) */}
          <Button
            size="sm"
            onClick={handleExportReportExcel}
            icon={<FileSpreadsheet className="w-4 h-4 text-white" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs shadow-xs"
            title="Unduh laporan lengkap dalam format Excel tabel berwarna, kop resmi, dan ringkasan metrik"
          >
            Ekspor Excel (.xls)
          </Button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* PANEL FILTER REKAPITULASI PENDAPATAN (Bukan Jadi Satu)    */}
      {/* ========================================================= */}
      <Card className="p-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
              Filter Rekapitulasi Pendapatan
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500">
              (Sesuaikan omset berdasarkan waktu, metode bayar, dan kasir)
            </span>
          </div>

          {isFilterActive && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Semua Filter</span>
            </button>
          )}
        </div>

        {/* Baris Filter Kontrol (Dropdown Kompak agar Rapi & Responsif) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* 1. Filter Rentang Hari / Waktu */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Rentang Hari / Waktu
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition-colors cursor-pointer"
              >
                <option value="all">Semua Waktu Transaksi</option>
                <option value="today">Hari Ini</option>
                <option value="yesterday">Kemarin</option>
                <option value="week">7 Hari Terakhir</option>
                <option value="month">30 Hari Terakhir (Bulan Ini)</option>
              </select>
            </div>
          </div>

          {/* 2. Filter Metode Pembayaran */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Metode Pembayaran
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition-colors cursor-pointer"
              >
                <option value="ALL">Semua Metode Pembayaran</option>
                <option value="TUNAI">Tunai (Cash Fisik)</option>
                <option value="QRIS">QRIS & Transfer Bank</option>
              </select>
            </div>
          </div>

          {/* 3. Filter Petugas Kasir */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Petugas Kasir
            </label>
            <div className="relative">
              <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={cashierFilter}
                onChange={(e) => setCashierFilter(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition-colors cursor-pointer"
              >
                <option value="ALL">Semua Petugas Kasir</option>
                {uniqueCashiers.map((cName) => (
                  <option key={cName} value={cName}>
                    {cName}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Ringkasan Filter Aktif */}
        <div className="pt-1 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-700">Filter Aktif:</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 dark:text-slate-200 font-medium">
              {periodFilter === 'all'
                ? 'Semua Waktu'
                : periodFilter === 'today'
                ? 'Hari Ini'
                : periodFilter === 'yesterday'
                ? 'Kemarin'
                : periodFilter === 'week'
                ? '7 Hari Terakhir'
                : '30 Hari'}
            </span>
            <span>•</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
              {paymentFilter === 'ALL' ? 'Semua Pembayaran' : paymentFilter}
            </span>
            <span>•</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
              {cashierFilter === 'ALL' ? 'Semua Kasir' : cashierFilter}
            </span>
          </div>

          <span className="font-semibold text-blue-600">
            Ditemukan {recapMetrics.totalOrders} transaksi yang cocok
          </span>
        </div>
      </Card>

      {/* Grid 4 Kartu Metrik Rekapitulasi Pendapatan Terfilter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Kartu 1: Total Omset */}
        <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Omset Terfilter
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {formatRupiah(recapMetrics.totalRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-2.5 flex items-center justify-between">
            <span>Tunai: <strong className="text-emerald-700">{formatRupiah(recapMetrics.cashRevenue)}</strong></span>
            <span>QRIS: <strong className="text-blue-700">{formatRupiah(recapMetrics.qrisRevenue)}</strong></span>
          </div>
        </Card>

        {/* Kartu 2: Total Pesanan */}
        <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Volume Pesanan
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {recapMetrics.totalOrders} Pesanan
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Rata-rata keranjang: <span className="font-semibold text-slate-800 dark:text-slate-200">{formatRupiah(recapMetrics.averageOrderValue)}</span>
          </div>
        </Card>

        {/* Kartu 3: Estimasi Laba Kotor */}
        <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Estimasi Laba Kotor
            </span>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {formatRupiah(recapMetrics.grossProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Margin keuntungan rata-rata: <span className="font-semibold text-emerald-600">26.3%</span>
          </div>
        </Card>

        {/* Kartu 4: Proyeksi Pertumbuhan DS */}
        <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Forecasting Model DS
            </span>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            +{dsData.forecastGrowth}%
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-2.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Akurasi Model Time-Series: {dsData.accuracyRate}%</span>
          </div>
        </Card>
      </div>

      {/* Grid Grafik Batang Penjualan (Data Science) & Produk Terlaris (Gen AI) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ========================================================= */}
        {/* KOLOM KIRI: TREN PENJUALAN - INTEGRASI TIM DATA SCIENCE   */}
        {/* ========================================================= */}
        <div className="lg:col-span-7">
          <Card className="p-6 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-blue-600" />
                    Tren Penjualan Toko
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                    <Cpu className="w-3 h-3 text-blue-600" />
                    Model Data Science
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Analisis pergerakan volume transaksi harian di gerai Lupak Dalam, Kapuas Kuala
                </p>
              </div>

              <div className="text-right text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Akurasi Model: </span>
                <span className="font-bold text-emerald-600">{dsData.accuracyRate}%</span>
              </div>
            </div>

            {/* Note status integrasi Data Science */}
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1.5 truncate">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Sumber: <strong className="text-slate-800 dark:text-slate-200">{dsData.modelName || 'Forecasting DS API'}</strong></span>
              </div>
              <span className="text-[10px] text-blue-600 dark:text-blue-400 font-mono font-semibold shrink-0">
                {dsData.source === 'LIVE_DATA_SCIENCE_API' ? '● LIVE API DS' : '● SIMULASI MODEL DS'}
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-60 pt-6 flex items-end justify-between gap-2 sm:gap-3 px-2">
              {dsData.data.map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatRupiah(bar.amount)}
                  </span>
                  <div
                    className="w-full max-w-10 bg-blue-100 dark:bg-blue-950/80 group-hover:bg-blue-600 dark:group-hover:bg-blue-500 rounded-t-xl transition-all duration-300 relative shadow-2xs"
                    style={{ height: bar.height }}
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{bar.day}</span>
                </div>
              ))}
            </div>

            {/* Sorotan Wawasan Data Science (Payday & Weekend Effect) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px]">
              <div className="p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40">
                <div className="text-slate-500 font-medium">Tren Akhir Pekan</div>
                <div className="text-xs font-bold text-blue-700 dark:text-blue-300 mt-0.5">
                  +29.88% Volume
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Sabtu & Minggu</div>
              </div>

              <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/40">
                <div className="text-slate-500 font-medium">Periode Payday</div>
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  +13.32% Transaksi
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Tanggal muda/gajian</div>
              </div>

              <div className="p-2.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/40">
                <div className="text-slate-500 font-medium">Dampak Promosi</div>
                <div className="text-xs font-bold text-purple-700 dark:text-purple-300 mt-0.5">
                  +32.55% Belanja
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Efektivitas promo</div>
              </div>
            </div>
          </Card>
        </div>

        {/* ========================================================= */}
        {/* KOLOM KANAN: PRODUK TERLARIS - INTEGRASI TIM GEN AI       */}
        {/* ========================================================= */}
        <div className="lg:col-span-5">
          <Card className="p-6 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-700">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    Produk Terlaris
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                    <Award className="w-3 h-3 text-purple-600" />
                    Model Rekomendasi AI
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pemeringkatan otomatis berbasis pola pembelian pelanggan
                </p>
              </div>

              <span className="text-[10px] text-purple-700 font-mono font-semibold shrink-0">
                {aiData.source === 'LIVE_DATABASE_REPORTS'
                  ? '● LIVE DB REPORTS'
                  : aiData.source === 'LIVE_GEN_AI_API'
                  ? '● LIVE AI API'
                  : '● SIMULASI GEN AI'}
              </span>
            </div>

            {/* Banner Ringkasan Insight AI */}
            {aiData.modelSummary && (
              <div className="p-3 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/50 text-xs text-purple-900 dark:text-purple-200 flex items-start gap-2">
                <Award className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="font-semibold">Insight AI:</strong> {aiData.modelSummary}
                </p>
              </div>
            )}

            {/* List Produk Terlaris Berbasis AI */}
            <div className="divide-y divide-slate-100">
              {aiData.products.map((item) => (
                <div key={item.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-black flex items-center justify-center shrink-0">
                        #{item.rank}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </h4>
                        <div className="text-[11px] text-slate-500">
                          {formatRupiah(item.price)} • {item.unit}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {item.soldCount} Terjual
                      </span>
                      <span className="text-[10px] text-emerald-600 font-semibold">
                        {formatRupiah(item.totalRevenue)}
                      </span>
                    </div>
                  </div>

                  {/* AI Metadata: Confidence & Insight */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="text-slate-500 italic truncate">
                      "{item.aiInsight}"
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-purple-700 shrink-0 bg-purple-50 px-2 py-0.5 rounded-full text-[10px] border border-purple-100">
                      {item.trendBadge} • {item.aiConfidence}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
