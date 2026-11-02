import React, { useState, useEffect } from 'react';
import { MOCK_REVENUE_SUMMARY, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah } from '../utils/formatters';
import { exportToCsv } from '../utils/csvExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  AlertCircle,
  ArrowUpRight,
  BarChart2,
  Calendar,
  Download,
  Users,
  UserPlus,
  KeyRound,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';

const STAFF_STORAGE_KEY = 'frozen_food_azizah_staff_list';

const DEFAULT_STAFF = [
  {
    id: 'usr-1',
    name: 'Ibu Ratna Wati',
    email: 'ratna.wati@frozenazizah.id',
    role: 'owner',
    badge: 'Owner',
    status: 'ACTIVE',
    createdAt: '2026-01-10',
  },
  {
    id: 'usr-2',
    name: 'Ahmad Hidayat',
    email: 'kasir@frozenazizah.id',
    role: 'staff',
    badge: 'Kasir',
    status: 'ACTIVE',
    createdAt: '2026-03-15',
  },
];

/**
 * Halaman Laporan Pendapatan & Bisnis Frozen Food Azizah (Khusus Owner).
 * Fitur:
 * - Ringkasan omset harian, mingguan, bulanan, margin laba, tren grafik 7 hari, dan produk terlaris
 * - Ekspor Laporan Bisnis ke format CSV (FR-RPT-07)
 * - Manajemen Akun Pegawai/Kasir oleh Owner: Tambah kasir, Ubah status aktif/nonaktif, Reset password (FR-AUTH-04)
 */
