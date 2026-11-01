import React from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { InteractiveGrid } from '../ui/interactive-grid';
import { useAuth } from '../../context/useAuth';

/**
 * Shell utama tata letak aplikasi (AppShell).
 * - Pada katalog publik: hero section membentang penuh edge-to-edge tanpa gutter samping.
 * - Pada halaman operasional internal: tata letak widescreen ergonomis dengan padding presisi.
 * - Background InteractiveGrid aktif penuh di seluruh viewport.
 */
export function AppShell({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const isCatalog = location.pathname === '/' || location.pathname === '/katalog';
  const isLoginPage = location.pathname === '/masuk';

  return (
    <div className="relative min-h-screen bg-slate-50/60 text-slate-900 flex flex-col font-sans overflow-x-clip selection:bg-blue-100 selection:text-blue-900">
      {/* Background Interactive Grid (Menyala di SELURUH body layar penuh) */}
      <InteractiveGrid
        cellSize={42}
        className="text-blue-600/30"
      />

      {/* Lapisan Konten Utama */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Floating Pill Header (Disembunyikan khusus di halaman masuk login) */}
        {!isLoginPage && <Header />}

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

        {/* Footer Resmi */}
        <Footer />

        {/* Navigasi Bawah Khusus Kasir di Layar Mobile */}
        {isAuthenticated && <BottomNav />}
      </div>
    </div>
  );
}
