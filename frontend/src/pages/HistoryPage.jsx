import React, { useState, useMemo, useEffect } from 'react';
import { useTransactions } from '../context/useTransactions';
import { useAuth } from '../context/useAuth';
import { formatRupiah, formatTanggal } from '../utils/formatters';
import { exportToCsv } from '../utils/csvExport';
import { exportToExcelTable } from '../utils/excelExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { ReceiptModal } from '../components/layout/ReceiptModal';
import { ActiveRoleBadge } from '../components/ui/ActiveRoleBadge';
import { getCustomYears, addCustomYear, removeCustomYear } from '../utils/customYears';
import {
  Receipt,
  Calendar,
  ChevronRight,
  Printer,
  Ban,
  Search,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  User,
  FileSpreadsheet,
  Plus,
  X,
} from 'lucide-react';

const MONTH_NAMES = [
  { value: '1', label: 'Januari' },
  { value: '2', label: 'Februari' },
  { value: '3', label: 'Maret' },
  { value: '4', label: 'April' },
  { value: '5', label: 'Mei' },
  { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' },
  { value: '8', label: 'Agustus' },
  { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' },
  { value: '11', label: 'November' },
  { value: '12', label: 'Desember' },
];

/**
 * Menghasilkan daftar tahun transaksi jangka panjang dan dinamis.
 * Mendukung opsi tahun dari awal rintisan toko (2024) hingga tahun masa depan (+5 tahun / min 2030).
 *
 * @param {Array} transactions - Daftar transaksi.
 * @returns {Array<number>}
 */
function getAvailableYears(transactions, customYears = []) {
  const currentYear = new Date().getFullYear();
  const startYear = 2024; // Tahun awal rintisan toko Frozen Food Azizah
  const endYear = Math.max(currentYear + 5, 2030); // Opsi tahun jangka panjang

  const years = new Set(customYears);
  for (let y = startYear; y <= endYear; y++) {
    years.add(y);
  }

  if (Array.isArray(transactions)) {
    transactions.forEach((t) => {
      if (t.date) {
        const y = new Date(t.date).getFullYear();
        if (!isNaN(y)) years.add(y);
      }
    });
  }

  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Halaman Riwayat Transaksi Penjualan Frozen Food Azizah.
 * Dilengkapi fitur Audit & Rekapitulasi:
 * - Read: Pencarian, filter bulan, filter tahun, filter metode bayar, dan rincian struk belanja
 * - Void (Batalkan Transaksi): Pembatalan transaksi aman dengan pengembalian stok otomatis ke produk
 * - Export: Unduh laporan rekapitulasi Excel tabel berwarna (.xls) per periode bulan & tahun
 */
export function HistoryPage() {
  const { transactions, voidTransaction, refreshTransactions } = useTransactions();
  const { activeUser: _activeUser } = useAuth();

  // Pastikan data riwayat selalu disinkronkan dengan database saat halaman dibuka
  useEffect(() => {
    refreshTransactions?.();
  }, [refreshTransactions]);

  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'SUCCESS' | 'VOID'

  const [selectedTrx, setSelectedTrx] = useState(null);
  const [printingTrx, setPrintingTrx] = useState(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // State untuk Modal Konfirmasi Void (Batalkan Transaksi)
  const [voidingTrx, setVoidingTrx] = useState(null);
  const [voidReason, setVoidReason] = useState('Permintaan pembeli / salah input kasir');
  const [isVoidLoading, setIsVoidLoading] = useState(false);

  // State untuk Modal Sukses Feedback Pembatalan Transaksi
  const [voidSuccessData, setVoidSuccessData] = useState(null);

  // State Tahun Kustom CRM (Owner dapat menambah tahun manual tanpa ubah kode)
  const [customYears, setCustomYears] = useState(getCustomYears);
  const [isAddingYear, setIsAddingYear] = useState(false);
  const [newYearInput, setNewYearInput] = useState('');

  useEffect(() => {
    const syncYears = () => setCustomYears(getCustomYears());
    window.addEventListener('custom_years_updated', syncYears);
    return () => window.removeEventListener('custom_years_updated', syncYears);
  }, []);

  const handleAddCustomYear = (e) => {
    e.preventDefault();
    try {
      const updated = addCustomYear(newYearInput);
      setCustomYears(updated);
      setYearFilter(String(parseInt(newYearInput, 10)));
      setNewYearInput('');
      setIsAddingYear(false);
    } catch {
      // Abaikan input tidak valid
    }
  };

  const handleRemoveCustomYear = (yr) => {
    const updated = removeCustomYear(yr);
    setCustomYears(updated);
    if (String(yearFilter) === String(yr)) {
      setYearFilter('ALL');
    }
  };

  // Daftar tahun yang tersedia dari data riwayat transaksi & tahun kustom
  const availableYears = useMemo(
    () => getAvailableYears(transactions, customYears),
    [transactions, customYears]
  );

  // Filter transaksi berdasarkan pencarian, metode bayar, bulan, dan tahun
  const filteredTransactions = transactions.filter((trx) => {
    const matchSearch =
      trx.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.cashierName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.items.some((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchMethod = methodFilter === 'ALL' || trx.paymentMethod === methodFilter;

    let matchMonth = true;
    let matchYear = true;
    let matchStatus = true;

    const isVoid = trx.status === 'BATAL (VOID)' || trx.status === 'BATAL' || trx.status === 'VOID';
    if (statusFilter === 'SUCCESS') {
      matchStatus = !isVoid;
    } else if (statusFilter === 'VOID') {
      matchStatus = isVoid;
    }

    if (trx.date) {
      const d = new Date(trx.date);
      if (!isNaN(d.getTime())) {
        if (monthFilter !== 'ALL') {
          matchMonth = d.getMonth() + 1 === Number(monthFilter);
        }
        if (yearFilter !== 'ALL') {
          matchYear = d.getFullYear() === Number(yearFilter);
        }
      }
    }

    return matchSearch && matchMethod && matchStatus && matchMonth && matchYear;
  });

  // Handler Buka Modal Konfirmasi Batalkan Transaksi (Void)
  const handleOpenVoidModal = (trx, e) => {
    if (e) e.stopPropagation();
    setVoidingTrx(trx);
    setVoidReason('Permintaan pembeli / salah input kasir');
  };

  // Handler Eksekusi Batalkan Transaksi (Void & Restock)
  const handleConfirmVoid = async () => {
    if (!voidingTrx) return;
    const target = voidingTrx;
    setIsVoidLoading(true);

    try {
      const targetId = target.backendId || target.id || target.invoiceNo;
      await voidTransaction(targetId, voidReason, target);

      // Tutup modal konfirmasi & modal struk jika aktif
      setVoidingTrx(null);
      if (selectedTrx?.id === target.id || selectedTrx?.invoiceNo === target.invoiceNo) {
        setSelectedTrx(null);
      }

      // Tampilkan modal feedback sukses pembatalan pesanan
      setVoidSuccessData({
        id: target.id,
        totalAmount: target.totalAmount,
        itemsCount: Array.isArray(target.items) ? target.items.reduce((acc, it) => acc + (it.qty || 1), 0) : 0,
        items: target.items || [],
        reason: voidReason,
      });
    } catch (err) {
      console.error('Gagal membatalkan transaksi:', err);
    } finally {
      setIsVoidLoading(false);
    }
  };

  // Handler Ekspor Riwayat Transaksi ke Excel Berwarna (.xls)
  // Menyesuaikan judul, subjudul, metadata, dan nama berkas berdasarkan filter bulan & tahun.
  // Transaksi berstatus VOID tidak dimasukkan ke dalam perhitungan hasil rekapitulasi Excel.
  const handleExportExcel = () => {
    const exportableTransactions = filteredTransactions.filter(
      (t) => t.status !== 'BATAL (VOID)' && t.status !== 'BATAL' && t.status !== 'VOID'
    );
    const totalOmset = exportableTransactions.reduce((sum, t) => sum + (Number(t.totalAmount) || 0), 0);
    const summaryCards = [
      { label: 'Total Pesanan Sah', value: `${exportableTransactions.length} Transaksi` },
      { label: 'Akumulasi Omset Bersih', value: formatRupiah(totalOmset) },
      { label: 'Status Audit', value: 'Bebas Transaksi Batal/Void' },
    ];

    const selectedMonthObj = MONTH_NAMES.find((m) => m.value === String(monthFilter));
    const monthLabel = selectedMonthObj ? selectedMonthObj.label : 'Semua Bulan';
    const yearLabel = yearFilter === 'ALL' ? 'Semua Tahun' : String(yearFilter);

    let periodString = 'Semua Periode';
    let fileSuffix = 'semua-periode';
    if (monthFilter !== 'ALL' && yearFilter !== 'ALL') {
      periodString = `${monthLabel} ${yearLabel}`;
      fileSuffix = `${monthLabel.toLowerCase()}-${yearLabel}`;
    } else if (monthFilter !== 'ALL') {
      periodString = `Bulan ${monthLabel}`;
      fileSuffix = `bulan-${monthLabel.toLowerCase()}`;
    } else if (yearFilter !== 'ALL') {
      periodString = `Tahun ${yearLabel}`;
      fileSuffix = `tahun-${yearLabel}`;
    }

    const columns = [
      { key: 'id', label: 'ID Transaksi', align: 'left', width: 140 },
      { key: 'date', label: 'Waktu Transaksi', align: 'left', width: 160 },
      { key: 'cashierName', label: 'Petugas Kasir', align: 'left', width: 140 },
      { key: 'paymentMethod', label: 'Metode Bayar', align: 'center', width: 110 },
      { key: 'itemsSummary', label: 'Daftar Item Belanja', align: 'left', width: 260 },
      { key: 'totalAmount', label: 'Total Belanja', align: 'right', width: 120 },
      { key: 'cashGiven', label: 'Uang Diterima', align: 'right', width: 120 },
      { key: 'change', label: 'Kembalian', align: 'right', width: 110 },
      { key: 'status', label: 'Status', align: 'center', isBadge: true, width: 100 },
    ];

    const rows = exportableTransactions.map((trx) => ({
      id: trx.id,
      date: formatTanggal(trx.date),
      cashierName: trx.cashierName || 'Kasir',
      paymentMethod: trx.paymentMethod || 'TUNAI',
      itemsSummary: Array.isArray(trx.items)
        ? trx.items.map((i) => `${i.name} (${i.qty}x)`).join('; ')
        : '-',
      totalAmount: formatRupiah(trx.totalAmount),
      cashGiven: formatRupiah(trx.cashGiven),
      change: formatRupiah(trx.change),
      status: trx.status || 'SUKSES',
    }));

    exportToExcelTable({
      filename: `riwayat-transaksi-azizah-${fileSuffix}`,
      title: 'LAPORAN REKAPITULASI TRANSAKSI KASIR',
      subtitle: `Toko Frozen Food Azizah Lupak Dalam - Periode: ${periodString}`,
      metadata: [
        { label: 'Periode Laporan', value: periodString },
        { label: 'Filter Bulan', value: monthLabel },
        { label: 'Filter Tahun', value: yearLabel },
        { label: 'Filter Pembayaran', value: methodFilter === 'ALL' ? 'Semua Metode' : methodFilter },
        { label: 'Total Pesanan Sah', value: `${exportableTransactions.length} Transaksi` },
      ],
      summaryCards,
      columns,
      rows,
      totals: {
        totalAmount: formatRupiah(totalOmset),
      },
    });
  };

  // Handler Ekspor Riwayat Transaksi ke CSV cadangan (FR-RPT-07)
  const _handleExportCsv = () => {
    const columns = [
      { key: 'id', label: 'ID Transaksi' },
      { key: 'date', label: 'Waktu Transaksi', formatter: (val) => formatTanggal(val) },
      { key: 'cashierName', label: 'Petugas Kasir' },
      { key: 'paymentMethod', label: 'Metode Pembayaran' },
      { key: 'totalAmount', label: 'Total Belanja (Rp)' },
      { key: 'cashGiven', label: 'Uang Diterima (Rp)' },
      { key: 'change', label: 'Kembalian (Rp)' },
      { key: 'status', label: 'Status' },
      {
        key: 'items',
        label: 'Daftar Item Dibeli',
        formatter: (items) =>
          Array.isArray(items)
            ? items.map((i) => `${i.name} (${i.qty}x)`).join('; ')
            : '',
      },
    ];

    exportToCsv(
      `riwayat-transaksi-azizah-${new Date().toISOString().slice(0, 10)}.csv`,
      filteredTransactions,
      columns
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman Riwayat */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Audit & Riwayat Transaksi Kasir
            </h1>
            <Badge variant="info">Buku Kasir Penjualan</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pemeriksaan rekaman transaksi penjualan, filter periode bulan & tahun, cetak ulang struk, dan ekspor laporan Excel
          </p>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <ActiveRoleBadge />
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportExcel}
            icon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
            className="border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100/70 font-semibold rounded-xl text-xs shadow-2xs"
            title="Unduh laporan transaksi dalam format Excel tabel berwarna"
          >
            Ekspor Excel (.xls)
          </Button>
        </div>
      </div>

      {/* Bar Pencarian & Filter Multi-Kriteria (Bulan, Tahun, Metode Pembayaran) */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="w-full lg:w-80">
            <Input
              placeholder="Cari ID transaksi, kasir, atau produk..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter Bulan */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs shadow-2xs">
              <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer pr-1"
                aria-label="Filter Bulan"
              >
                <option value="ALL" className="bg-white dark:bg-slate-800">Semua Bulan</option>
                {MONTH_NAMES.map((m) => (
                  <option key={m.value} value={m.value} className="bg-white dark:bg-slate-800">
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter Tahun + Penambahan Tahun Manual (CRM) */}
            <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs shadow-2xs">
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold focus:outline-none cursor-pointer pr-1"
                aria-label="Filter Tahun"
              >
                <option value="ALL" className="bg-white dark:bg-slate-800">Semua Tahun</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-white dark:bg-slate-800">
                    {yr}
                  </option>
                ))}
              </select>

              {isAddingYear ? (
                <form onSubmit={handleAddCustomYear} className="flex items-center gap-1 pl-1 border-l border-slate-200 dark:border-slate-700">
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    placeholder="2035"
                    value={newYearInput}
                    onChange={(e) => setNewYearInput(e.target.value)}
                    className="w-16 px-1.5 py-0.5 text-xs rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700"
                  >
                    Tambah
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingYear(false);
                      setNewYearInput('');
                    }}
                    className="px-1.5 py-0.5 text-[11px] text-slate-500 hover:text-slate-700"
                  >
                    Batal
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1 pl-1.5 border-l border-slate-200 dark:border-slate-700">
                  {yearFilter !== 'ALL' && customYears.includes(Number(yearFilter)) && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomYear(yearFilter)}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      title={`Hapus tahun kustom ${yearFilter}`}
                    >
                      <X className="w-3 h-3" />
                      <span>Hapus</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAddingYear(true)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
                    title="Tambah tahun kustom secara manual"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tahun</span>
                  </button>
                </div>
              )}
            </div>

            {/* Filter Metode Pembayaran */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
              {['ALL', 'TUNAI', 'QRIS'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setMethodFilter(method)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${methodFilter === method
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                    }`}
                >
                  {method === 'ALL' ? 'Semua Metode' : method}
                </button>
              ))}
            </div>

            {/* Filter Status Transaksi: Semua, Pesanan Sah, Dibatalkan (Void) */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar border-l border-slate-200 dark:border-slate-700 pl-1.5">
              {[
                { key: 'ALL', label: 'Semua Status' },
                { key: 'SUCCESS', label: 'Pesanan Sah' },
                { key: 'VOID', label: 'Batal (Void)' },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStatusFilter(st.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${statusFilter === st.key
                      ? st.key === 'VOID'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                    }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Info Filter Aktif */}
        {(monthFilter !== 'ALL' || yearFilter !== 'ALL' || methodFilter !== 'ALL' || statusFilter !== 'ALL' || searchQuery) && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-300">
            <span className="font-medium">
              Menampilkan <strong>{filteredTransactions.length}</strong> transaksi
              {monthFilter !== 'ALL' && ` • Bulan ${MONTH_NAMES.find((m) => m.value === monthFilter)?.label}`}
              {yearFilter !== 'ALL' && ` • Tahun ${yearFilter}`}
              {methodFilter !== 'ALL' && ` • Metode ${methodFilter}`}
              {statusFilter !== 'ALL' && ` • ${statusFilter === 'SUCCESS' ? 'Pesanan Sah Saja' : 'Batal/Void Saja'}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMonthFilter('ALL');
                setYearFilter('ALL');
                setMethodFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>

      {/* Daftar Kartu Transaksi */}
      <div className="space-y-3">
        {filteredTransactions.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 text-xs border-slate-200 dark:border-slate-700">
            <Receipt className="w-10 h-10 mx-auto mb-2 text-slate-300" />
            Tidak ada riwayat transaksi yang cocok dengan kriteria pencarian.
          </Card>
        ) : (
          filteredTransactions.map((trx) => (
            <Card
              key={trx.id}
              isInteractive
              onClick={() => setSelectedTrx(trx)}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-blue-300 dark:hover:border-blue-500 transition-all bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-700"
            >
              {/* Info Sisi Kiri */}
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Receipt className="w-5 h-5" />
                </div>
                <div className="space-y-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{trx.id}</span>
                    <Badge variant={trx.paymentMethod === 'QRIS' ? 'info' : 'success'}>
                      {trx.paymentMethod}
                    </Badge>
                    <Badge variant={trx.status === 'SUKSES' ? 'success' : 'danger'}>
                      {trx.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatTanggal(trx.date)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                      <User className="w-3 h-3 text-slate-400" />
                      {trx.cashierName}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 dark:text-slate-300 line-clamp-1">
                    {trx.items.map((i) => `${i.name} (${i.qty}x)`).join(', ')}
                  </p>
                </div>
              </div>

              {/* Info Sisi Kanan: Total, Uang Diterima & Tombol Aksi CRUD */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <div className="text-left sm:text-right">
                  <div className="text-base font-extrabold text-slate-900 dark:text-white">
                    {formatRupiah(trx.totalAmount)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Diterima: <span className="text-slate-600 dark:text-slate-300 dark:text-slate-300 font-semibold">{formatRupiah(trx.cashGiven)}</span>
                  </div>
                </div>

                {/* Tombol Aksi: Batalkan Transaksi & Detail Struk */}
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  {trx.status === 'BATAL (VOID)' || trx.status === 'BATAL' ? (
                    <span className="px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 rounded-lg border border-rose-200 dark:border-rose-900/60">
                      Voided
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => handleOpenVoidModal(trx, e)}
                      className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-slate-200 dark:border-slate-700 transition-colors"
                      title="Batalkan Transaksi (Kembalikan Stok)"
                    >
                      <Ban className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedTrx(trx)}
                    className="p-2 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Lihat Struk Lengkap"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* 1. MODAL DETAIL STRUK TRANSAKSI */}
      <Modal
        isOpen={Boolean(selectedTrx)}
        onClose={() => setSelectedTrx(null)}
        title="Rincian Struk Transaksi"
        footer={
          <div className="flex items-center justify-between w-full">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<Printer className="w-4 h-4" />}
                onClick={() => {
                  setPrintingTrx(selectedTrx);
                  setIsReceiptModalOpen(true);
                }}
              >
                Cetak Struk
              </Button>
              {selectedTrx && selectedTrx.status !== 'BATAL (VOID)' && selectedTrx.status !== 'BATAL' && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Ban className="w-4 h-4 text-rose-600" />}
                  onClick={() => {
                    const trx = selectedTrx;
                    setSelectedTrx(null);
                    handleOpenVoidModal(trx);
                  }}
                  className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  Batalkan Pesanan
                </Button>
              )}
            </div>
            <Button size="sm" onClick={() => setSelectedTrx(null)}>
              Tutup
            </Button>
          </div>
        }
      >
        {selectedTrx && (
          <div className="space-y-4 text-xs">
            <div className="text-center pb-3 border-b border-dashed border-slate-200 dark:border-slate-700">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">FROZEN FOOD AZIZAH</h4>
              <p className="text-slate-500">Jl. Keramat RT 05, Lupak Dalam, Kapuas Kuala</p>
              <div className="mt-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {selectedTrx.id} • {formatTanggal(selectedTrx.date)}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                Kasir: <span className="font-semibold">{selectedTrx.cashierName}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-slate-700 dark:text-slate-200">Rincian Item:</div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {selectedTrx.items.map((item, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between">
                    <div>
                      <div className="font-medium text-slate-800 dark:text-slate-200">{item.name}</div>
                      <div className="text-slate-400 text-[11px]">
                        {item.qty} × {formatRupiah(item.price)}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {formatRupiah(item.subtotal || item.price * item.qty)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-dashed border-slate-200 dark:border-slate-700 space-y-1.5">
              <div className="flex justify-between font-bold text-slate-900 dark:text-white text-sm">
                <span>Total Belanja:</span>
                <span>{formatRupiah(selectedTrx.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Metode Pembayaran:</span>
                <span className="font-semibold">{selectedTrx.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Uang Diterima:</span>
                <span className="font-semibold">{formatRupiah(selectedTrx.cashGiven)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Kembalian:</span>
                <span className="font-semibold text-emerald-600">{formatRupiah(selectedTrx.change)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Status Transaksi:</span>
                <Badge variant={selectedTrx.status === 'SUKSES' ? 'success' : 'danger'}>
                  {selectedTrx.status}
                </Badge>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* 2. MODAL KONFIRMASI BATALKAN TRANSAKSI (VOID & RESTOCK) */}
      <Modal
        isOpen={Boolean(voidingTrx)}
        onClose={() => !isVoidLoading && setVoidingTrx(null)}
        title="Konfirmasi Pembatalan Transaksi (Void)"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              disabled={isVoidLoading}
              onClick={() => setVoidingTrx(null)}
            >
              Kembali
            </Button>
            <Button
              size="sm"
              disabled={isVoidLoading}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl"
              onClick={handleConfirmVoid}
              icon={<Ban className="w-4 h-4" />}
            >
              {isVoidLoading ? 'Memproses...' : 'Ya, Batalkan & Kembalikan Stok'}
            </Button>
          </div>
        }
      >
        {voidingTrx && (
          <div className="space-y-4 text-left py-1 text-xs">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Transaksi tidak akan dihapus dari riwayat</p>
                <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                  Status transaksi akan diubah menjadi <strong>BATAL (VOID)</strong> agar tidak terjadi anomali data keuangan.
                  Seluruh barang dalam pesanan ini akan <strong>otomatis dikembalikan ke stok produk</strong>.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex justify-between items-center pb-2 border-b border-slate-200 dark:border-slate-700">
                <span className="text-slate-500">ID Transaksi:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{voidingTrx.id}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Total Nominal:</span>
                <span className="font-extrabold text-slate-900 dark:text-white text-sm">{formatRupiah(voidingTrx.totalAmount)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Petugas Kasir:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{voidingTrx.cashierName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Jumlah Item:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {voidingTrx.items?.length || 0} jenis ({voidingTrx.items?.reduce((a, b) => a + (b.qty || 1), 0) || 0} pcs)
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-slate-700 dark:text-slate-300">
                Alasan Pembatalan Transaksi:
              </label>
              <Input
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Tuliskan alasan pembatalan..."
              />
            </div>
          </div>
        )}
      </Modal>

      {/* 3. MODAL SUKSES FEEDBACK PEMBATALAN TRANSAKSI (ANTI-AI SLOP) */}
      <Modal
        isOpen={Boolean(voidSuccessData)}
        onClose={() => setVoidSuccessData(null)}
        title="Pesanan Berhasil Dibatalkan"
        footer={
          <div className="flex items-center justify-end w-full">
            <Button size="sm" onClick={() => setVoidSuccessData(null)}>
              Selesai
            </Button>
          </div>
        }
      >
        {voidSuccessData && (
          <div className="space-y-4 py-2 text-center text-xs">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Transaksi Telah Dibatalkan (VOID)
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                Data tetap tercatat di sistem pembukuan sebagai audit riwayat dan tidak hilang.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-left space-y-2">
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Nota Transaksi:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{voidSuccessData.id}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Nominal Dibatalkan:</span>
                <span className="font-bold text-slate-900 dark:text-white">{formatRupiah(voidSuccessData.totalAmount)}</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                <span>Stok Dikembalikan:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  +{voidSuccessData.itemsCount} unit ke katalog
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-left">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="text-[11px] leading-tight font-medium">
                Semua stok produk pada transaksi ini telah otomatis dikembalikan ke etalase & halaman produk.
              </span>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cetak Struk Penjualan */}
      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => {
          setIsReceiptModalOpen(false);
          setPrintingTrx(null);
        }}
        transaction={printingTrx}
      />
    </div>
  );
}
