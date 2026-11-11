import React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { STORE_PROFILE } from '../../data/mockData';
import { ThemeToggle } from '../ui/ThemeToggle';
import {
  ShoppingBag,
  Package,
  History,
  BarChart3,
  Users,
  Store,
  Settings,
  LogOut,
  ShieldCheck,
  User,
  X,
  BookOpen,
} from 'lucide-react';

/**
 * Komponen Sidebar Navigasi Dashboard untuk Kasir dan Owner.
 * Dilengkapi pengatur Tema Gelap/Terang/Sistem di samping kartu profil/keluar,
 * menu navigasi yang bersih tanpa notifikasi badge angka,
 * dan dukungan penuh kontras tinggi pada Mode Gelap (Dark Mode).
 *
 * @param {boolean} isOpen - Status buka/tutup sidebar pada layar mobile.
 * @param {Function} onClose - Callback untuk menutup drawer mobile.
 */
export function Sidebar({ isOpen, onClose }) {
  const {
    activeUser,
    isOwner,
    logout,
    openStaffManagement,
    openSettings,
    openGuide,
  } = useAuth();
  const location = useLocation();

  // Menu navigasi operasional utama
  const operationalNav = [
    { to: '/kasir', label: 'Kasir POS', icon: ShoppingBag, desc: 'Pencatatan kasir & cetak struk' },
    { to: '/produk', label: 'Produk & Stok', icon: Package, desc: 'Katalog, mutasi stok, & kategori' },
    { to: '/riwayat', label: 'Riwayat Transaksi', icon: History, desc: 'Audit penjualan & koreksi data' },
  ];

  // Menu khusus Owner
  const ownerNav = [
    { to: '/laporan', label: 'Laporan Omset', icon: BarChart3, desc: 'Arus kas & tren penjualan' },
  ];

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      {/* Backdrop Gelap untuk Layar Mobile / Tablet saat Drawer Terbuka */}
      {isOpen && (
        <div
          role="presentation"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Kontainer Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 xl:w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800/90 flex flex-col justify-between transition-colors duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          {/* Header Brand Toko Azizah */}
          <div className="p-4 px-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <Link
              to={isOwner ? '/laporan' : '/kasir'}
              onClick={handleNavClick}
              className="flex items-center gap-3 group"
            >
              <img
                src="/logo-azizah.png"
                alt="Logo Toko Azizah"
                className="h-9 w-auto object-contain group-hover:scale-105 transition-transform"
                loading="lazy"
                decoding="async"
              />
              <div className="min-w-0">
                <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight block truncate">
                  {STORE_PROFILE.name}
                </span>
                <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold block uppercase tracking-wider">
                  Sistem Kasir & Operasional
                </span>
              </div>
            </Link>

            {/* Tombol Tutup Khusus Layar Mobile */}
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Tutup navigasi"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigasi Menu Berdasarkan Peran */}
          <div className="px-3 py-3 space-y-4 text-left">
            {/* Grup 1: Menu Operasional */}
            <div className="space-y-1">
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                Operasional Harian
              </span>
              {operationalNav.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={handleNavClick}
                    className={`flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold transition-all group ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm font-bold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                      }`}
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <div className="leading-snug">{item.label}</div>
                      <div
                        className={`text-[10px] font-normal truncate ${
                          isActive ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </NavLink>
                );
              })}
            </div>

            {/* Grup 2: Manajemen Bisnis (Khusus Owner) */}
            {isOwner && (
              <div className="space-y-1">
                <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Manajemen Toko (Owner)
                </span>
                {ownerNav.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.to;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={handleNavClick}
                      className={`flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold transition-all group ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                        }`}
                        strokeWidth={1.75}
                      />
                      <div className="min-w-0">
                        <div className="leading-snug">{item.label}</div>
                        <div
                          className={`text-[10px] font-normal truncate ${
                            isActive ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {item.desc}
                        </div>
                      </div>
                    </NavLink>
                  );
                })}

                {/* Tombol Kelola Kasir (Khusus Staf Kasir Lain oleh Owner) */}
                <button
                  type="button"
                  onClick={() => {
                    handleNavClick();
                    openStaffManagement();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-all text-left group"
                >
                  <Users className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <div className="leading-snug">Kelola Kasir</div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                      Tambah, edit & nonaktifkan kasir
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* Grup 3: Publik (Lihat Etalase Toko) */}
            <div className="space-y-1">
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                Etalase
              </span>
              <Link
                to="/katalog"
                onClick={handleNavClick}
                className="flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors group"
              >
                <Store className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" strokeWidth={1.75} />
                <div className="min-w-0">
                  <div className="leading-snug">Lihat Etalase Toko</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                    Pratinjau belanja konsumen
                  </div>
                </div>
              </Link>
            </div>

            {/* Grup 4: ACCOUNT (Hanya Settings Saja) */}
            <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                Account
              </span>

              {/* Panduan Pengguna Toko (Bisa Dibuka Kapan Saja) */}
              <button
                type="button"
                onClick={() => {
                  handleNavClick();
                  openGuide();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors text-left group"
              >
                <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" strokeWidth={1.75} />
                <div className="min-w-0">
                  <div className="leading-snug">Panduan Toko</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal truncate">
                    Petunjuk langkah operasional
                  </div>
                </div>
              </button>

              {/* Pengaturan Akun Pribadi (Owner atau Kasir Sendiri) */}
              <button
                type="button"
                onClick={() => {
                  handleNavClick();
                  openSettings();
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white transition-colors text-left group"
              >
                <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" strokeWidth={1.75} />
                <div className="min-w-0">
                  <div className="leading-snug">Settings</div>
                  <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal truncate">
                    {isOwner ? 'Profil toko & kata sandi owner' : 'Profil kasir & printer struk'}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Sidebar: Pengatur Tema & Kartu Profil Pengguna */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 space-y-2.5">
          {/* Baris Pilihan Tema: Label "Tema" dan Switcher 3 Tombol Sesuai Acuan Pengguna */}
          <div className="px-1 py-0.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 select-none">
              Tema
            </span>
            <ThemeToggle showLabel={false} />
          </div>

          {/* Kartu Profil Pengguna & Tombol Keluar (Logout) */}
          <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700/80 flex items-center justify-between gap-2 shadow-2xs">
            {/* Bagian Kiri: Avatar Shield / User + Nama + Status Dot */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white shrink-0 ${
                  isOwner ? 'bg-blue-600 shadow-xs' : 'bg-emerald-600 shadow-xs'
                }`}
              >
                {isOwner ? (
                  <ShieldCheck className="w-5 h-5 text-white" strokeWidth={2} />
                ) : (
                  <User className="w-5 h-5 text-white" strokeWidth={2} />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {activeUser?.name || (isOwner ? 'Ibu Ratna Wati' : 'Ahmad Hidayat')}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium capitalize">
                    {activeUser?.badge || (isOwner ? 'Owner' : 'Kasir')}
                  </span>
                </div>
              </div>
            </div>

            {/* Bagian Kanan: Tombol Logout */}
            <button
              type="button"
              onClick={logout}
              className="p-1.5 rounded-xl text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
              title="Keluar dari sesi"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
