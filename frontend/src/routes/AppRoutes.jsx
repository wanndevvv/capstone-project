import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/useAuth';
import { CashierPage } from '../pages/CashierPage';
import { ProductsPage } from '../pages/ProductsPage';
import { HistoryPage } from '../pages/HistoryPage';
import { ReportsPage } from '../pages/ReportsPage';
import { CatalogPage } from '../pages/CatalogPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';

/**
 * Komponen Rute Beranda Pintar:
 * - Pengunjung umum / Pelanggan: Menampilkan Katalog Publik & Etalase Toko.
 * - Pengguna terautentikasi (Owner): Diarahkan langsung ke Dashboard Laporan (/laporan).
 * - Pengguna terautentikasi (Kasir / Staf): Diarahkan langsung ke Dashboard Kasir POS (/kasir).
 */
function RootRoute() {
  const { isAuthenticated, isOwner } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={isOwner ? '/laporan' : '/kasir'} replace />;
  }

  return <CatalogPage />;
}

/**
 * Konfigurasi perutean aplikasi Frozen Food Azizah.
 * Memetakan setiap path URL ke halaman spesifik dan membungkusnya dalam AppShell.
 */
export function AppRoutes() {
  return (
    <AppShell>
      <Routes>
        {/* Rute Beranda Pintar: Publik -> Katalog, Kasir -> /kasir, Owner -> /laporan */}
        <Route path="/" element={<RootRoute />} />

        {/* Rute Katalog Publik Murni (Tersedia bagi pelanggan maupun pratinjau etalase oleh owner/kasir) */}
        <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/masuk" element={<LoginPage />} />

        {/* Rute Operasional Internal (Memerlukan Login Kasir / Owner) */}
        <Route
          path="/kasir"
          element={
            <ProtectedRoute>
              <CashierPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/produk"
          element={
            <ProtectedRoute>
              <ProductsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/riwayat"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />

        {/* Rute Khusus Owner */}
        <Route
          path="/laporan"
          element={
            <ProtectedRoute requiresOwner>
              <ReportsPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback 404 */}
        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </AppShell>
  );
}
