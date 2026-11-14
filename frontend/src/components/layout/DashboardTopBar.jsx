import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import {
  Menu,
  ShoppingBag,
  Package,
  History,
  BarChart3,
} from 'lucide-react';

/**
 * TopBar antarmuka Dashboard Kasir & Owner.
 * Menampilkan modul aktif, tombol hamburger mobile untuk membuka Sidebar,
 * dan status kasir online.
 *
 * @param {Function} onOpenSidebar - Callback untuk membuka sidebar pada layar mobile/tablet.
 */
export function DashboardTopBar({ onOpenSidebar }) {
  const { activeUser } = useAuth();
  const location = useLocation();

  // Mapping judul modul berdasarkan rute saat ini
  const pageMeta = {
    '/kasir': {
      title: 'Sistem Kasir Digital (POS)',
      desc: 'Pencatatan transaksi kasir, kalkulasi otomatis, dan cetak struk',
      icon: ShoppingBag,
    },
    '/produk': {
      title: 'Manajemen Produk & Stok',
      desc: 'Katalog barang, mutasi stok masuk/keluar, dan kategori',
      icon: Package,
    },
    '/riwayat': {
      title: 'Riwayat Transaksi Penjualan',
      desc: 'Audit transaksi kasir, edit koreksi salah ketik, dan ekspor CSV',
      icon: History,
    },
    '/laporan': {
      title: 'Laporan Pendapatan & Omset',
      desc: 'Analisis laba kotor, tren penjualan mingguan, dan produk terlaris',
      icon: BarChart3,
    },
  }[location.pathname] || {
    title: 'Dashboard Operasional',
    desc: 'Panel kontrol gerai Toko Frozen Food Azizah',
    icon: ShoppingBag,
  };

  const Icon = pageMeta.icon;

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/90 dark:border-slate-700 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4 transition-colors">
      {/* Sisi Kiri: Hamburger Mobile & Judul Modul */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
          aria-label="Buka menu navigasi sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <div className="hidden sm:flex w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              {pageMeta.title}
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:block truncate">
              {pageMeta.desc}
            </p>
          </div>
        </div>
      </div>

      {/* Sisi Kanan: Status Petugas Online (Kelola Kasir, WA Toko, Tema, dan Logout dipusatkan di Sidebar) */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div className="hidden sm:block text-right">
          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium block">
            Petugas Aktif
          </span>
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[140px]">
            {activeUser?.name}
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="hidden sm:inline">Online</span>
        </div>
      </div>
    </header>
  );
}
