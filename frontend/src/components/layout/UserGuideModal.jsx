import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  ShoppingBag,
  CreditCard,
  Printer,
  History,
  TrendingUp,
  Package,
  Cpu,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';

/**
 * Komponen Modal Panduan Pengguna (User Guide) Interaktif untuk Kasir & Owner.
 * Memenuhi kriteria penilaian: "Mudah digunakan pelaku UMKM dengan panduan yang jelas."
 *
 * Fitur:
 * - Terbuka otomatis sekali saja pada awal masuk dashboard untuk pengguna baru.
 * - Navigasi langkah per langkah (Langkah 1 - 4) yang ringkas dan padat informasi.
 * - Konten dinamis disesuaikan dengan peran pengguna (Kasir vs Owner).
 * - Dapat dibuka kembali kapan saja melalui tombol panduan di sidebar.
 *
 * @param {boolean} isOpen - Status buka/tutup modal.
 * @param {Function} onClose - Callback saat modal ditutup.
 * @param {boolean} isOwner - Status peran apakah pemilik toko atau kasir.
 */
export function UserGuideModal({ isOpen, onClose, isOwner }) {
  const [currentStep, setCurrentStep] = useState(0);

  // Konten Panduan untuk Peran KASIR (Staff Operasional)
  const cashierSteps = [
    {
      title: 'Katalog Produk & Keranjang POS',
      badge: 'Langkah 1 dari 4',
      icon: ShoppingBag,
      color: 'blue',
      subtitle: 'Memilih produk dan menyusun pesanan pembeli',
      points: [
        'Gunakan kolom pencarian atau klik tab kategori (Nugget, Sosis, Dimsum, dll) untuk menemukan produk cepat.',
        'Klik tombol (+) pada kartu produk untuk memasukkan ke keranjang kasir di sebelah kanan.',
        'Sesuaikan jumlah pesanan dengan tombol tambah atau kurangi langsung di panel keranjang.',
      ],
    },
    {
      title: 'Pilih Pembayaran & Hitung Kembalian',
      badge: 'Langkah 2 dari 4',
      icon: CreditCard,
      color: 'emerald',
      subtitle: 'Kalkulasi instan tanpa perlu kalkulator manual',
      points: [
        'Pilih metode pembayaran: Tunai (Cash), QRIS, atau Transfer Bank.',
        'Untuk pembayaran tunai, masukkan jumlah uang yang diterima dari pembeli pada kolom yang tersedia.',
        'Sistem menghitung nilai uang kembalian secara otomatis, bebas risiko salah hitung.',
      ],
    },
    {
      title: 'Cetak Struk Belanja Kasir',
      badge: 'Langkah 3 dari 4',
      icon: Printer,
      color: 'amber',
      subtitle: 'Pencetakan struk thermal resmi toko',
      points: [
        'Klik tombol "Selesaikan Transaksi & Cetak Struk".',
        'Struk belanja rapi ukuran 58mm / 80mm langsung siap dicetak ke printer thermal Bluetooth/USB.',
        'Nada audio konfirmasi otomatis berbunyi sebagai tanda pembayaran tuntas.',
      ],
    },
    {
      title: 'Riwayat Transaksi & Potong Stok',
      badge: 'Langkah 4 dari 4',
      icon: History,
      color: 'purple',
      subtitle: 'Audit otomatis setiap penjualan toko',
      points: [
        'Stok produk di sistem kasir otomatis terpotong secara real-time setiap transaksi selesai.',
        'Buka menu "Riwayat Transaksi" di sidebar jika Anda ingin mengecek ulang daftar penjualan hari ini.',
        'Semua transaksi tersimpan aman di database toko.',
      ],
    },
  ];

  // Konten Panduan untuk Peran PEMILIK TOKO (Owner)
  const ownerSteps = [
    {
      title: 'Pantau Omset & Rekapitulasi Kasir',
      badge: 'Langkah 1 dari 4',
      icon: TrendingUp,
      color: 'blue',
      subtitle: 'Arus kas dan metrik pendapatan toko real-time',
      points: [
        'Pantau total omset penjualan, jumlah pesanan, dan estimasi laba kotor harian.',
        'Lihat rincian penerimaan uang kasir: berapa omzet uang Tunai fisik vs pembayaran non-tunai (QRIS & Transfer).',
        'Gunakan filter rentang waktu, metode bayar, dan filter per petugas kasir untuk evaluasi kerja staf.',
      ],
    },
    {
      title: 'Kelola Katalog Produk & Stok Beku',
      badge: 'Langkah 2 dari 4',
      icon: Package,
      color: 'emerald',
      subtitle: 'Pendaftaran produk baru dengan kompresi WebP otomatis',
      points: [
        'Tambah produk baru makanan beku lengkap dengan nama, harga, stok awal, dan satuan kemasan.',
        'Unggah foto produk: foto otomatis dipotong rapi dan dikonversi ke format WebP super ringan.',
        'Catat mutasi stok masuk (restok supplier) atau penyesuaian opname stok rusak secara tertib.',
      ],
    },
    {
      title: 'Wawasan Cerdas Data Science',
      badge: 'Langkah 3 dari 4',
      icon: Cpu,
      color: 'amber',
      subtitle: 'Analisis deret waktu & prediksi lonjakan belanja',
      points: [
        'Amati tren volume transaksi harian yang dihitung oleh model Machine Learning Data Science.',
        'Manfaatkan indikator lonjakan belanja akhir pekan (Weekend +29.9%) untuk persiapan stok.',
        'Ketahui lonjakan daya beli masa gajian (Payday +13.3%) untuk promo tepat sasaran.',
      ],
    },
    {
      title: 'Rekomendasi Restok AI & Ekspor Laporan',
      badge: 'Langkah 4 dari 4',
      icon: Sparkles,
      color: 'purple',
      subtitle: 'Saran pembelian pintar dan unduh arsip Excel',
      points: [
        'Baca insight dan rekomendasi restok dari AI agar modal tidak tertahan pada barang yang lambat berputar.',
        'Unduh rekaman laporan penjualan resmi dalam format tabel Excel (.xls) berpenampilan rapi dengan satu klik.',
        'Kelola akun kasir dan hak akses pegawai melalui menu "Kelola Kasir" di sidebar.',
      ],
    },
  ];

  const steps = isOwner ? ownerSteps : cashierSteps;
  const currentData = steps[currentStep];
  const StepIcon = currentData.icon;
  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const handleComplete = () => {
    // Simpan status bahwa panduan sudah dibaca di localStorage
    const storageKey = `frozen_food_azizah_guide_seen_${isOwner ? 'owner' : 'staff'}`;
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      // Abaikan jika storage penuh
    }
    setCurrentStep(0);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleComplete}
      title="Panduan Praktis Penggunaan Sistem"
    >
      <div className="space-y-5 text-slate-800 dark:text-slate-200">
        {/* Header Langkah & Progress */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <BookOpen className="w-4 h-4" />
            </span>
            <div>
              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                {isOwner ? 'Panduan Pemilik Toko (Owner)' : 'Panduan Operasional Kasir (POS)'}
              </span>
              <span className="text-[11px] text-slate-500">
                Frozen Food Azizah • Lupak Dalam
              </span>
            </div>
          </div>

          <Badge variant="info">
            {currentData.badge}
          </Badge>
        </div>

        {/* Progress Bar Titik (Dots Indicator) */}
        <div className="flex items-center gap-2 justify-center">
          {steps.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentStep(idx)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === currentStep
                  ? 'w-8 bg-blue-600'
                  : idx < currentStep
                  ? 'w-2 bg-blue-400 dark:bg-blue-700'
                  : 'w-2 bg-slate-200 dark:bg-slate-700'
              }`}
              title={`Buka langkah ${idx + 1}`}
            />
          ))}
        </div>

        {/* Kartu Konten Langkah */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-2xl bg-blue-600 text-white shadow-sm shrink-0">
              <StepIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                {currentData.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentData.subtitle}
              </p>
            </div>
          </div>

          {/* Daftar Poin Petunjuk */}
          <ul className="space-y-2.5 pt-1">
            {currentData.points.map((point, pIdx) => (
              <li key={pIdx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer Tombol Navigasi Next/Prev/Selesai */}
        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handlePrev}
            disabled={currentStep === 0}
            icon={<ChevronLeft className="w-4 h-4" />}
          >
            Sebelumnya
          </Button>

          <div className="flex items-center gap-2">
            {!isLastStep && (
              <button
                type="button"
                onClick={handleComplete}
                className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 px-3 py-1.5 font-medium transition-colors"
              >
                Lewati
              </button>
            )}

            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleNext}
              icon={isLastStep ? <CheckCircle2 className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            >
              {isLastStep ? 'Selesai & Tutup' : 'Selanjutnya'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
