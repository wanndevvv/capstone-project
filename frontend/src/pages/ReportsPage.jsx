import React, { useState } from 'react';
import { MOCK_REVENUE_SUMMARY, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import {
  TrendingUp,
  DollarSign,
  ShoppingCart,
  AlertCircle,
  ArrowUpRight,
  BarChart2,
  Calendar,
} from 'lucide-react';

/**
 * Halaman Laporan Pendapatan & Ringkasan Penjualan Frozen Food Azizah (Khusus Owner).
 * Dilengkapi visualisasi tren penjualan harian dan rincian produk terlaris.
 */
export function ReportsPage() {
  const [period, setPeriod] = useState('today');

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

        {/* Filter Periode */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200/80">
          <button
            type="button"
            onClick={() => setPeriod('today')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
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
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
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
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              period === 'month'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bulan Ini
          </button>
        </div>
      </div>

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
            {formatRupiah(
              period === 'today'
                ? MOCK_REVENUE_SUMMARY.todayRevenue
                : period === 'week'
                ? MOCK_REVENUE_SUMMARY.weeklyRevenue
                : MOCK_REVENUE_SUMMARY.monthlyRevenue
            )}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-semibold mt-2.5">
            <TrendingUp className="w-4 h-4" />
            <span>+14.8% dibanding pekan lalu</span>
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
            {period === 'today' ? '3 Struk' : period === 'week' ? '54 Struk' : '210 Struk'}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Rata-rata belanja: <span className="font-semibold text-slate-700">{formatRupiah(89000)}</span>
          </div>
        </Card>

        <Card className="p-5 border-slate-200 bg-white">
          <div className="flex items-center justify-between text-slate-500 mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider">Estimasi Laba Kotor</span>
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {formatRupiah(
              period === 'today'
                ? 68000
                : period === 'week'
                ? 1120000
                : 4850000
            )}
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kolom Kiri: Tren Penjualan Harian */}
        <div className="lg:col-span-7">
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
        <div className="lg:col-span-5">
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
    </div>
  );
}
