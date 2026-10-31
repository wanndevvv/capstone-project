import React from 'react';
import { RoleSwitcherBanner } from './RoleSwitcherBanner';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { InteractiveGrid } from '../ui/interactive-grid';

/**
 * Shell utama tata letak aplikasi (AppShell) standar UI/UX Pro Max.
 * Menggunakan container responsif penuh seukuran desktop web (`max-w-7xl`),
 * dilengkapi latar belakang kisi interaktif (`InteractiveGrid`) yang responsif terhadap kursor.
 */
export function AppShell({ children }) {
  return (
    <div className="relative min-h-screen bg-white text-slate-900 flex flex-col font-sans overflow-x-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* Background Interactive Grid (Menyala mengikuti kursor pointer) */}
      <InteractiveGrid
        cellSize={44}
        className="[mask-image:radial-gradient(900px_circle_at_center,white,transparent)] text-slate-300/80"
      />

      {/* Lapisan Konten Utama */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Banner Simulasi Hak Akses */}
        <RoleSwitcherBanner />

        {/* Header Responsif Desktop & Mobile */}
        <Header />

        {/* Area Konten Utama Seukuran Web (Max-W 7XL) */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mb-20 md:mb-10">
          {children}
        </main>

        {/* Navigasi Bawah Khusus Mobile */}
        <BottomNav />
      </div>
    </div>
  );
}
