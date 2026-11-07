import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import {
  Lock,
  User,
  ShieldCheck,
  UserCheck,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from 'lucide-react';

/**
 * Halaman Masuk (Login) Aplikasi Frozen Food Azizah.
 * Terhubung langsung ke REST API backend (/api/v1/auth/login)
 * serta dilengkapi fitur masuk cepat satu-klik untuk simulasi pengujian peran.
 */
export function LoginPage() {
  const { login, loginAs } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('ratna.wati');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    try {
      const user = await login({ username, password });
      if (user.role === 'owner') {
        navigate('/laporan');
      } else {
        navigate('/kasir');
      }
    } catch (err) {
      setErrorMessage(
        err.message || 'Gagal masuk. Periksa kembali username dan kata sandi Anda.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (role) => {
    loginAs(role);
    if (role === 'owner') {
      navigate('/laporan');
    } else {
      navigate('/kasir');
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-10">
      {/* Tombol Navigasi Keluar / Kembali ke Beranda Publik */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-blue-300 dark:hover:border-blue-500 transition-all active:scale-95"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>
        <span className="text-[11px] text-slate-500 font-medium">
          Frozen Food Azizah
        </span>
      </div>

      <Card className="p-6 sm:p-8 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm text-center">
        {/* Logo Resmi Frozen Food Azizah */}
        <div className="flex justify-center mx-auto mb-4">
          <img
            src="/logo-azizah.png"
            alt="Logo Resmi Toko Frozen Food Azizah"
            className="h-16 sm:h-20 w-auto object-contain drop-shadow-sm hover:scale-105 transition-transform duration-300"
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
          <div className="p-3 mb-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-start gap-2.5 text-left animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Gagal Masuk</div>
              <div className="text-[11px] mt-0.5">{errorMessage}</div>
            </div>
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleManualLogin} className="space-y-4 text-left">
          <Input
            label="Nama Pengguna (Username)"
            placeholder="ratna.wati atau ahmad.hidayat"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            icon={<User className="w-4 h-4" />}
            required
            autoComplete="username"
          />

          <Input
            label="Kata Sandi"
            type="password"
            placeholder="Masukkan kata sandi akun"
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

        {/* Separator */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <div className="relative flex justify-center text-[11px] uppercase">
            <span className="bg-white dark:bg-slate-900 px-3 text-slate-400 dark:text-slate-500 font-semibold tracking-wider">
              Akses Cepat Pengujian (Demo)
            </span>
          </div>
        </div>

        {/* Tombol Akses Cepat */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleQuickLogin('owner')}
            className="w-full p-3 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/40 hover:bg-blue-100/50 dark:hover:bg-blue-900/50 flex items-center justify-between text-left transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-blue-600 text-white">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Ibu Ratna Wati (Owner)
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Akses penuh: Kasir, Produk, Stok, Laporan
                </div>
              </div>
            </div>
            <Badge variant="info">Owner</Badge>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin('staff')}
            className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-left transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-slate-800 text-white">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Ahmad Hidayat (Kasir)
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Akses operasional: Kasir, Stok, Riwayat
                </div>
              </div>
            </div>
            <Badge variant="neutral">Staff</Badge>
          </button>
        </div>
      </Card>
    </div>
  );
}
