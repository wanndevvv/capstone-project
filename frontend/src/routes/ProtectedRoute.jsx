import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

/**
 * Komponen pelindung rute operasional internal toko.
 * Mengarahkan pengunjung luar langsung ke halaman Masuk (/masuk).
 * @param {Object} props
 * @param {boolean} [props.requiresOwner=false] - Wajib peran Pemilik Toko jika true
 */
export function ProtectedRoute({ children, requiresOwner = false }) {
  const { isAuthenticated, isOwner } = useAuth();

  if (!isAuthenticated) {
    // Pengunjung luar yang mencoba mengakses /kasir atau modul internal diarahkan ke form login
    return <Navigate to="/masuk" replace />;
  }

  if (requiresOwner && !isOwner) {
    return (
      <div className="max-w-md mx-auto py-16 text-center">
        <Card className="p-8 text-center space-y-4 border-slate-200 bg-white shadow-xs">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Akses Terbatas</h2>
            <p className="text-xs text-slate-500 mt-1">
              Halaman ini hanya dapat diakses oleh Pemilik Toko (Owner).
            </p>
          </div>
          <div className="pt-2">
            <Link to="/kasir">
              <Button isFullWidth icon={<ArrowLeft className="w-4 h-4" />}>
                Kembali ke Kasir
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return children;
}
