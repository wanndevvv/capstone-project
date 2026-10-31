import React from 'react';
import { RoleSwitcherBanner } from './RoleSwitcherBanner';
import { Header } from './Header';
import { BottomNav } from './BottomNav';

/**
 * Shell utama tata letak aplikasi (AppShell).
 * Menyediakan struktur konsisten: banner simulasi role, header, area konten utama, dan bottom nav.
 */
export function AppShell({ children }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col font-sans">
      {/* Top Banner Simulasi Role */}
      <RoleSwitcherBanner />

      {/* Header Utama */}
      <Header />

      {/* Area Konten Utama */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 mb-20 sm:mb-24">
        {children}
      </main>

      {/* Navigasi Bawah Mobile */}
      <BottomNav />
    </div>
  );
}

