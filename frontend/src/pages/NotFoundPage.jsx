import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Compass, Home } from 'lucide-react';

/**
 * Halaman 404 Not Found saat rute URL tidak ditemukan.
 */
export function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto py-16 text-center">
      <Card className="p-8 border-slate-200">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
          <Compass className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          Halaman Tidak Ditemukan (404)
        </h1>
        <p className="text-xs text-slate-500 mt-1 mb-6">
          Tautan yang Anda tuju mungkin sudah dipindahkan atau belum tersedia.
        </p>
        <Link to="/">
          <Button icon={<Home className="w-4 h-4" />}>Kembali ke Halaman Utama</Button>
        </Link>
      </Card>
    </div>
  );
}

