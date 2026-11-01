import React, { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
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
 * Header Navigasi Mengambang (Floating Pill Navbar).
 * - Desain Frosted Glass Transparan Seragam untuk Publik, Kasir, dan Owner.
 * - Desain navbar kasir & owner dibuat sama persis (Kasir POS, Produk & Stok, Riwayat Transaksi, Laporan Omset, Etalase Toko).
 * - Teks single-line dengan whitespace-nowrap agar rapi tanpa patah baris.
 * - Posisi Sticky terpusat (Dead-Center) seimbang secara visual di tengah layar tanpa tertarik ke kiri/kanan.
 */
export function Header() {
  const { activeUser, isAuthenticated, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('beranda');
  const location = useLocation();
  const navigate = useNavigate();

  const isPublicPage = location.pathname === '/' || location.pathname === '/katalog';

  // Menu navigasi publik
  const publicNavItems = [
    { id: 'beranda', label: 'Beranda', icon: Home, href: '#beranda' },
    { id: 'katalog', label: 'Katalog', icon: Store, href: '#katalog' },
    { id: 'keunggulan', label: 'Keunggulan', icon: ShieldCheck, href: '#keunggulan' },
    { id: 'tentang', label: 'Tentang Kami', icon: Info, href: '#tentang' },
    { id: 'kontak', label: 'Kontak & Lokasi', icon: MapPin, href: '#kontak' },
  ];

  // Menu operasional internal (Desain sama persis untuk Owner dan Kasir)
  const internalNavItems = [
    { to: '/kasir', label: 'Kasir POS', icon: ShoppingBag },
    { to: '/produk', label: 'Produk & Stok', icon: Package },
    { to: '/riwayat', label: 'Riwayat Transaksi', icon: History },
    { to: '/laporan', label: 'Laporan Omset', icon: BarChart3 },
    { to: '/', label: 'Etalase Toko', icon: Store },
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
    } else {
      e.preventDefault();
      navigate(targetId === 'beranda' ? '/' : `/#${targetId}`);
    }
  };

  return (
    <div className="sticky top-3 sm:top-5 z-50 w-full px-3 sm:px-6 max-w-6xl 2xl:max-w-7xl mx-auto transition-all">
      <header className="relative flex items-center justify-between gap-2 sm:gap-3 text-slate-800 transition-all min-h-[44px]">
        {/* Sisi Kiri: Logo Toko Azizah dalam Kapsul Frosted Glass */}
        <div className="flex items-center shrink-0 z-10">
          <Link
            to="/"
            onClick={(e) => handleMenuClick(e, 'beranda')}
            className="flex items-center gap-2 shrink-0 bg-white/45 hover:bg-white/65 backdrop-blur-2xl rounded-full px-3 sm:px-3.5 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.08)] hover:scale-105 transition-all border border-white/70"
            title="Toko Azizah Frozen Food"
          >
            <img
              src="/logo-azizah.png"
              alt="Toko Azizah Frozen Food"
              className="h-7 sm:h-8 w-auto object-contain"
            />
          </Link>
        </div>

        {/* Sisi Tengah: Menu Navigasi Desktop Kapsul Frosted Glass Terpusat (Dead-Center) */}
        <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 text-xs lg:text-sm bg-white/45 hover:bg-white/55 backdrop-blur-2xl border border-white/70 px-2.5 lg:px-3.5 py-1.5 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.08)] text-slate-800 font-semibold transition-all md:absolute md:left-1/2 md:-translate-x-1/2 md:top-1/2 md:-translate-y-1/2 z-0 pointer-events-auto">
          {isAuthenticated ? (
            // Navigasi Khusus Staf & Owner (Desain Identik Sama Persis)
            <div className="flex items-center gap-0.5 lg:gap-1 whitespace-nowrap">
              {internalNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.to;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-1.5 px-3 lg:px-3.5 py-1.5 rounded-full font-semibold transition-all whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs font-bold'
                        : 'text-slate-800 hover:text-blue-600 hover:bg-white/50'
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
            <div className="flex items-center gap-0.5 lg:gap-1 whitespace-nowrap">
              {publicNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleMenuClick(e, item.id)}
                    className={`flex items-center gap-1.5 px-2.5 lg:px-3.5 py-1.5 rounded-full transition-all whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-xs font-bold'
                        : 'text-slate-800 hover:text-blue-600 hover:bg-white/50 font-semibold'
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

        {/* Sisi Kanan: Tombol Aksi Kapsul Frosted Glass Transparan Seragam */}
        <div className="flex items-center gap-2 shrink-0 z-10 ml-auto">
          {/* Tombol Pesan WhatsApp (Frosted Glass Transparan Seragam) */}
          <a
            href={STORE_PROFILE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 hover:text-emerald-700 bg-white/45 hover:bg-white/65 backdrop-blur-2xl border border-white/70 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap"
            title="Pesan via WhatsApp Toko"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline md:hidden lg:inline">Pesan WA</span>
          </a>

          {/* Tombol Masuk Staf / Keluar (Frosted Glass Transparan Seragam) */}
          <div className="hidden sm:flex items-center">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-rose-700 hover:text-rose-800 bg-white/45 hover:bg-rose-50/90 backdrop-blur-2xl border border-white/70 transition-colors shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap"
                title="Keluar dari akun kasir/owner"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline">Keluar ({activeUser.badge})</span>
                <span className="lg:hidden">{activeUser.badge}</span>
              </button>
            ) : (
              <Link
                to="/masuk"
                className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold text-slate-800 hover:text-blue-700 bg-white/45 hover:bg-white/65 backdrop-blur-2xl border border-white/70 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap"
                title="Khusus Pegawai / Pemilik Toko"
              >
                <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="hidden sm:inline md:hidden lg:inline">Masuk Staf</span>
              </Link>
            )}
          </div>

          {/* Tombol Hamburger Mobile Menu (Frosted Glass Transparan) */}
          <button
            type="button"
            onClick={toggleMobileMenu}
            className="md:hidden flex items-center justify-center w-9 h-9 rounded-full bg-white/45 hover:bg-white/65 backdrop-blur-2xl text-slate-800 transition-all border border-white/70 shadow-[0_8px_32px_rgba(0,0,0,0.08)] active:scale-95 shrink-0"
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
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-4 h-4 text-blue-600" />
                      <span>{item.label}</span>
                    </a>
                  );
                })}
              </>
            )}

            {/* Aksi Bawah Mobile */}
            <div className="pt-3 mt-2 border-t border-slate-200 flex flex-col gap-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-bold bg-white/70 hover:bg-white border border-emerald-300 text-emerald-800 shadow-xs"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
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
                  <span>Keluar dari Akun ({activeUser.badge})</span>
                </button>
              ) : (
                <Link
                  to="/masuk"
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 w-full py-2.5 rounded-2xl text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white/70 hover:bg-white border border-slate-200"
                >
                  <User className="w-4 h-4 text-blue-600" />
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
