import React from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { InteractiveGrid } from '../ui/interactive-grid';
import { useAuth } from '../../context/useAuth';

/**
 * Shell utama tata letak aplikasi (AppShell).
 * Dilengkapi kisi interaktif (InteractiveGrid) di seluruh halaman yang menyala mengikuti kursor,
 * floating pill header modern sesuai referensi, dan area konten responsif.
 */
export function AppShell({ children }) {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen bg-slate-50/50 text-slate-900 flex flex-col font-sans overflow-x-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* Background Interactive Grid (Menyala terang saat kursor mouse digerakkan) */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <InteractiveGrid
          cellSize={40}
          className="h-full w-full text-blue-600/25 [mask-image:radial-gradient(900px_circle_at_center,white,transparent)]"
        />
      </div>

      {/* Lapisan Konten Utama */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Floating Pill Header */}
        <Header />

        {/* Area Konten Utama */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 mb-10">
          {children}
        </main>

        {/* Footer Resmi */}
        <Footer />

        {/* Navigasi Bawah Khusus Kasir di Layar Mobile */}
        {isAuthenticated && <BottomNav />}
      </div>
    </div>
  );
}
