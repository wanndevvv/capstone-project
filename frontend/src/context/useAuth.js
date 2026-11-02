import { useContext } from 'react';
import { AuthContext } from './auth-context-def';

/**
 * Hook kustom untuk mengakses status otentikasi dan peran aktif.
 * @returns {Object} State dan aksi otentikasi.
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return context;
}
