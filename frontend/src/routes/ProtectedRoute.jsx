import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

/**
 * Komponen pelindung rute operasional internal toko.
 * Mengarahkan pengunjung luar langsung ke halaman Masuk (/masuk).
 * Membatasi akses rute khusus Owner dan mengarahkan Kasir ke /kasir.
 */
export function ProtectedRoute({ children, requiresOwner = false }) {
  const { isAuthenticated, isOwner } = useAuth();

  if (!isAuthenticated) {
    // Pengunjung luar yang belum login diarahkan ke form login
    return <Navigate to="/masuk" replace />;
  }

  // Jika rute khusus Owner dan pengguna adalah Kasir/Staf, alihkan ke dashboard kasir
  if (requiresOwner && !isOwner) {
    return <Navigate to="/kasir" replace />;
  }

  return children;
}
