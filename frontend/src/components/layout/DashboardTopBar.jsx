import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  Menu,
  ShoppingBag,
  Package,
  History,
  BarChart3,
} from 'lucide-react';

/**
 * TopBar antarmuka Dashboard Kasir & Owner khusus layar mobile/tablet.
 * Pada layar desktop (lg ke atas), TopBar ini disembunyikan (lg:hidden)
 * karena sidebar navigasi sudah terbuka permanen dan setiap halaman
 * sudah memiliki header utama tersendiri sehingga tidak terjadi header dobel.
 *
 * @param {Function} onOpenSidebar - Callback untuk membuka sidebar pada layar mobile/tablet.
 */
export function DashboardTopBar({ onOpenSidebar }) {
  const location = useLocation();

  // Mapping info modul ringkas berdasarkan rute saat ini
  const pageMeta = {
    '/kasir': {
      title: 'Kasir POS',
      icon: ShoppingBag,
    },
    '/produk': {
      title: 'Produk & Stok',
      icon: Package,
    },
    '/riwayat': {
      title: 'Riwayat Transaksi',
      icon: History,
    },
    '/laporan': {
      title: 'Laporan Bisnis',
      icon: BarChart3,
    },
  }[location.pathname] || {
    title: 'Dashboard Gerai',
    icon: ShoppingBag,
  };

  const Icon = pageMeta.icon;

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-b border-slate-200/90 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 transition-colors">
      {/* Sisi Kiri: Tombol Hamburger Mobile & Judul Modul Singkat */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
          aria-label="Buka menu navigasi sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" />
          </div>
          <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
            {pageMeta.title}
          </span>
        </div>
      </div>

      {/* Sisi Kanan: Status Petugas Online Sederhana */}
      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold shrink-0">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>Online</span>
      </div>
    </header>
  );
}
