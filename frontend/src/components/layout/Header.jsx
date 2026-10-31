import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { STORE_PROFILE } from '../../data/mockData';
import { useAuth } from '../../context/useAuth';
import { Badge } from '../ui/Badge';
import {
  Snowflake,
  ShoppingBag,
  Package,
  History,
  BarChart3,
  Store,
  MessageCircle,
  LogOut,
  User,
} from 'lucide-react';

/**
 * Header navigasi utama Frozen Food Azizah.
 * Memisahkan secara elegan antara pengunjung publik (katalog web F&B)
 * dan staf internal toko (kasir & dashboard manajemen).
 */
export function Header() {
  const { currentRole, activeUser, isAuthenticated, isOwner, logout } = useAuth();
  const location = useLocation();

  // Item navigasi internal khusus pegawai / pemilik yang sudah masuk
  const internalNavItems = [
    { to: '/kasir', label: 'Kasir POS', icon: ShoppingBag, requiresAuth: true },
    { to: '/produk', label: 'Produk & Stok', icon: Package, requiresAuth: true },
    { to: '/riwayat', label: 'Riwayat Transaksi', icon: History, requiresAuth: true },
    { to: '/laporan', label: 'Laporan Omset', icon: BarChart3, requiresOwner: true },
    { to: '/', label: 'Etalase Toko', icon: Store, requiresAuth: false },
  ];

  const visibleInternalItems = internalNavItems.filter((item) => {
    if (item.requiresOwner && !isOwner) return false;
    return true;
  });

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 transition-all shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform duration-200">
            <Snowflake className="w-6 h-6 animate-pulse" />
          </div>
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 text-lg leading-tight tracking-tight">
                {STORE_PROFILE.name}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80">
                Bontang
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium line-clamp-1">
              {STORE_PROFILE.tagline}
            </span>
          </div>
        </Link>

        {/* Navigasi Tengah Desktop */}
        <nav className="hidden md:flex items-center gap-1.5">
          {isAuthenticated ? (
            // Navigasi untuk Staf / Pemilik yang Login
            visibleInternalItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive && location.pathname === item.to
                        ? 'bg-blue-50 text-blue-700 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })
          ) : (
            // Navigasi Publik Bergaya Belfoods
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
              <Link
                to="/"
                className="px-3.5 py-2 rounded-xl hover:text-blue-600 hover:bg-slate-50 transition-colors"
              >
                Beranda
              </Link>
              <a
                href="#katalog"
                className="px-3.5 py-2 rounded-xl hover:text-blue-600 hover:bg-slate-50 transition-colors"
              >
                Katalog Menu
              </a>
              <a
                href="#kategori"
                className="px-3.5 py-2 rounded-xl hover:text-blue-600 hover:bg-slate-50 transition-colors"
              >
                Pilihan Varian
              </a>
              <a
                href="#keunggulan"
                className="px-3.5 py-2 rounded-xl hover:text-blue-600 hover:bg-slate-50 transition-colors"
              >
                Keunggulan
              </a>
            </div>
          )}
        </nav>

        {/* Tombol Aksi Kanan */}
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Tombol WhatsApp Toko (Selalu Tersedia untuk Konsumen) */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-xs active:scale-95"
            title="Hubungi WhatsApp Toko"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Pesan via WA</span>
          </a>

          {/* Status Akun & Tombol Masuk */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Badge
                variant={currentRole === 'owner' ? 'info' : 'warning'}
                showDot
                className="hidden lg:inline-flex"
              >
                {activeUser.name} ({activeUser.badge})
              </Badge>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors"
                title="Keluar dari akun kasir"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <Link
              to="/masuk"
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors border border-slate-200/80"
              title="Khusus Pegawai / Pemilik Toko"
            >
              <User className="w-4 h-4 text-slate-500" />
              <span>Masuk Staf</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
