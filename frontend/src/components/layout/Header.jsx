import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { STORE_PROFILE } from '../../data/mockData';
import { useAuth } from '../../context/useAuth';
import { Badge } from '../ui/Badge';
import { Snowflake, BookOpen, MessageCircle, LogIn, LogOut } from 'lucide-react';

/**
 * Header navigasi atas aplikasi Frozen Food Azizah dengan nuansa putih bersih dan profesional.
 */
export function Header() {
  const { currentRole, activeUser, isAuthenticated, logout } = useAuth();
  const location = useLocation();

  const isGuidePage = location.pathname === '/panduan';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 transition-all">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm group-hover:bg-blue-700 transition-colors shrink-0">
            <Snowflake className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-base leading-tight tracking-tight">
                {STORE_PROFILE.name}
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                PWA
              </span>
            </div>
            <span className="text-[11px] text-slate-500 line-clamp-1">
              Bontang, Kalimantan Timur
            </span>
          </div>
        </Link>

        {/* Action Buttons & Status */}
        <div className="flex items-center gap-2">
          {/* Badge Role Aktif */}
          <div className="hidden md:flex items-center">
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

          {/* Tombol Panduan PWA */}
          <Link
            to="/panduan"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
              isGuidePage
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-50'
            }`}
            title="Panduan buka dan instal aplikasi"
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span className="hidden sm:inline">Panduan</span>
          </Link>

          {/* Tombol WhatsApp Toko */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 hover:bg-emerald-100 transition-colors"
            title="Hubungi WhatsApp Toko"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span className="hidden sm:inline">WA Toko</span>
          </a>

          {/* Tombol Masuk / Keluar */}
          {isAuthenticated ? (
            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-100 transition-colors"
              title="Keluar ke mode publik"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <Link
              to="/masuk"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-2xs"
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
