import React from 'react';
import { useAuth } from '../context/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ShieldAlert, LogIn, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Komponen pelindung rute berdasarkan status login dan peran (Owner / Staff).
 * @param {Object} props
 * @param {boolean} [props.requiresOwner=false] - Wajib peran Owner jika true
 */
export function ProtectedRoute({ children, requiresOwner = false }) {
  const { isAuthenticated, isOwner, switchRole } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <Card className="p-6 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Perlu Akses Masuk</h2>
            <p className="text-xs text-slate-500 mt-1">
              Halaman ini khusus untuk kasir dan pemilik toko Frozen Food Azizah.
            </p>
          </div>
          <div className="pt-2 space-y-2">
            <Link to="/masuk">
              <Button isFullWidth icon={<LogIn className="w-4 h-4" />}>
                Masuk ke Aplikasi
              </Button>
            </Link>
            <Button
              variant="outline"
              isFullWidth
              onClick={() => switchRole('owner')}
              icon={<UserCheck className="w-4 h-4" />}
            >
              Simulasikan Sebagai Owner
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (requiresOwner && !isOwner) {
    return (
      <div className="max-w-md mx-auto py-12 text-center">
        <Card className="p-6 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Akses Dibatasi</h2>
            <p className="text-xs text-slate-500 mt-1">
              Halaman ini hanya dapat diakses oleh Pemilik Toko (Ibu Ratna Wati).
            </p>
          </div>
          <div className="pt-2">
            <Button
              variant="primary"
              isFullWidth
              onClick={() => switchRole('owner')}
              icon={<UserCheck className="w-4 h-4" />}
            >
              Beralih ke Akun Owner (Simulasi)
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return children;
}
