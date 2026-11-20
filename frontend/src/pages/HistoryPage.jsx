import React, { useState, useMemo } from 'react';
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
import {
  Receipt,
  Calendar,
  ChevronRight,
  Printer,
  Edit3,
  Trash2,
  Search,
  AlertTriangle,
  User,
  FileSpreadsheet,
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

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Menghasilkan daftar tahun transaksi yang tersedia secara murni (pure).
 * @param {Array} transactions - Daftar transaksi.
 * @returns {Array<number>}
 */
function getAvailableYears(transactions) {
  const years = new Set([CURRENT_YEAR]);
  transactions.forEach((t) => {
    if (t.date) {
      const y = new Date(t.date).getFullYear();
      if (!isNaN(y)) years.add(y);
    }
  });
  return Array.from(years).sort((a, b) => b - a);
}

/**
 * Halaman Riwayat Transaksi Penjualan Frozen Food Azizah.
 * Dilengkapi fitur Audit & Rekapitulasi:
 * - Read: Pencarian, filter bulan, filter tahun, filter metode bayar, dan rincian struk belanja
 * - Update: Edit data transaksi kasir jika ada salah input
 * - Delete: Hapus / batalkan transaksi kasir dengan proteksi dialog konfirmasi
 * - Export: Unduh laporan rekapitulasi Excel tabel berwarna (.xls) per periode bulan & tahun
 */
export function HistoryPage() {
  const { transactions, updateTransaction, deleteTransaction } = useTransactions();
  const { activeUser: _activeUser } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [monthFilter, setMonthFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('ALL');

  const [selectedTrx, setSelectedTrx] = useState(null);
  const [printingTrx, setPrintingTrx] = useState(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // State untuk Update / Edit Transaksi
  const [editingTrx, setEditingTrx] = useState(null);
  const [editForm, setEditForm] = useState({
    cashierName: '',
    paymentMethod: 'TUNAI',
    totalAmount: '',
    cashGiven: '',
    status: 'SUKSES',
    note: '',
  });

  // State untuk Konfirmasi Hapus Transaksi (Mencegah Salah Pencet)
  const [deletingTrx, setDeletingTrx] = useState(null);

  // Daftar tahun yang tersedia dari data riwayat transaksi
  const availableYears = useMemo(() => getAvailableYears(transactions), [transactions]);

  // Filter transaksi berdasarkan pencarian, metode bayar, bulan, dan tahun
  const filteredTransactions = transactions.filter((trx) => {
    const matchSearch =
      trx.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.cashierName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trx.items.some((i) => i.name.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchMethod = methodFilter === 'ALL' || trx.paymentMethod === methodFilter;

    let matchMonth = true;
    let matchYear = true;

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

    return matchSearch && matchMethod && matchMonth && matchYear;
  });

  // Handler Buka Edit Modal
  const handleOpenEdit = (trx, e) => {
    if (e) e.stopPropagation();
    setEditingTrx(trx);
    setEditForm({
      cashierName: trx.cashierName || '',
      paymentMethod: trx.paymentMethod || 'TUNAI',
      totalAmount: String(trx.totalAmount || 0),
      cashGiven: String(trx.cashGiven || trx.totalAmount || 0),
      status: trx.status || 'SUKSES',
      note: trx.note || '',
    });
  };

  // Handler Simpan Perubahan Edit
  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingTrx) return;

    const numericTotal = Number(editForm.totalAmount) || 0;
    const numericCash = Number(editForm.cashGiven) || 0;
    const calculatedChange = Math.max(0, numericCash - numericTotal);

    updateTransaction(editingTrx.id, {
      cashierName: editForm.cashierName,
      paymentMethod: editForm.paymentMethod,
      totalAmount: numericTotal,
      cashGiven: numericCash,
      change: calculatedChange,
      status: editForm.status,
      note: editForm.note,
    });

    setEditingTrx(null);
  };

  // Handler Buka Konfirmasi Hapus
  const handleOpenDeleteConfirm = (trx, e) => {
    if (e) e.stopPropagation();
    setDeletingTrx(trx);
  };

  // Handler Eksekusi Hapus Transaksi
  const handleConfirmDelete = async () => {
    if (deletingTrx) {
      const target = deletingTrx;
      setDeletingTrx(null);
      if (selectedTrx?.id === target.id || selectedTrx?.invoiceNo === target.invoiceNo) {
        setSelectedTrx(null);
      }
      await deleteTransaction(target.backendId || target.id || target.invoiceNo, target);
    }
  };

  // Handler Ekspor Riwayat Transaksi ke Excel Berwarna (.xls)
  // Menyesuaikan judul, subjudul, metadata, dan nama berkas berdasarkan filter bulan & tahun
  const handleExportExcel = () => {
    const totalOmset = filteredTransactions.reduce((sum, t) => sum + (Number(t.totalAmount) || 0), 0);
    const summaryCards = [
      { label: 'Total Transaksi', value: `${filteredTransactions.length} Pesanan` },
      { label: 'Akumulasi Omset', value: formatRupiah(totalOmset) },
      { label: 'Status Audit', value: 'Sesuai Sistem POS' },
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

    const rows = filteredTransactions.map((trx) => ({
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
        { label: 'Total Rekaman', value: `${filteredTransactions.length} Transaksi` },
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

            {/* Filter Tahun */}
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
          </div>
        </div>

        {/* Info Filter Aktif */}
        {(monthFilter !== 'ALL' || yearFilter !== 'ALL' || methodFilter !== 'ALL' || searchQuery) && (
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-300">
            <span className="font-medium">
              Menampilkan <strong>{filteredTransactions.length}</strong> transaksi
              {monthFilter !== 'ALL' && ` • Bulan ${MONTH_NAMES.find((m) => m.value === monthFilter)?.label}`}
              {yearFilter !== 'ALL' && ` • Tahun ${yearFilter}`}
              {methodFilter !== 'ALL' && ` • Metode ${methodFilter}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMonthFilter('ALL');
                setYearFilter('ALL');
                setMethodFilter('ALL');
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

                {/* Tombol Aksi CRUD (Edit, Hapus, Detail) */}
                <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={(e) => handleOpenEdit(trx, e)}
                    className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 border border-slate-200 dark:border-slate-700 transition-colors"
                    title="Edit / Koreksi Transaksi"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleOpenDeleteConfirm(trx, e)}
                    className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-slate-200 dark:border-slate-700 transition-colors"
                    title="Hapus Transaksi (Konfirmasi)"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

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
              <Button
                variant="outline"
                size="sm"
                icon={<Edit3 className="w-4 h-4" />}
                onClick={() => {
                  const trx = selectedTrx;
                  setSelectedTrx(null);
                  handleOpenEdit(trx);
                }}
              >
                Edit
              </Button>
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
              <div className="font-semibold text-slate-700">Rincian Item:</div>
              <div className="divide-y divide-slate-100">
                {selectedTrx.items.map((item, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between">
                    <div>
                      <div className="font-medium text-slate-800">{item.name}</div>
                      <div className="text-slate-400 text-[11px]">
                        {item.qty} × {formatRupiah(item.price)}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-900">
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

      {/* 2. MODAL EDIT / UPDATE TRANSAKSI (Mencegah Salah Pencet) */}
      <Modal
        isOpen={Boolean(editingTrx)}
        onClose={() => setEditingTrx(null)}
        title="Edit / Koreksi Transaksi Kasir"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setEditingTrx(null)}>
              Batal
            </Button>
            <Button size="sm" onClick={handleSaveEdit}>
              Simpan Perubahan
            </Button>
          </div>
        }
      >
        {editingTrx && (
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs text-left">
            <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl border border-blue-200 dark:border-blue-900/60 text-blue-800 dark:text-blue-300 space-y-1">
              <div className="font-bold">ID Transaksi: {editingTrx.id}</div>
              <p className="text-[11px] text-blue-700">
                Fitur ini membantu Anda memperbaiki kesalahan pencet pada nominal uang, metode bayar, atau status transaksi.
              </p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Nama Kasir / Petugas</label>
              <Input
                value={editForm.cashierName}
                onChange={(e) => setEditForm({ ...editForm, cashierName: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Metode Pembayaran</label>
                <select
                  value={editForm.paymentMethod}
                  onChange={(e) => setEditForm({ ...editForm, paymentMethod: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="TUNAI">TUNAI (Cash)</option>
                  <option value="QRIS">QRIS / Transfer</option>
                  <option value="TRANSFER">Transfer Bank BRI</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Status Transaksi</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-600"
                >
                  <option value="SUKSES">SUKSES</option>
                  <option value="BATAL (VOID)">BATAL (VOID)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Total Belanja (Rp)</label>
                <Input
                  type="number"
                  value={editForm.totalAmount}
                  onChange={(e) => setEditForm({ ...editForm, totalAmount: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">
                  Uang Diterima <span className="text-rose-600 font-bold">*Wajib Diisi</span>
                </label>
                <Input
                  type="number"
                  value={editForm.cashGiven}
                  onChange={(e) => setEditForm({ ...editForm, cashGiven: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex justify-between items-center">
              <span className="font-medium text-slate-600 dark:text-slate-300">Kalkulasi Kembalian:</span>
              <span className="font-bold text-emerald-700 text-sm">
                {formatRupiah(Math.max(0, (Number(editForm.cashGiven) || 0) - (Number(editForm.totalAmount) || 0)))}
              </span>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700">Catatan Transaksi / Pembeli</label>
              <Input
                placeholder="Contoh: Salah pencet nominal tunai saat input"
                value={editForm.note}
                onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
              />
            </div>
          </form>
        )}
      </Modal>

      {/* 3. MODAL KONFIRMASI HAPUS TRANSAKSI (Mencegah Salah Hapus / Delete) */}
      <Modal
        isOpen={Boolean(deletingTrx)}
        onClose={() => setDeletingTrx(null)}
        title="Konfirmasi Hapus Transaksi"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingTrx(null)}
            >
              Batal (Jangan Hapus)
            </Button>
            <Button
              size="sm"
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl"
              onClick={handleConfirmDelete}
              icon={<Trash2 className="w-4 h-4" />}
            >
              Ya, Hapus Transaksi
            </Button>
          </div>
        }
      >
        {deletingTrx && (
          <div className="space-y-4 text-center py-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">
                Hapus Transaksi {deletingTrx.id}?
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Tindakan ini dibuat dengan proteksi konfirmasi untuk mencegah salah pencet. Transaksi senilai{' '}
                <span className="font-bold text-slate-800">{formatRupiah(deletingTrx.totalAmount)}</span> akan dihapus dari riwayat penjualan.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-left space-y-1 text-slate-600 dark:text-slate-300 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Waktu Transaksi:</span>
                <span className="font-medium text-slate-800">{formatTanggal(deletingTrx.date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir Petugas:</span>
                <span className="font-medium text-slate-800">{deletingTrx.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span>Metode Pembayaran:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{deletingTrx.paymentMethod}</span>
              </div>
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
