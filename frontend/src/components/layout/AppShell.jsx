import React from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { InteractiveGrid } from '../ui/interactive-grid';
import { useAuth } from '../../context/useAuth';

/**
 * Shell utama tata letak aplikasi (AppShell) standar UI/UX Pro Max.
 * Bersih tanpa banner simulasi, dilengkapi kisi interaktif kursor dan footer profesional.
 */
export function AppShell({ children }) {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen bg-white text-slate-900 flex flex-col font-sans overflow-x-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* Background Interactive Grid (Menyala halus mengikuti gerakan kursor) */}
      <InteractiveGrid
        cellSize={44}
        className="[mask-image:radial-gradient(900px_circle_at_center,white,transparent)] text-slate-300/70"
      />

      {/* Lapisan Konten Utama */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header Bersih */}
        <Header />

        {/* Area Konten Utama Seukuran Web Penuh */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mb-10">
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
