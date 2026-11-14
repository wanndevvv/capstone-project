import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { STORE_PROFILE } from '../../data/mockData';
import { useAuth } from '../../context/useAuth';
import { ThemeToggle } from '../ui/theme-toggle';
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
 * Header Navigasi Mengambang (Floating Pill Navbar).
 * - Desain Frosted Glass Transparan Seragam untuk Publik, Kasir, dan Owner.
 * - Desain navbar kasir & owner dibuat sama persis (Kasir POS, Produk & Stok, Riwayat Transaksi, Laporan Omset, Etalase Toko).
 * - Teks single-line dengan whitespace-nowrap agar rapi tanpa patah baris.
 * - Posisi Sticky terpusat (Dead-Center) seimbang secara visual di tengah layar tanpa tertarik ke kiri/kanan.
 * - Mendukung Mode Gelap (Dark Mode) dan pengatur tema.
 */
export function Header() {
  const { activeUser, isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('beranda');
  const location = useLocation();

  const isPublicPage = location.pathname === '/' || location.pathname === '/katalog';

  // Menu navigasi publik
  const publicNavItems = [
    { id: 'beranda', label: 'Beranda', icon: Home, href: '#beranda' },
    { id: 'katalog', label: 'Katalog', icon: Store, href: '#katalog' },
    { id: 'keunggulan', label: 'Keunggulan', icon: ShieldCheck, href: '#keunggulan' },
    { id: 'tentang', label: 'Tentang Kami', icon: Info, href: '#tentang' },
    { id: 'kontak', label: 'Kontak & Lokasi', icon: MapPin, href: '#kontak' },
  ];

  const isOwner = activeUser?.role === 'owner';

  // Menu operasional internal (Kasir 4 modul operasional, Owner 5 modul termasuk Laporan Omset)
  const internalNavItems = [
    { to: '/kasir', label: 'Kasir POS', icon: ShoppingBag },
    { to: '/produk', label: 'Produk & Stok', icon: Package },
    { to: '/riwayat', label: 'Riwayat Transaksi', icon: History },
    ...(isOwner ? [{ to: '/laporan', label: 'Laporan Omset', icon: BarChart3 }] : []),
    { to: '/katalog', label: 'Etalase Toko', icon: Store },
  ];

  const toggleMobileMenu = () => setIsMobileMenuOpen((prev) => !prev);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  // Deteksi section yang sedang aktif di viewport saat scroll
  useEffect(() => {
    if (!isPublicPage) return;

    const sectionIds = ['beranda', 'katalog', 'keunggulan', 'tentang', 'kontak'];
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;
      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el) {
          const top = el.offsetTop;
          if (scrollPosition >= top) {
            setActiveSection(sectionIds[i]);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isPublicPage]);

  // Handler klik menu dengan smooth scrolling presisi dan dukungan lintas-rute
  const handleMenuClick = (e, targetId) => {
    closeMobileMenu();
    if (isPublicPage) {
      e.preventDefault();
      if (targetId === 'beranda') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveSection('beranda');
        window.history.pushState(null, '', '/');
      } else {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActiveSection(targetId);
          window.history.pushState(null, '', `#${targetId}`);
        }
      }
    }
  };

  return (
    <div className="sticky top-3 sm:top-5 z-50 w-full max-w-[1536px] 2xl:max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 transition-all">
      {/* Kontainer Grid 3 Kolom: Logo (Kiri), Menu (Tengah Geometris), Aksi (Kanan) */}
      <header className="grid grid-cols-[auto_1fr] lg:grid-cols-[1fr_auto_1fr] items-center w-full">
        {/* Sisi Kiri (Col 1 di Desktop: 1fr): Logo Brand Rata Kiri */}
        <div className="flex items-center justify-start shrink-0">
          <Link
            to="/"
            onClick={(e) => handleMenuClick(e, 'beranda')}
            className="flex items-center gap-2 p-1.5 rounded-full bg-white/50 dark:bg-slate-900/70 hover:bg-white/70 dark:hover:bg-slate-900/90 backdrop-blur-2xl border border-white/70 dark:border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-all active:scale-95 group"
            title="Beranda Toko Frozen Food Azizah"
          >
            <img
              src="/logo-azizah.png"
              alt="Toko Azizah Frozen Food"
              className="h-7 sm:h-8 w-auto object-contain"
              loading="lazy"
              decoding="async"
            />
          </Link>
        </div>

        {/* Sisi Tengah (Col 2 di Desktop: auto): Menu Navigasi Presisi di Tengah Layar (Dead-Center) */}
        <div className="hidden lg:flex items-center justify-center">
          <nav className="flex items-center justify-center shrink-0 text-xs xl:text-sm bg-white/50 dark:bg-slate-900/70 hover:bg-white/60 dark:hover:bg-slate-900/90 backdrop-blur-2xl border border-white/70 dark:border-slate-700/60 px-2.5 xl:px-3.5 py-1.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] text-slate-800 dark:text-slate-200 font-semibold transition-all">
            {isAuthenticated ? (
              // Navigasi Khusus Staf & Owner
              <div className="flex items-center gap-1 whitespace-nowrap">
                {internalNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.to;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={`flex items-center gap-1.5 px-2.5 xl:px-3.5 py-1.5 rounded-full font-semibold transition-all whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs font-bold'
                          : 'text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white/50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            ) : (
              // Navigasi Publik: 1. Beranda, 2. Katalog, 3. Keunggulan, 4. Tentang Kami, 5. Kontak & Lokasi
              <div className="flex items-center gap-1 whitespace-nowrap">
                {publicNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handleMenuClick(e, item.id)}
                      className={`flex items-center gap-1.5 px-2.5 xl:px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs font-bold'
                          : 'text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-white/50 dark:hover:bg-slate-800/60 font-semibold'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </nav>
        </div>

        {/* Sisi Kanan (Col 3 di Desktop: 1fr): Tombol Aksi Rata Kanan */}
        <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
          {/* Pengatur Tema Gelap/Terang: Tampil di Layar Desktop (hidden lg:flex), di Tablet & HP cukup di dalam dropdown hamburger */}
          <div className="hidden lg:flex items-center">
            <ThemeToggle />
          </div>

          {/* Tombol Pesan WhatsApp */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 bg-white/50 dark:bg-slate-900/70 hover:bg-white/70 dark:hover:bg-slate-900/90 backdrop-blur-2xl border border-white/70 dark:border-slate-700/60 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] active:scale-95 whitespace-nowrap shrink-0"
            title="Pesan via WhatsApp Toko"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">Pesan WA</span>
          </a>

          {/* Tombol Masuk Staf / Keluar (Tampil di Layar Tablet & Desktop) */}
          <div className="hidden sm:flex items-center shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 hover:text-rose-800 bg-white/50 dark:bg-slate-900/70 hover:bg-rose-50/90 dark:hover:bg-rose-950/60 backdrop-blur-2xl border border-white/70 dark:border-slate-700/60 transition-colors shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] active:scale-95 whitespace-nowrap shrink-0"
                title="Keluar dari akun kasir/owner"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Keluar ({activeUser.badge})</span>
              </button>
            ) : (
              <Link
                to="/masuk"
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 bg-white/50 dark:bg-slate-900/70 hover:bg-white/70 dark:hover:bg-slate-900/90 backdrop-blur-2xl border border-white/70 dark:border-slate-700/60 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] active:scale-95 whitespace-nowrap shrink-0"
                title="Khusus Pegawai / Pemilik Toko"
              >
                <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Masuk Staf</span>
              </Link>
            )}
          </div>

          {/* Tombol Hamburger Menu (Aktif di Layar < 1024px: Tablet & HP) */}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/50 dark:bg-slate-900/70 hover:bg-white/70 dark:hover:bg-slate-900/90 backdrop-blur-2xl text-slate-800 dark:text-slate-200 transition-all border border-white/70 dark:border-slate-700/60 shadow-[0_8px_32px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.4)] active:scale-95 shrink-0"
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

      {/* Dropdown Menu Mengambang (Khusus Tablet & HP < 1024px) */}
      {isMobileMenuOpen && (
        <div className="lg:hidden mt-2 rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-white/80 dark:border-slate-700 shadow-2xl p-4 text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
          <nav className="flex flex-col gap-1 text-sm">
            {/* Switcher Tema di Menu Mobile (Sliding Pill) */}
            <div className="p-2.5 mb-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Tema Tampilan</span>
              <ThemeToggle />
            </div>

            {isAuthenticated ? (
              <>
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-200 dark:border-slate-700 mb-1">
                  Menu Operasional ({activeUser?.role})
                </div>
                {internalNavItems.map((item) => {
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
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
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
                <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 border-b border-slate-200 dark:border-slate-700 mb-1">
                  Navigasi Halaman
                </div>
                {publicNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      onClick={(e) => handleMenuClick(e, item.id)}
                      className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl font-semibold transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </>
            )}

            {/* Aksi Bawah Mobile & Tablet */}
            <div className="pt-3 mt-2 border-t border-slate-200 dark:border-slate-700 flex flex-col gap-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-bold bg-white/70 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 shadow-xs"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Pesan Cepat via WhatsApp</span>
              </a>

              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    closeMobileMenu();
                    logout();
                  }}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-100 dark:hover:bg-rose-900/60"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Keluar dari Akun ({activeUser.badge})</span>
                </button>
              ) : (
                <Link
                  to="/masuk"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white/70 dark:bg-slate-800/80 hover:bg-white dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700"
                >
                  <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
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
