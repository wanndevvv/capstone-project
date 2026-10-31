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
  Info,
  ShieldCheck,
  MapPin,
  Menu,
  X,
} from 'lucide-react';

/**
 * Header Navigasi Mengambang (Floating Pill Navbar) Terinspirasi SAFEGRID.
 * - Bergaya frosted glass transparan (bg-white/25 backdrop-blur-xl border border-white/50).
 * - Tautan Varian diganti menjadi 'Tentang Kami' yang lebih alami & informatif.
 * - Navigasi tetap terlihat jelas & kontras baik di atas video maupun konten putih.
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
      <header className="flex items-center justify-between gap-2 text-slate-800 transition-all">
        {/* Sisi Kiri: Logo Resmi Toko Azizah dalam Kapsul Bersih */}
        <Link
          to="/"
          onClick={closeMobileMenu}
          className="flex items-center gap-2 shrink-0 bg-white/85 hover:bg-white backdrop-blur-xl rounded-full px-3 sm:px-3.5 py-1.5 shadow-[0_4px_20px_rgba(0,0,0,0.06)] hover:scale-105 transition-all border border-white/70"
          title="Toko Azizah Frozen Food"
        >
          <img
            src="/logo-azizah.png"
            alt="Toko Azizah Frozen Food"
            className="h-7 sm:h-8 w-auto object-contain"
          />
        </Link>

        {/* Sisi Tengah: Menu Navigasi Desktop Kapsul Frosted Glass (Persis Referensi SAFEGRID) */}
        <nav className="hidden md:flex items-center gap-1 text-xs sm:text-sm bg-white/45 hover:bg-white/55 backdrop-blur-2xl border border-white/70 px-3 py-1.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] text-slate-800 font-semibold transition-all">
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
                      ? 'bg-blue-600 text-white shadow-xs font-bold'
                      : 'text-slate-800 hover:text-blue-600 hover:bg-white/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })
          ) : (
            // Navigasi Publik Beranda & Katalog (Menu Varian diganti Tentang Kami)
            <div className="flex items-center gap-1">
              <Link
                to="/"
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full font-bold transition-all ${
                  location.pathname === '/'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-800 hover:text-blue-600 hover:bg-white/50'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                <span>Home</span>
              </Link>
              <a
                href="#katalog"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-800 hover:text-blue-600 hover:bg-white/50 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Katalog</span>
              </a>
              <a
                href="#tentang"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-800 hover:text-blue-600 hover:bg-white/50 transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Tentang Kami</span>
              </a>
              <a
                href="#keunggulan"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-800 hover:text-blue-600 hover:bg-white/50 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Keunggulan</span>
              </a>
              <a
                href="#kontak"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-semibold text-slate-800 hover:text-blue-600 hover:bg-white/50 transition-colors"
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
            className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 transition-all shadow-[0_4px_16px_rgba(16,185,129,0.3)] active:scale-95 border border-emerald-500"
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
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-rose-700 hover:text-rose-800 bg-rose-50/90 hover:bg-rose-100/90 backdrop-blur-md border border-rose-200 transition-colors shadow-xs"
                title="Keluar dari akun kasir"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar ({activeUser.badge})</span>
              </button>
            ) : (
              <Link
                to="/masuk"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 hover:text-slate-900 bg-white/80 hover:bg-white backdrop-blur-md transition-all border border-white/70 shadow-[0_4px_16px_rgba(0,0,0,0.06)]"
                title="Khusus Pegawai / Pemilik Toko"
              >
                <User className="w-3.5 h-3.5 text-slate-600" />
                <span>Masuk Staf</span>
              </Link>
            )}
          </div>

          {/* Tombol Hamburger Mobile Menu Toggle (Tampil di Layar Kecil) */}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/80 hover:bg-white backdrop-blur-md text-slate-800 transition-all border border-white/70 shadow-xs active:scale-95"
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

      {/* Dropdown Menu Mengambang untuk Mobile (Frosted Glass Cerah) */}
      {isMobileMenuOpen && (
        <div className="md:hidden mt-2 rounded-3xl bg-white/95 backdrop-blur-2xl border border-white/80 shadow-2xl p-4 text-slate-800 animate-in fade-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col gap-1 text-sm">
            {isAuthenticated ? (
              <>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 mb-1">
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
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100'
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
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200 mb-1">
                  Navigasi Etalase
                </div>
                <Link
                  to="/"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  <Home className="w-4 h-4 text-blue-600" />
                  <span>Home</span>
                </Link>
                <a
                  href="#katalog"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  <Store className="w-4 h-4 text-blue-600" />
                  <span>Katalog Produk</span>
                </a>
                <a
                  href="#tentang"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  <Info className="w-4 h-4 text-blue-600" />
                  <span>Tentang Kami</span>
                </a>
                <a
                  href="#keunggulan"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Keunggulan Mutu</span>
                </a>
                <a
                  href="#kontak"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-slate-700 hover:bg-slate-100 font-semibold"
                >
                  <MapPin className="w-4 h-4 text-rose-600" />
                  <span>Kontak & Lokasi Toko</span>
                </a>
              </>
            )}

            {/* Aksi Bawah Mobile */}
            <div className="pt-3 mt-2 border-t border-slate-200 flex flex-col gap-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs"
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
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun Kasir</span>
                </button>
              ) : (
                <Link
                  to="/masuk"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200"
                >
                  <User className="w-4 h-4 text-slate-600" />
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