export function ReportsPage() {
  const [period, setPeriod] = useState('today');

  // State Manajemen Pegawai oleh Owner (FR-AUTH-04)
  const [staffList, setStaffList] = useState(() => {
    try {
      const saved = localStorage.getItem(STAFF_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_STAFF;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(staffList));
    } catch {
      // Fallback
    }
  }, [staffList]);

  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isAddStaffOpen, setIsAddStaffOpen] = useState(false);
  const [resetPwdSuccess, setResetPwdSuccess] = useState('');
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
  });

  // Data tiruan tren penjualan 7 hari terakhir
  const weeklyTrends = [
    { day: 'Sen', amount: 520000, height: '45%' },
    { day: 'Sel', amount: 680000, height: '60%' },
    { day: 'Rab', amount: 450000, height: '40%' },
    { day: 'Kam', amount: 720000, height: '65%' },
    { day: 'Jum', amount: 890000, height: '80%' },
    { day: 'Sab', amount: 1150000, height: '100%' },
    { day: 'Min', amount: 980000, height: '88%' },
  ];

  // Ekspor Laporan ke CSV (FR-RPT-07)
  const handleExportReportCsv = () => {
    const reportData = [
      {
        kategori: 'Pendapatan Hari Ini',
        nilai: formatRupiah(MOCK_REVENUE_SUMMARY.todayRevenue),
        keterangan: `${MOCK_REVENUE_SUMMARY.todayOrders} transaksi tercatat`,
      },
      {
        kategori: 'Omset Pekan Ini',
        nilai: formatRupiah(MOCK_REVENUE_SUMMARY.weeklyRevenue),
        keterangan: 'Akumulasi 7 hari operasional',
      },
      {
        kategori: 'Omset Bulan Ini',
        nilai: formatRupiah(MOCK_REVENUE_SUMMARY.monthlyRevenue),
        keterangan: 'Target tercapai 84%',
      },
      {
        kategori: 'Margin Keuntungan Rata-rata',
        nilai: '26.3%',
        keterangan: 'Laba kotor setelah HPP produk',
      },
      ...MOCK_PRODUCTS.slice(0, 5).map((p, i) => ({
        kategori: `Produk Terlaris #${i + 1}`,
        nilai: p.name,
        keterangan: `${formatRupiah(p.price)} (${p.unit})`,
      })),
    ];

    const columns = [
      { key: 'kategori', label: 'Indikator Keuangan / Produk' },
      { key: 'nilai', label: 'Nilai Ringkasan' },
      { key: 'keterangan', label: 'Keterangan Tambahan' },
    ];

    exportToCsv(
      `laporan-omset-azizah-${period}-${new Date().toISOString().slice(0, 10)}.csv`,
      reportData,
      columns
    );
  };

  // Handler Tambah Pegawai Baru
  const handleAddStaffSubmit = (e) => {
    e.preventDefault();
    if (!newStaffForm.name || !newStaffForm.email) return;

    const newStaff = {
      id: `usr-${Date.now().toString().slice(-4)}`,
      name: newStaffForm.name,
      email: newStaffForm.email,
      role: newStaffForm.role,
      badge: newStaffForm.role === 'owner' ? 'Owner' : 'Kasir',
      status: 'ACTIVE',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setStaffList((prev) => [...prev, newStaff]);
    setNewStaffForm({ name: '', email: '', password: '', role: 'staff' });
    setIsAddStaffOpen(false);
  };

  // Handler Toggle Status Pegawai (Aktif / Nonaktif)
  const handleToggleStaffStatus = (id) => {
    setStaffList((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const newStatus = s.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
          return { ...s, status: newStatus };
        }
        return s;
      })
    );
  };

  // Handler Reset Password Pegawai (FR-AUTH-04)
  const handleResetPassword = (staff) => {
    setResetPwdSuccess(`Password akun ${staff.name} berhasil di-reset ke default: "kasir123"`);
    setTimeout(() => setResetPwdSuccess(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Laporan Pendapatan & Bisnis
            </h1>
            <Badge variant="info">Khusus Owner</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pantau arus kas penjualan toko, tren pendapatan mingguan, dan margin keuntungan
          </p>
        </div>

        {/* Tombol Aksi Owner: Kelola Pegawai & Ekspor CSV */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsStaffModalOpen(true)}
            icon={<Users className="w-4 h-4" />}
            className="border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold rounded-xl"
          >
            Kelola Pegawai ({staffList.length})
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handleExportReportCsv}
            icon={<Download className="w-4 h-4" />}
            className="border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold rounded-xl"
          >
            Ekspor Laporan (CSV)
          </Button>

          {/* Filter Periode */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setPeriod('today')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                period === 'today'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hari Ini
            </button>
            <button
              type="button"
              onClick={() => setPeriod('week')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                period === 'week'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              7 Hari
            </button>
            <button
              type="button"
              onClick={() => setPeriod('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                period === 'month'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bulan Ini
            </button>
          </div>
        </div>
      </div>

      {/* Pesan Sukses Reset Password jika ada */}
      {resetPwdSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{resetPwdSuccess}</span>
        </div>
      )}

      {/* Grid Metrik Utama (4 Kolom di Layar Lebar) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {period === 'today'
                ? 'Pendapatan Hari Ini'
                : period === 'week'
                ? 'Pendapatan Pekan Ini'
                : 'Pendapatan Bulan Ini'}
            </span>
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {period === 'today'
              ? formatRupiah(MOCK_REVENUE_SUMMARY.todayRevenue)
              : period === 'week'
              ? formatRupiah(MOCK_REVENUE_SUMMARY.weeklyRevenue)
              : formatRupiah(MOCK_REVENUE_SUMMARY.monthlyRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-2.5 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span className="font-semibold text-emerald-600">+14.2%</span> vs periode lalu
          </div>
        </Card>

        <Card className="p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Transaksi</span>
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
              <ShoppingCart className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {period === 'today'
              ? `${MOCK_REVENUE_SUMMARY.todayOrders} Pesanan`
              : period === 'week'
              ? `${MOCK_REVENUE_SUMMARY.weeklyOrders} Pesanan`
              : `${MOCK_REVENUE_SUMMARY.monthlyOrders} Pesanan`}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Rata-rata keranjang: <span className="font-semibold text-slate-800">Rp 52.400</span>
          </div>
        </Card>

        <Card className="p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Estimasi Laba Kotor</span>
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {period === 'today'
              ? formatRupiah(MOCK_REVENUE_SUMMARY.todayGrossProfit)
              : period === 'week'
              ? formatRupiah(MOCK_REVENUE_SUMMARY.weeklyGrossProfit)
              : formatRupiah(MOCK_REVENUE_SUMMARY.monthlyGrossProfit)}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Margin keuntungan rata-rata: <span className="font-semibold text-emerald-600">26.3%</span>
          </div>
        </Card>

        <Card className="p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Peringatan Stok</span>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {MOCK_REVENUE_SUMMARY.lowStockCount + MOCK_REVENUE_SUMMARY.outOfStockCount} SKU Kritis
          </div>
          <div className="text-xs text-amber-600 font-semibold mt-2.5">
            {MOCK_REVENUE_SUMMARY.outOfStockCount} habis, {MOCK_REVENUE_SUMMARY.lowStockCount} perlu restok
          </div>
        </Card>
      </div>

      {/* Grafik Batang Penjualan Mingguan & Produk Terlaris */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Kolom Kiri: Tren Penjualan Harian */}
        <div className="md:col-span-7 lg:col-span-7">
          <Card className="p-6 border-slate-200 bg-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-blue-600" />
                  Tren Penjualan 7 Hari Terakhir
                </h3>
                <p className="text-xs text-slate-500">Volume transaksi harian gerai toko di Kapuas Kuala, Kalteng</p>
              </div>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Oktober 2026
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-56 pt-6 flex items-end justify-between gap-3 px-2">
              {weeklyTrends.map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-semibold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatRupiah(bar.amount)}
                  </span>
                  <div
                    className="w-full max-w-10 bg-blue-100 group-hover:bg-blue-600 rounded-t-xl transition-all duration-300 relative"
                    style={{ height: bar.height }}
                  />
                  <span className="text-xs font-semibold text-slate-700">{bar.day}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Produk Terlaris */}
        <div className="md:col-span-5 lg:col-span-5">
          <Card className="p-6 border-slate-200 bg-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Produk Terlaris</h3>
                <p className="text-xs text-slate-500">Berdasarkan frekuensi transaksi</p>
              </div>
              <span className="text-xs text-blue-600 font-semibold flex items-center gap-1">
                Lihat Semua <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {MOCK_PRODUCTS.slice(0, 4).map((product, idx) => (
                <div key={product.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 line-clamp-1">
                        {product.name}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {formatRupiah(product.price)} • {product.unit}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-slate-900">
                      {32 - idx * 6} Terjual
                    </div>
                    <div className="text-[10px] text-emerald-600 font-medium">
                      {formatRupiah(product.price * (32 - idx * 6))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Modal Manajemen Pegawai / Kasir Toko (FR-AUTH-04) */}
      <Modal
        isOpen={isStaffModalOpen}
        onClose={() => setIsStaffModalOpen(false)}
        title="Kelola Akun Pegawai & Kasir Toko"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-900">Daftar Akun Petugas</div>
              <p className="text-[11px] text-slate-500">Owner berhak menambah kasir baru, reset sandi, atau nonaktifkan akses</p>
            </div>
            <Button
              size="sm"
              onClick={() => setIsAddStaffOpen(true)}
              icon={<UserPlus className="w-4 h-4" />}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs"
            >
              Tambah Kasir
            </Button>
          </div>

          {/* Tabel / List Akun Pegawai */}
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {staffList.map((st) => (
              <div
                key={st.id}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shrink-0 ${
                    st.role === 'owner' ? 'bg-blue-600' : 'bg-slate-700'
                  }`}>
                    {st.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{st.name}</span>
                      <Badge variant={st.role === 'owner' ? 'info' : 'secondary'}>
                        {st.badge}
                      </Badge>
                      <Badge variant={st.status === 'ACTIVE' ? 'success' : 'danger'}>
                        {st.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">{st.email}</div>
                  </div>
                </div>

                {st.role !== 'owner' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleResetPassword(st)}
                      icon={<KeyRound className="w-3.5 h-3.5 text-slate-500" />}
                      className="px-2.5 py-1 text-[11px] rounded-lg"
                      title="Reset kata sandi akun kasir ke default"
                    >
                      Reset Sandi
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleToggleStaffStatus(st.id)}
                      className={`px-2.5 py-1 text-[11px] rounded-lg font-semibold ${
                        st.status === 'ACTIVE'
                          ? 'text-rose-600 border-rose-200 hover:bg-rose-50'
                          : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                      }`}
                    >
                      {st.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <Button variant="secondary" onClick={() => setIsStaffModalOpen(false)}>
              Tutup
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal Tambah Kasir Baru */}
      <Modal
        isOpen={isAddStaffOpen}
        onClose={() => setIsAddStaffOpen(false)}
        title="Tambah Akun Kasir Baru"
      >
        <form onSubmit={handleAddStaffSubmit} className="space-y-4">
          <Input
            label="Nama Lengkap Kasir"
            placeholder="Contoh: Siti Fatimah"
            value={newStaffForm.name}
            onChange={(e) => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
            required
          />

          <Input
            label="Email / Username Login"
            type="email"
            placeholder="Contoh: fatimah@frozenazizah.id"
            value={newStaffForm.email}
            onChange={(e) => setNewStaffForm({ ...newStaffForm, email: e.target.value })}
            required
          />

          <Input
            label="Kata Sandi Akun"
            type="password"
            placeholder="Minimal 6 karakter"
            value={newStaffForm.password}
            onChange={(e) => setNewStaffForm({ ...newStaffForm, password: e.target.value })}
            helperText="Kasir akan menggunakan email dan password ini untuk masuk ke modul kasir."
            required
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setIsAddStaffOpen(false)}>
              Batal
            </Button>
            <Button type="submit" icon={<UserCheck className="w-4 h-4" />}>
              Simpan Kasir
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
