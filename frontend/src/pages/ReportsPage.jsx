import React, { useState, useEffect, useMemo } from 'react';
import { formatRupiah } from '../utils/formatters';
import { exportToExcelTable } from '../utils/excelExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ActiveRoleBadge } from '../components/ui/ActiveRoleBadge';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  BarChart2,
  Calendar,
  Users,
  Award,
  CheckCircle2,
  FileSpreadsheet,
  Filter,
  RotateCcw,
  CreditCard,
  ExternalLink,
  Plus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useTransactions } from '../context/useTransactions';
import { fetchSalesTrendData } from '../services/dataScienceService';
import { fetchAiTopProducts } from '../services/aiRecommendationService';
import { getReportsSummaryApi } from '../services/reportService';
import { getCustomYears, addCustomYear, removeCustomYear } from '../utils/customYears';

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
  const { transactions, refreshTransactions } = useTransactions();

  // Sinkronkan transaksi terbaru langsung dari database saat halaman Laporan dibuka
  useEffect(() => {
    refreshTransactions?.();
  }, [refreshTransactions]);

  // =========================================================
  // STATE FILTER REKAPITULASI PENDAPATAN
  // =========================================================
  const [periodFilter, setPeriodFilter] = useState('all'); // 'all' | 'today' | 'yesterday' | 'week' | 'month'
  const [paymentFilter, setPaymentFilter] = useState('ALL'); // 'ALL' | 'TUNAI' | 'QRIS'
  const [cashierFilter, setCashierFilter] = useState('ALL'); // 'ALL' | string (nama kasir)

  // =========================================================
  // STATE TREN PENJUALAN TOKO (LANGSUNG DARI DATABASE KASIR)
  // =========================================================
  const [trendPeriod, setTrendPeriod] = useState('day'); // 'day' | 'month' | 'year'
  const [yearVersion, setYearVersion] = useState(0);
  const [customYears, setCustomYears] = useState(getCustomYears);
  const [isAddingTrendYear, setIsAddingTrendYear] = useState(false);
  const [newTrendYearInput, setNewTrendYearInput] = useState('');
  const [trendData, setTrendData] = useState({
    loading: false,
    source: '',
    modelName: 'Database Transaksi Kasir (Data Penjualan Riil)',
    data: [],
    peakPoint: { day: '-', amount: 0, volume: 0 },
    averageAmount: 0,
    totalRevenue: 0,
    totalVolume: 0,
    periodLabel: 'Harian (7 Hari Terakhir)',
  });

  // Saring transaksi sah (non-void) untuk agregasi analitik tren dan produk terlaris
  const activeTransactions = useMemo(() => {
    if (!Array.isArray(transactions)) return [];
    return transactions.filter((trx) => {
      const status = String(trx.status || '').toUpperCase();
      return !status.includes('BATAL') && !status.includes('VOID') && !status.includes('CANCEL');
    });
  }, [transactions]);

  // Dengarkan pembaruan tahun kustom dari Riwayat Transaksi / CRM
  useEffect(() => {
    const syncYears = () => {
      setCustomYears(getCustomYears());
      setYearVersion((v) => v + 1);
    };
    window.addEventListener('custom_years_updated', syncYears);
    return () => window.removeEventListener('custom_years_updated', syncYears);
  }, []);

  const handleAddTrendYear = (e) => {
    e.preventDefault();
    try {
      const updated = addCustomYear(newTrendYearInput);
      setCustomYears(updated);
      setNewTrendYearInput('');
      setIsAddingTrendYear(false);
      setYearVersion((v) => v + 1);
    } catch {
      // Abaikan input tidak valid
    }
  };

  const handleRemoveTrendYear = (yr) => {
    const updated = removeCustomYear(yr);
    setCustomYears(updated);
    setYearVersion((v) => v + 1);
  };

  // Ambil data tren penjualan dari database backend atau transaksi lokal
  useEffect(() => {
    let isMounted = true;

    fetchSalesTrendData(trendPeriod, activeTransactions)
      .then((res) => {
        if (!isMounted) return;
        setTrendData({
          loading: false,
          source: res.source,
          modelName: res.modelName,
          data: res.data || [],
          peakPoint: res.peakPoint || { day: '-', amount: 0, volume: 0 },
          averageAmount: res.averageAmount || 0,
          totalRevenue: res.totalRevenue || 0,
          totalVolume: res.totalVolume || 0,
          periodLabel: res.periodLabel || 'Harian (7 Hari Terakhir)',
        });
      })
      .catch(() => {
        if (isMounted) setTrendData((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      isMounted = false;
    };
  }, [trendPeriod, activeTransactions, yearVersion]);

  // =========================================================
  // STATE PRODUK TERLARIS (LANGSUNG DARI DATABASE KASIR)
  // =========================================================
  const [topProductsData, setTopProductsData] = useState({
    loading: false,
    source: '',
    engineName: 'Database Transaksi Kasir',
    products: [],
    modelSummary: '',
  });

  const [backendSummary, setBackendSummary] = useState(null);

  // Ambil ringkasan omset langsung dari endpoint backend Express (/api/v1/reports/summary)
  useEffect(() => {
    let isMounted = true;
    const now = new Date();
    let startDate = undefined;
    let endDate = undefined;

    if (periodFilter === 'today') {
      startDate = now.toISOString().slice(0, 10);
      endDate = startDate;
    } else if (periodFilter === 'yesterday') {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      startDate = y.toISOString().slice(0, 10);
      endDate = startDate;
    } else if (periodFilter === 'week') {
      const w = new Date(now);
      w.setDate(w.getDate() - 7);
      startDate = w.toISOString().slice(0, 10);
      endDate = now.toISOString().slice(0, 10);
    } else if (periodFilter === 'month') {
      const m = new Date(now);
      m.setDate(m.getDate() - 30);
      startDate = m.toISOString().slice(0, 10);
      endDate = now.toISOString().slice(0, 10);
    }

    let cashierId = undefined;
    if (cashierFilter !== 'ALL' && Array.isArray(staffList)) {
      const matched = staffList.find((s) => s.name === cashierFilter || s.username === cashierFilter);
      if (matched?.id) cashierId = matched.id;
    }

    const params = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    if (cashierId) params.cashierId = cashierId;

    getReportsSummaryApi(params)
      .then((res) => {
        if (!isMounted) return;
        if (res && res.totalTransactions !== undefined) {
          setBackendSummary(res);
        }
      })
      .catch(() => { });

    return () => {
      isMounted = false;
    };
  }, [periodFilter, cashierFilter, staffList, transactions]);

  // Ambil data produk terlaris dari database backend atau transaksi lokal
  useEffect(() => {
    let isMounted = true;

    fetchAiTopProducts(activeTransactions)
      .then((res) => {
        if (!isMounted) return;
        setTopProductsData({
          loading: false,
          source: res.source,
          engineName: res.engineName,
          products: res.products || [],
          modelSummary: res.modelSummary || '',
        });
      })
      .catch(() => {
        if (isMounted) setTopProductsData((prev) => ({ ...prev, loading: false }));
      });

    return () => {
      isMounted = false;
    };
  }, [activeTransactions]);

  // =========================================================
  // KALKULASI REKAPITULASI PENDAPATAN TERFILTER
  // =========================================================
  const filteredRecapTransactions = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    return transactions.filter((trx) => {
      // 0. Saring transaksi berstatus BATAL / VOID (tidak boleh masuk ke perhitungan omset)
      const status = String(trx.status || '').toUpperCase();
      if (status.includes('BATAL') || status.includes('VOID') || status.includes('CANCEL')) {
        return false;
      }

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
    // 1. Prioritaskan agregasi real-time dari backend Express jika tersedia
    if (backendSummary && paymentFilter === 'ALL') {
      const totalRevenue = Number(backendSummary.totalRevenue) || 0;
      const totalOrders = Number(backendSummary.totalTransactions) || 0;
      const grossProfit = Math.round(totalRevenue * 0.263);
      const averageOrderValue = Number(backendSummary.averagePerTransaction) || 0;
      const cashRevenue = Number(backendSummary.byPaymentMethod?.CASH) || 0;
      const qrisRevenue =
        (Number(backendSummary.byPaymentMethod?.QRIS) || 0) +
        (Number(backendSummary.byPaymentMethod?.TRANSFER) || 0);

      return {
        totalRevenue,
        totalOrders,
        grossProfit,
        averageOrderValue,
        cashRevenue,
        qrisRevenue,
        hasData: totalOrders > 0,
      };
    }

    // 2. Jika ada transaksi sah yang cocok dengan filter di sisi klien (lokal/fallback)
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

    // Filter tidak menemukan kecocokan atau seluruh transaksi telah dibatalkan (VOID)
    return {
      totalRevenue: 0,
      totalOrders: 0,
      grossProfit: 0,
      averageOrderValue: 0,
      cashRevenue: 0,
      qrisRevenue: 0,
      hasData: false,
    };
  }, [filteredRecapTransactions, paymentFilter, backendSummary]);

  // Handler Reset Filter Rekap
  const handleResetFilters = () => {
    setPeriodFilter('all');
    setPaymentFilter('ALL');
    setCashierFilter('ALL');
  };

  const isFilterActive = periodFilter !== 'all' || paymentFilter !== 'ALL' || cashierFilter !== 'ALL';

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
      { key: 'salesBadge', label: 'Status Peringkat', align: 'center', isBadge: true, width: 130 },
      { key: 'salesShare', label: 'Porsi Omset', align: 'center', width: 90 },
    ];

    const rows = topProductsData.products.map((p, idx) => ({
      rank: `#${idx + 1}`,
      name: p.name,
      unit: p.unit,
      price: formatRupiah(p.price),
      soldCount: `${p.soldCount} unit`,
      totalRevenue: formatRupiah(p.totalRevenue),
      salesBadge: p.salesBadge || `Peringkat #${idx + 1}`,
      salesShare: p.salesShare || p.aiConfidence || '-',
    }));

    exportToExcelTable({
      filename: `laporan-rekap-pendapatan-azizah-${periodFilter}-${new Date().toISOString().slice(0, 10)}`,
      title: 'LAPORAN REKAPITULASI OMSET & ANALISIS BISNIS',
      subtitle: `Toko Frozen Food Azizah Lupak Dalam, Kapuas Kuala`,
      metadata: [
        { label: 'Filter Rentang Waktu', value: periodLabel },
        { label: 'Filter Metode Bayar', value: paymentFilter === 'ALL' ? 'Semua Metode' : paymentFilter },
        { label: 'Filter Kasir', value: cashierFilter === 'ALL' ? 'Semua Petugas Kasir' : cashierFilter },
        { label: 'Sumber Laporan', value: 'Database Transaksi Kasir (Data Penjualan Riil Toko)' },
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
              Laporan Omset & Analisis Bisnis
            </h1>
            <Badge variant="info">Khusus Owner</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Evaluasi performa finansial toko, grafik tren penjualan harian, produk terlaris, dan wawasan transaksi kasir
          </p>
        </div>

        {/* Tombol Aksi Header: Status Akun Aktif, Dasbor Streamlit, Kelola Kasir, dan Ekspor Excel */}
        <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
          <ActiveRoleBadge />

          {/* Tautan Pintasan ke Dashboard Interaktif Python Streamlit */}
          <a
            href={import.meta.env.VITE_STREAMLIT_URL || 'https://azizah-frozen-food-dashboard.streamlit.app/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 transition-colors shadow-2xs"
            title="Buka dashboard analisis interaktif Python Streamlit di tab baru"
          >
            <BarChart2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Dasbor Streamlit</span>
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

        {/* Kartu 4: Rata-rata Nilai Transaksi Toko */}
        <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Rata-rata Transaksi (AOV)
            </span>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <TrendingUp className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white">
            {formatRupiah(recapMetrics.averageOrderValue)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-2.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Dari {recapMetrics.totalOrders} transaksi kasir valid</span>
          </div>
        </Card>
      </div>

      {/* Grid Grafik Batang Penjualan & Produk Terlaris (Langsung dari Database Kasir) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ========================================================= */}
        {/* KOLOM KIRI: TREN PENJUALAN TOKO (DATA PENJUALAN RIIL)     */}
        {/* ========================================================= */}
        <div className="lg:col-span-7">
          <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                    Tren Penjualan Toko
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    <CheckCircle2 className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    Database Kasir
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Visualisasi volume transaksi dan omset riil gerai Lupak Dalam, Kapuas Kuala
                </p>
              </div>

              {/* Tab Filter Periode: Hari, Bulan, dan Tahun */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={() => setTrendPeriod('day')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    trendPeriod === 'day'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Tampilkan grafik transaksi harian (7 hari terakhir)"
                >
                  Hari
                </button>
                <button
                  type="button"
                  onClick={() => setTrendPeriod('month')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    trendPeriod === 'month'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Tampilkan grafik omset bulanan (12 bulan berjalan)"
                >
                  Bulan
                </button>
                <button
                  type="button"
                  onClick={() => setTrendPeriod('year')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    trendPeriod === 'year'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Tampilkan grafik tren tahunan toko"
                >
                  Tahun
                </button>
              </div>
            </div>

            {/* Pengaturan Penambahan & Hapus Tahun Manual (CRM) khusus mode Tahun */}
            {trendPeriod === 'year' && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                    Kelola tahun kustom:
                  </span>
                  {customYears.map((yr) => (
                    <span
                      key={yr}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <span>{yr}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTrendYear(yr)}
                        className="text-slate-400 hover:text-rose-600"
                        title={`Hapus tahun ${yr}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                {isAddingTrendYear ? (
                  <form onSubmit={handleAddTrendYear} className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="2000"
                      max="2100"
                      placeholder="Contoh: 2032"
                      value={newTrendYearInput}
                      onChange={(e) => setNewTrendYearInput(e.target.value)}
                      className="w-24 px-2 py-1 text-xs rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingTrendYear(false);
                        setNewTrendYearInput('');
                      }}
                      className="px-2 py-1 text-[11px] text-slate-500 hover:text-slate-700"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddingTrendYear(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 text-[11px] font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Tahun</span>
                  </button>
                )}
              </div>
            )}

            {/* Note status sumber database transaksi */}
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1.5 truncate">
                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="truncate">Sumber: <strong className="text-slate-800 dark:text-slate-200">{trendData.modelName}</strong></span>
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium shrink-0">
                {trendData.periodLabel}
              </span>
            </div>

            {/* Visual Bar Chart: Tinggi rendah proporsional dinamis berdasarkan pesanan/omset */}
            <div className="h-60 pt-6 flex items-end justify-between gap-1.5 sm:gap-2.5 px-2">
              {trendData.data.map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="text-[10px] font-semibold text-slate-700 dark:text-slate-200 opacity-0 group-hover:opacity-100 transition-opacity text-center whitespace-nowrap bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded shadow-2xs">
                    <div>{formatRupiah(bar.amount)}</div>
                    <div className="text-[9px] text-slate-500">{bar.volume} Trx</div>
                  </div>
                  <div
                    className="w-full max-w-10 bg-slate-200 dark:bg-slate-700 group-hover:bg-slate-900 dark:group-hover:bg-slate-100 rounded-t-xl transition-all duration-300 relative shadow-2xs"
                    style={{ height: bar.height }}
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {bar.day}
                  </span>
                </div>
              ))}
            </div>

            {/* 3 Box Ringkasan Metrik Riil Penjualan (Berdasarkan Grafik Periode) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-500 dark:text-slate-400 font-medium">Puncak Penjualan</div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatRupiah(trendData.peakPoint?.amount || 0)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Titik {trendData.peakPoint?.day || '-'} ({trendData.peakPoint?.volume || 0} Transaksi)
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-500 dark:text-slate-400 font-medium">
                  Rata-rata {trendPeriod === 'day' ? 'Harian' : trendPeriod === 'month' ? 'Bulanan' : 'Tahunan'}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatRupiah(trendData.averageAmount || 0)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Rata-rata per titik waktu
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="text-slate-500 dark:text-slate-400 font-medium">Total Akumulasi</div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatRupiah(trendData.totalRevenue || 0)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {trendData.totalVolume || 0} Total Transaksi
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* ========================================================= */}
        {/* KOLOM KANAN: PRODUK TERLARIS (DATA TRANSAKSI DATABASE)    */}
        {/* ========================================================= */}
        <div className="lg:col-span-5">
          <Card className="p-6 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    Produk Terlaris
                  </h3>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    <Award className="w-3 h-3 text-slate-500 dark:text-slate-400" />
                    Peringkat Penjualan
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pemeringkatan resmi berbasis kuantitas transaksi kasir
                </p>
              </div>

              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-medium shrink-0">
                ● Database Kasir
              </span>
            </div>

            {/* Banner Ringkasan Insight Penjualan Riil */}
            {topProductsData.modelSummary && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                <Award className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong className="font-semibold text-slate-900 dark:text-white">Insight Penjualan:</strong> {topProductsData.modelSummary}
                </p>
              </div>
            )}

            {/* List Produk Terlaris Berbasis Database Kasir */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {topProductsData.products.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada data penjualan atau seluruh transaksi kasir telah dibatalkan (VOID).
                </div>
              ) : (
                topProductsData.products.map((item) => (
                  <div key={item.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-black flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                        #{item.rank}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </h4>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {formatRupiah(item.price)} • {item.unit}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {item.soldCount} Terjual
                      </span>
                      <span className="text-[11px] text-slate-700 dark:text-slate-300 font-semibold">
                        {formatRupiah(item.totalRevenue)}
                      </span>
                    </div>
                  </div>

                  {/* Metadata Penjualan Riil: Porsi Omset & Insight */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                    <span className="text-slate-500 dark:text-slate-400 italic truncate">
                      "{item.insight || item.aiInsight}"
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200 shrink-0 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full text-[10px] border border-slate-200 dark:border-slate-700">
                      {item.salesBadge || `Peringkat #${item.rank}`} • {item.salesShare || item.aiConfidence || 'Terlaris'}
                    </span>
                  </div>
                </div>
              )))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
