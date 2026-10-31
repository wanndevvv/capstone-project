import React, { useState } from 'react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Smartphone, Apple, HelpCircle } from 'lucide-react';

/**
 * Halaman Panduan Memulai & Membuka Aplikasi PWA Frozen Food Azizah.
 * Diperuntukkan bagi pemilik, staf kasir, dan pelanggan publik sesuai PRD Bagian 8.
 */
export function GuidePage() {
  const [platform, setPlatform] = useState('android');

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-2">
        <Badge variant="info">Fitur Resmi PWA</Badge>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Panduan Membuka & Memasang Aplikasi
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
          Aplikasi Frozen Food Azizah dapat dipasang langsung ke layar utama HP Anda tanpa harus mengunduh dari Play Store atau App Store.
        </p>
      </div>

      {/* Tab Switcher Platform: Android vs iOS */}
      <div className="flex justify-center">
        <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setPlatform('android')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              platform === 'android'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Smartphone className="w-4 h-4 text-emerald-600" />
            Android (Google Chrome)
          </button>
          <button
            type="button"
            onClick={() => setPlatform('ios')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              platform === 'ios'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Apple className="w-4 h-4 text-slate-900" />
            iPhone / iPad (Safari)
          </button>
        </div>
      </div>

      {/* Konten Langkah demi Langkah */}
      {platform === 'android' ? (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Buka Link di Google Chrome</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Buka browser <strong>Google Chrome</strong> di HP Android Anda, lalu kunjungi alamat web aplikasi Frozen Food Azizah.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Tekan Titik Tiga (Menu)</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Ketuk ikon <strong>titik tiga (⋮)</strong> di pojok kanan atas browser Google Chrome Anda.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pilih "Tambahkan ke Layar Utama"</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Pilih menu <strong>"Tambahkan ke Layar Utama"</strong> (atau <em>"Install App"</em>). Konfirmasi dengan menekan tombol <strong>Install / Tambah</strong>.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 font-bold text-sm flex items-center justify-center shrink-0">
                ✓
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Selesai!</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Ikon aplikasi Frozen Food Azizah kini akan tampil di layar utama HP Anda, dapat dibuka cepat seperti aplikasi biasa.
                </p>
              </div>
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Buka Link di Browser Safari</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Pastikan Anda membuka tautan menggunakan browser bawaan iPhone yaitu <strong>Safari</strong> (bukan Chrome di iOS).
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Tekan Tombol "Share" (Bagikan)</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Ketuk ikon kotak dengan tanda panah ke atas di bilah menu bagian bawah layar Safari Anda.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 font-bold text-sm flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pilih "Add to Home Screen"</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Gulir ke bawah pada menu pilihan, lalu ketuk <strong>"Add to Home Screen" (Tambahkan ke Layar Utama)</strong>.
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-5 border-slate-200">
            <div className="flex items-start gap-4">
              <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 font-bold text-sm flex items-center justify-center shrink-0">
                ✓
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Selesai!</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Aplikasi Frozen Food Azizah siap digunakan tanpa bilah URL browser!
                </p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Pertanyaan yang Sering Diajukan (FAQ) */}
      <Card className="p-5 border-slate-200 space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-900">Bantuan & Kendala Umum</h3>
        </div>

        <div className="space-y-3 text-xs divide-y divide-slate-100">
          <div className="pt-2">
            <h4 className="font-semibold text-slate-800">Apakah aplikasi ini memakan banyak memori HP?</h4>
            <p className="text-slate-500 mt-0.5">
              Tidak. Aplikasi PWA berukuran sangat ringan (&lt; 2 MB), tidak memenuhi memori HP seperti aplikasi toko biasa.
            </p>
          </div>

          <div className="pt-3">
            <h4 className="font-semibold text-slate-800">Bagaimana jika jaringan internet lemot?</h4>
            <p className="text-slate-500 mt-0.5">
              Aplikasi menyimpan data katalog dalam cache lokal sehingga tetap bisa dibuka seketika saat jaringan internet tidak stabil.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
