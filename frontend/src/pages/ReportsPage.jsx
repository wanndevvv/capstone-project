import React, { useState } from 'react';
import { MOCK_REVENUE_SUMMARY, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { TrendingUp, DollarSign, ShoppingCart, AlertCircle, ArrowUpRight } from 'lucide-react';

/**
 * Halaman Laporan Pendapatan & Ringkasan Penjualan Frozen Food Azizah (Khusus Owner).
 */
export function ReportsPage() {
  const [period, setPeriod] = useState('today');

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Laporan Pendapatan</h1>
            <Badge variant="info">Khusus Owner</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ringkasan omset penjualan, transaksi kasir, dan performa produk
          </p>
        </div>

        {/* Filter Periode */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setPeriod('today')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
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
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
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
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              period === 'month'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bulan Ini
          </button>
        </div>
      </div>

      {/* Kartu Metrik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">
              {period === 'today'
                ? 'Pendapatan Hari Ini'
                : period === 'week'
                ? 'Pendapatan Pekan Ini'
                : 'Pendapatan Bulan Ini'}
            </span>
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
              <DollarSign className="w-4 h-4" />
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
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-medium mt-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Peningkatan +12% dibanding periode lalu</span>
          </div>
        </Card>

        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Transaksi</span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {period === 'today' ? '3' : period === 'week' ? '48' : '194'} Struk
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Rata-rata transaksi: {formatRupiah(89000)}
          </div>
        </Card>

        <Card className="p-4 border-slate-200">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Status Stok Kritis</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {MOCK_REVENUE_SUMMARY.lowStockCount + MOCK_REVENUE_SUMMARY.outOfStockCount} SKU
          </div>
          <div className="text-xs text-amber-600 font-medium mt-2">
            {MOCK_REVENUE_SUMMARY.outOfStockCount} produk habis, {MOCK_REVENUE_SUMMARY.lowStockCount} menipis
          </div>
        </Card>
      </div>

      {/* Produk Terlaris */}
      <Card className="p-5 border-slate-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Produk Paling Banyak Terjual</h3>
            <p className="text-xs text-slate-500">Berdasarkan volume penjualan kasir</p>
          </div>
          <span className="text-xs text-blue-600 font-medium flex items-center gap-1">
            Audit Data <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </div>

        <div className="divide-y divide-slate-100 mt-2">
          {MOCK_PRODUCTS.slice(0, 4).map((product, idx) => (
            <div key={product.id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">{product.name}</h4>
                  <p className="text-[11px] text-slate-500">
                    Harga: {formatRupiah(product.price)} • {product.unit}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-bold text-slate-900">
                  {28 - idx * 5} terjual
                </div>
                <div className="text-[11px] text-slate-500">
                  Total: {formatRupiah(product.price * (28 - idx * 5))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

