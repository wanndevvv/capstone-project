import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  Lock,
  User,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from 'lucide-react';

/**
 * Halaman Masuk (Login) Aplikasi Frozen Food Azizah.
 * Terhubung langsung ke REST API backend Express (/api/v1/auth/login).
 * Wajib memasukkan username dan kata sandi yang valid di database.
 */
export function LoginPage() {
  const { login, isAuthenticated, isOwner } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Jika sudah terautentikasi (sesi login aktif), langsung alihkan ke dashboard
  useEffect(() => {
    if (isAuthenticated) {
      navigate(isOwner ? '/laporan' : '/kasir', { replace: true });
    }
  }, [isAuthenticated, isOwner, navigate]);

  const handleManualLogin = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setErrorMessage('Username dan kata sandi wajib diisi.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const user = await login({ username: username.trim(), password });
      const role = (user?.role || '').toLowerCase();

      // Pengalihan halaman berdasarkan role pengguna:
      // - Role Owner: diarahkan ke Dashboard Laporan (/laporan)
      // - Role Kasir / Staff: diarahkan ke Dashboard Kasir POS (/kasir)
      if (role === 'owner') {
        navigate('/laporan', { replace: true });
      } else {
        navigate('/kasir', { replace: true });
      }
    } catch (err) {
      setErrorMessage(
        err.message || 'Gagal masuk. Periksa kembali username dan kata sandi Anda.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-10">
      {/* Tombol Navigasi Keluar / Kembali ke Beranda Publik */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/katalog"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/90 dark:border-slate-700 shadow-xs hover:border-blue-300 dark:hover:border-blue-500 transition-all active:scale-95"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Etalase</span>
        </Link>
        <span className="text-[11px] text-slate-500 font-medium">
          Frozen Food Azizah
        </span>
      </div>

      <Card className="p-6 sm:p-8 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm text-center">
        {/* Logo Resmi Frozen Food Azizah */}
        <div className="flex justify-center mx-auto mb-4">
          <img
            src="/logo-azizah.png"
            alt="Logo Resmi Toko Frozen Food Azizah"
            className="h-16 sm:h-20 w-auto object-contain drop-shadow-sm hover:scale-105 transition-transform duration-300"
            loading="lazy"
            decoding="async"
          />
        </div>

        <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          Masuk ke Frozen Food Azizah
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-6">
          Masukkan akun staf atau pemilik untuk membuka modul kasir & manajemen
        </p>

        {/* Notifikasi Pesan Kesalahan */}
        {errorMessage && (
          <div
            className={`p-3.5 mb-4 rounded-2xl border text-xs flex items-start gap-2.5 text-left animate-in fade-in ${
              errorMessage.toLowerCase().includes('dinonaktifkan')
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300'
            }`}
          >
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                errorMessage.toLowerCase().includes('dinonaktifkan')
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            />
            <div>
              <div className="font-bold">
                {errorMessage.toLowerCase().includes('dinonaktifkan')
                  ? 'Akses Akun Dinonaktifkan'
                  : 'Gagal Masuk'}
              </div>
              <div className="text-[11px] mt-0.5 leading-relaxed">{errorMessage}</div>
            </div>
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleManualLogin} className="space-y-4 text-left">
          <Input
            label="Nama Pengguna (Username)"
            placeholder="masukan username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            icon={<User className="w-4 h-4" />}
            required
            autoComplete="username"
          />

          <Input
            label="Kata Sandi"
            type="password"
            placeholder="masukan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={<Lock className="w-4 h-4" />}
            required
            autoComplete="current-password"
          />

          <Button
            type="submit"
            isFullWidth
            size="lg"
            disabled={isLoading}
            icon={isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}
          >
            {isLoading ? 'Memverifikasi...' : 'Masuk Sekarang'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
