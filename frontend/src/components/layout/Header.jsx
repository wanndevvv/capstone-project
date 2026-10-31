import React from 'react';
import { Link, NavLink } from 'react-router-dom';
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
  BookOpen,
  MessageCircle,
  LogIn,
  LogOut,
} from 'lucide-react';

/**
 * Header navigasi utama Frozen Food Azizah dengan dukungan navigasi desktop penuh
 * dan tata letak responsif seukuran web profesional (UI/UX Pro Max).
 */
export function Header() {
  const { currentRole, activeUser, isAuthenticated, isOwner, isPublic, logout } =
    useAuth();

  // Menu navigasi untuk layar desktop / tablet lebar
  const desktopNavItems = [
    { to: '/kasir', label: 'Kasir POS', icon: ShoppingBag, requiresAuth: true },
    { to: '/produk', label: 'Produk & Stok', icon: Package, requiresAuth: true },
    { to: '/riwayat', label: 'Riwayat', icon: History, requiresAuth: true },
    { to: '/laporan', label: 'Laporan', icon: BarChart3, requiresOwner: true },
    { to: '/katalog', label: 'Katalog Publik', icon: Store, requiresAuth: false },
    { to: '/panduan', label: 'Panduan PWA', icon: BookOpen, requiresAuth: false },
  ];

  const visibleDesktopItems = desktopNavItems.filter((item) => {
    if (isPublic && item.requiresAuth) return false;
    if (item.requiresOwner && !isOwner) return false;
    return true;
  });

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 transition-all shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm group-hover:bg-blue-700 transition-colors">
            <Snowflake className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-base leading-tight tracking-tight">
                {STORE_PROFILE.name}
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                PWA Web
              </span>
            </div>
            <span className="text-[11px] text-slate-500 line-clamp-1">
              Bontang, Kalimantan Timur
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links (Tampil di md ke atas) */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto">
          {visibleDesktopItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Right Actions & Auth */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Badge Role Aktif */}
          <div className="hidden lg:flex items-center">
            <Badge
              variant={
                currentRole === 'owner'
                  ? 'info'
                  : currentRole === 'staff'
                  ? 'warning'
                  : 'neutral'
              }
              showDot
            >
              {activeUser.name} ({activeUser.badge})
            </Badge>
          </div>

          {/* Tombol WhatsApp Toko */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 hover:bg-emerald-100 transition-colors"
            title="Hubungi WhatsApp Toko"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>WA Toko</span>
          </a>

          {/* Tombol Masuk / Keluar */}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 transition-colors"
              title="Keluar ke mode publik"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          ) : (
            <Link
              to="/masuk"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-2xs"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
