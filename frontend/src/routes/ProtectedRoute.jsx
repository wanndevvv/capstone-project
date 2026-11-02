import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

/**
 * Komponen pelindung rute operasional internal toko.
 * Mengarahkan pengunjung luar langsung ke halaman Masuk (/masuk).
 * Memungkinkan akses setara untuk Staf/Kasir dan Pemilik (Owner).
 */
export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    // Pengunjung luar yang belum login diarahkan ke form login
    return <Navigate to="/masuk" replace />;
  }

  return children;
}
