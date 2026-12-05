import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { DashboardTopBar } from './DashboardTopBar';
import { DashboardGreeting } from './DashboardGreeting';
import { BottomNav } from './BottomNav';
import { StaffManagementModal } from './StaffManagementModal';
import { SettingsModal } from './SettingsModal';
import { UserGuideModal } from './UserGuideModal';
import { AiChatModal } from '../ai/AiChatModal';
import { InteractiveGrid } from '../ui/interactive-grid';
import { ThemeToggle } from '../ui/theme-toggle';
import { useAuth } from '../../context/useAuth';
import { ArrowLeft, ShieldCheck, User } from 'lucide-react';

/**
 * Shell utama tata letak aplikasi (AppShell).
 * - Rute Dashboard (/kasir, /produk, /riwayat, /laporan): Menggunakan SIDEBAR modern
 *   khusus Kasir & Owner dengan DashboardTopBar terintegrasi.
 * - Mode Lihat Etalase (/ & /katalog) saat Login: Navbar publik dihilangkan, digantikan
 *   tombol kembali bersih ke panel kerja kasir/owner.
 * - Rute Publik Tamu (/ & /katalog): Menggunakan Floating Pill Header publik normal.
 * - Rute Login (/masuk): Form terisolasi dengan tombol kembali ke beranda.
 * - Dukungan Penuh Mode Gelap (Dark Mode) di seluruh tata letak.
 */
export function AppShell({ children }) {
  const {
    isAuthenticated,
    isOwner,
    activeUser,
    isSettingsModalOpen,
    closeSettings,
    isGuideOpen,
    closeGuide,
    isStaffModalOpen,
  } = useAuth();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const isCatalog = location.pathname === '/' || location.pathname === '/katalog';
  const isLoginPage = location.pathname === '/masuk';
  const isDashboardRoute = isAuthenticated && !isCatalog && !isLoginPage;
  const isAnyModalOpen = isSettingsModalOpen || isGuideOpen || isStaffModalOpen;
  const showAiAssistant = isOwner && !isAnyModalOpen && location.pathname !== '/riwayat';

  // Otomatis tutup sidebar mobile saat berpindah rute
  useEffect(() => {
    const timer = setTimeout(() => setIsSidebarOpen(false), 0);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  // Otomatis smooth scroll saat ada hash di URL
  useEffect(() => {
    if (location.hash) {
      const targetId = location.hash.replace('#', '');
      const timer = setTimeout(() => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, location.hash]);

  // TATA LETAK 1: DASHBOARD OWNER & KASIR DENGAN SIDEBAR
  if (isDashboardRoute) {
    return (
      <div className="relative min-h-screen bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex font-sans overflow-x-clip selection:bg-blue-100 dark:selection:bg-blue-900 selection:text-blue-900 dark:selection:text-blue-100 transition-colors duration-200">
        {/* Background Canvas Grid Interaktif */}
        <InteractiveGrid cellSize={42} className="text-blue-600/25 dark:text-blue-400/10" />

        {/* Sidebar Navigasi Khusus Kasir & Owner */}
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Konten Utama Dashboard di Sebelah Kanan Sidebar */}
        <div className="relative z-10 flex-1 flex flex-col min-h-screen lg:pl-64 xl:pl-72 w-full transition-all duration-300">
          {/* TopBar Dashboard (Hamburger Mobile, Judul Modul, Info Petugas) */}
          <DashboardTopBar onOpenSidebar={() => setIsSidebarOpen(true)} />

          {/* Area Konten Halaman Operasional */}
          <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 mb-16 lg:mb-6">
            <DashboardGreeting />
            {children}
          </main>

          {/* Navigasi Bawah Tambahan untuk Kasir di Layar Mobile */}
          <BottomNav />
        </div>

        {/* Modal Terpadu Kelola Akun Kasir (Khusus Owner) */}
        <StaffManagementModal />

        {/* Modal Pengaturan Terpisah untuk Owner dan Kasir */}
        <SettingsModal isOpen={isSettingsModalOpen} onClose={closeSettings} />

        {/* Modal Panduan Pengguna UMKM (User Guide) */}
        {isGuideOpen && (
          <UserGuideModal
            isOpen={isGuideOpen}
            onClose={closeGuide}
            isOwner={isOwner}
          />
        )}

        {/* Widget Asisten AI Cerdas: Khusus Owner di halaman Stok, Laporan, & Kasir (sembunyikan saat modal terbuka atau di Riwayat) */}
        {showAiAssistant && <AiChatModal />}
      </div>
    );
  }

  // TATA LETAK 2: HALAMAN ETALASE (VIEW SITE) & PUBLIK
  return (
    <div className="relative min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans overflow-x-clip selection:bg-blue-100 dark:selection:bg-blue-900 selection:text-blue-900 dark:selection:text-blue-100 transition-colors duration-200">
      {/* Background Interactive Grid */}
      <InteractiveGrid cellSize={42} className="text-blue-600/30 dark:text-blue-400/10" />

      {/* Lapisan Konten */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/*
          LOGIKA HEADER ETALASE:
          1. Jika sedang login (Petugas Kasir/Owner) dan membuka "Lihat Etalase":
             Navbar publik dihilangkan agar tidak bertumpuk/aneh, digantikan topbar
             kembali ke dashboard yang sangat bersih.
          2. Jika pengunjung publik (belum login):
             Tampilkan navbar publik resmi normal.
        */}
        {isAuthenticated && isCatalog ? (
          <div className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-700 shadow-2xs px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 transition-colors">
            {/* Tombol Kembali ke Dashboard (Responsif: Ramping di Layar Ponsel) */}
            <Link
              to={isOwner ? '/laporan' : '/kasir'}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all active:scale-95 shrink-0"
              title="Kembali ke Dashboard Kerja"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Kembali ke Dashboard ({isOwner ? 'Owner' : 'Kasir'})</span>
              <span className="sm:hidden font-semibold">Dashboard</span>
            </Link>

            {/* Area Informasi Petugas & Pengatur Tema */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400">
                Mode Pratinjau Etalase
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/60 whitespace-nowrap shadow-2xs">
                {isOwner ? <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" /> : <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                <span className="hidden sm:inline">{activeUser?.name} ({activeUser?.badge})</span>
                <span className="sm:hidden max-w-[100px] truncate">{activeUser?.name?.split(' ')[0] || (isOwner ? 'Owner' : 'Kasir')}</span>
              </span>
              <ThemeToggle />
            </div>
          </div>
        ) : (
          !isLoginPage && <Header />
        )}

        {/* Area Konten Utama */}
        {isCatalog ? (
          <main className="flex-1 w-full">
            {children}
          </main>
        ) : (
          <main className="flex-1 w-full max-w-[1536px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-12 py-5 sm:py-8 mb-10">
            {children}
          </main>
        )}

        {/* Footer Toko (Hanya untuk non-login atau halaman umum) */}
        {!isLoginPage && <Footer />}
      </div>

      {/* Modal Pengaturan (bisa dibuka dari mana saja saat aktif) */}
      <SettingsModal isOpen={isSettingsModalOpen} onClose={closeSettings} />
    </div>
  );
}
