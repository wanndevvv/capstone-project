import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ProtectedRoute } from './ProtectedRoute';
import { CashierPage } from '../pages/CashierPage';
import { ProductsPage } from '../pages/ProductsPage';
import { HistoryPage } from '../pages/HistoryPage';
import { ReportsPage } from '../pages/ReportsPage';
import { CatalogPage } from '../pages/CatalogPage';
import { GuidePage } from '../pages/GuidePage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';

/**
 * Konfigurasi perutean aplikasi Frozen Food Azizah.
 * Memetakan setiap path URL ke halaman spesifik dan membungkusnya dalam AppShell.
 */
export function AppRoutes() {
  return (
    <AppShell>
      <Routes>
        {/* Rute Publik */}
        <Route path="/" element={<CatalogPage />} />
        <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/panduan" element={<GuidePage />} />
        <Route path="/masuk" element={<LoginPage />} />

        {/* Rute Operasional (Memerlukan Login Kasir / Owner) */}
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

