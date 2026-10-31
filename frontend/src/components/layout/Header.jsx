import React, { useState } from 'react';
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
  Menu,
  X,
} from 'lucide-react';

/**
 * Header Navigasi Mengambang (Floating Pill Navbar) dengan Hamburger Menu responsif.
 * - Tetap sticky di bagian atas saat halaman di-scroll.
 * - Menampilkan logo resmi Toko Azizah Frozen Food.
 * - Mode desktop: deretan tombol kapsul interaktif.
 * - Mode mobile: tombol hamburger dengan drawer dropdown mengambang modern.
 */
export function Header() {
  const { activeUser, isAuthenticated, isOwner, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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

  const toggleMobileMenu = () => setIsMobileMenuOpen((prev) => !prev);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <div className="sticky top-3 sm:top-5 z-50 w-full px-3 sm:px-6 max-w-[1440px] 2xl:max-w-[1580px] mx-auto transition-all">
      <header className="rounded-full bg-slate-900/95 backdrop-blur-md border border-slate-800 shadow-2xl px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-white">
        {/* Sisi Kiri: Logo Resmi Toko Azizah */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="flex items-center gap-2 shrink-0 bg-white rounded-full px-2.5 py-1 shadow-xs hover:scale-105 transition-transform"
          title="Toko Azizah Frozen Food"
        >
          <img
            src="/logo-azizah.png"
            alt="Toko Azizah Frozen Food"
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </Link>

        {/* Sisi Tengah: Menu Navigasi Desktop Berbentuk Kapsul */}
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
                <span>Kontak & Lokasi</span>
              </a>
            </div>
          )}
        </nav>

        {/* Sisi Kanan: Tombol Aksi Kapsul & Hamburger Mobile */}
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

          {/* Tombol Masuk / Keluar (Desktop) */}
          <div className="hidden sm:flex items-center">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-rose-300 hover:text-rose-200 bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/80 transition-colors"
                title="Keluar dari akun kasir"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar ({activeUser.badge})</span>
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

          {/* Tombol Hamburger Mobile Menu Toggle (Tampil di Layar Kecil) */}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="md:hidden flex items-center justify-center w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition-colors border border-slate-700/80 active:scale-95"
            aria-label={isMobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
          >
            {isMobileMenuOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* Dropdown Menu Mengambang untuk Mobile */}
      {isMobileMenuOpen && (
        <div className="md:hidden mt-2 rounded-3xl bg-slate-900/95 backdrop-blur-xl border border-slate-800 shadow-2xl p-4 text-white animate-in fade-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col gap-1 text-sm">
            {isAuthenticated ? (
              <>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                  Menu Staf ({activeUser?.role})
                </div>
                {visibleInternalItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.to;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={closeMobileMenu}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl font-semibold transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white font-bold'
                          : 'text-slate-300 hover:bg-slate-800/80'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </>
            ) : (
              <>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 mb-1">
                  Navigasi Etalase
                </div>
                <Link
                  to="/"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-200 hover:bg-slate-800 font-semibold"
                >
                  <Home className="w-4 h-4 text-blue-400" />
                  <span>Home</span>
                </Link>
                <a
                  href="#katalog"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-200 hover:bg-slate-800 font-semibold"
                >
                  <Store className="w-4 h-4 text-blue-400" />
                  <span>Katalog Produk</span>
                </a>
                <a
                  href="#kategori"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-200 hover:bg-slate-800 font-semibold"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Varian Olahan</span>
                </a>
                <a
                  href="#keunggulan"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-200 hover:bg-slate-800 font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Keunggulan Mutu</span>
                </a>
                <a
                  href="#kontak"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-200 hover:bg-slate-800 font-semibold"
                >
                  <MapPin className="w-4 h-4 text-rose-400" />
                  <span>Kontak & Lokasi Toko</span>
                </a>
              </>
            )}

            {/* Aksi Bawah Mobile */}
            <div className="pt-3 mt-2 border-t border-slate-800/80 flex flex-col gap-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Pesan Cepat via WhatsApp</span>
              </a>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    logout();
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/80"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun Kasir</span>
                </button>
              ) : (
                <Link
                  to="/masuk"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Masuk Staf Toko</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
