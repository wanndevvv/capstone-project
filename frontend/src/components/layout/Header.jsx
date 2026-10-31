import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { STORE_PROFILE } from '../../data/mockData';
import { useAuth } from '../../context/useAuth';
import {
  Home,
  ShoppingBag,
  Package,
  History,
  BarChart3,
  Store,
  MessageCircle,
  LogOut,
  User,
  Sparkles,
  ShieldCheck,
  MapPin,
} from 'lucide-react';

/**
 * Header Navigasi Mengambang (Floating Pill Navbar) sesuai referensi desain pengguna.
 * Menampilkan logo resmi Toko Azizah Frozen Food, tombol navigasi berbentuk kapsul,
 * dan tombol aksi cepat pemesanan serta login staf.
 */
export function Header() {
  const { activeUser, isAuthenticated, isOwner, logout } = useAuth();
  const location = useLocation();

  // Menu untuk staf / pemilik yang sudah masuk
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
    <div className="sticky top-3 sm:top-5 z-50 w-full px-3 sm:px-6 max-w-[1440px] 2xl:max-w-[1580px] mx-auto transition-all">
      <header className="rounded-full bg-slate-900/95 backdrop-blur-md border border-slate-800 shadow-2xl px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-white">
        {/* Sisi Kiri: Logo Resmi Toko Azizah */}
        <Link
          to="/"
          className="flex items-center gap-2 shrink-0 bg-white rounded-full px-2.5 py-1 shadow-xs hover:scale-105 transition-transform"
          title="Toko Azizah Frozen Food"
        >
          <img
            src="/logo-azizah.png"
            alt="Toko Azizah Frozen Food"
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </Link>

        {/* Sisi Tengah: Menu Navigasi Berbentuk Kapsul */}
        <nav className="hidden md:flex items-center gap-1 text-xs">
          {isAuthenticated ? (
            // Navigasi Khusus Staf / Owner yang Login
            visibleInternalItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.to;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })
          ) : (
            // Navigasi Publik Beranda & Katalog
            <div className="flex items-center gap-1">
              <Link
                to="/"
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-bold transition-all ${
                  location.pathname === '/'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>
              <a
                href="#katalog"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Katalog</span>
              </a>
              <a
                href="#kategori"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Varian</span>
              </a>
              <a
                href="#keunggulan"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Keunggulan</span>
              </a>
              <a
                href="#kontak"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Lokasi</span>
              </a>
            </div>
          )}
        </nav>

        {/* Sisi Kanan: Tombol Aksi Kapsul & Login */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Tombol Pesan WhatsApp (Kapsul Hijau Menonjol) */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all shadow-sm active:scale-95"
            title="Pesan via WhatsApp Toko"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pesan WA</span>
          </a>

          {/* Tombol Masuk / Keluar */}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-300 hover:text-rose-200 bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/80 transition-colors"
              title="Keluar dari akun kasir"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar ({activeUser.badge})</span>
            </button>
          ) : (
            <Link
              to="/masuk"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors border border-slate-700"
              title="Khusus Pegawai / Pemilik Toko"
            >
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Masuk Staf</span>
            </Link>
          )}
        </div>
      </header>
    </div>
  );
}
