import React, { useState, useEffect } from 'react';
import { Button } from '../ui/Button';
import { formatRupiah, formatTanggal } from '../../utils/formatters';
import { STORE_PROFILE } from '../../data/mockData';
import {
  getReceiptSettings,
  formatReceiptWhatsAppText,
} from '../../utils/receiptSettings';
import { printThermalReceipt } from '../../utils/receiptPrinter';
import {
  Printer,
  Copy,
  Check,
  X,
  Share2,
} from 'lucide-react';

/**
 * Modal Cetak Struk Kasir (ReceiptModal).
 * Menampilkan preview struk bergaya printer thermal kasir (58mm / 80mm).
 *
 * Fitur:
 * - Preview realistis kertas struk kasir dengan font monospace.
 * - Tombol Cetak yang memanggil window.print() dengan style terisolasi via @media print.
 * - Pemilih lebar kertas langsung (58mm vs 80mm) yang otomatis menyesuaikan lebar cetak.
 * - Tombol Salin Format WhatsApp untuk mengirim struk via pesan singkat tanpa printer fisik.
 *
 * @param {object} props
 * @param {boolean} props.isOpen - Status visibilitas modal.
 * @param {Function} props.onClose - Fungsi callback saat modal ditutup.
 * @param {object} props.transaction - Data transaksi kasir yang hendak dicetak.
 */
export function ReceiptModal({ isOpen, onClose, transaction }) {
  const [settings, setSettings] = useState(() => getReceiptSettings());
  const [paperWidth, setPaperWidth] = useState(() => getReceiptSettings().paperWidth || '58mm');
  const [isCopied, setIsCopied] = useState(false);

  // Sinkronkan preferensi printer saat modal dibuka
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      const current = getReceiptSettings();
      setSettings(current);
      setPaperWidth(current.paperWidth || '58mm');
      setIsCopied(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen]);

  if (!isOpen || !transaction) return null;

  // Handler eksekusi cetak struk via printer thermal Bluetooth / USB / PDF
  const handlePrint = () => {
    printThermalReceipt(transaction, settings, paperWidth);
  };

  // Handler salin teks struk untuk dikirim ke pelanggan via WhatsApp
  const handleCopyWhatsApp = async () => {
    const text = formatReceiptWhatsAppText(transaction, settings);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback untuk peramban tanpa clipboard API
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch (err) {
      console.error('Gagal menyalin teks struk:', err);
    }
  };

  // Buka WhatsApp Web / App dengan draft pesan struk
  const handleShareWhatsApp = () => {
    const text = formatReceiptWhatsAppText(transaction, settings);
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  // Kalkulasi total item
  const totalItemCount = (transaction.items || []).reduce(
    (acc, curr) => acc + (curr.qty || 1),
    0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header Modal (Layar Only, Tidak Ikut Dicetak) */}
        <div className="no-print flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">
                Struk Transaksi Penjualan
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Siap dicetak ke printer thermal atau dibagikan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors"
            title="Tutup dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar Pengaturan Cepat Lebar Kertas (Layar Only) */}
        <div className="no-print flex items-center justify-between px-5 py-2.5 bg-slate-100/70 dark:bg-slate-800/80 border-b border-slate-200/70 dark:border-slate-700/60 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-600 dark:text-slate-300">Format Kertas:</span>
            <div className="inline-flex rounded-lg p-0.5 bg-slate-200 dark:bg-slate-700">
              <button
                type="button"
                onClick={() => setPaperWidth('58mm')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                  paperWidth === '58mm'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                58 mm (Mini POS)
              </button>
              <button
                type="button"
                onClick={() => setPaperWidth('80mm')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                  paperWidth === '80mm'
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                80 mm (Standar)
              </button>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Printer Siap</span>
          </div>
        </div>

        {/* Area Tampilan Struk Kertas (Dapat di-scroll jika panjang) */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100/50 dark:bg-slate-950 flex justify-center">
          {/* Wadah Struk Fisik: Ini elemen yang ditargetkan @media print */}
          <div
            id="printable-receipt"
            className="bg-white text-slate-900 shadow-md border border-slate-200/80 p-5 rounded-md transition-all font-mono"
            style={{
              width: paperWidth === '58mm' ? '300px' : '390px',
              maxWidth: '100%',
              fontSize: paperWidth === '58mm' ? '11px' : '12px',
              lineHeight: '1.4',
            }}
          >
            {/* Header Toko Struk */}
            <div className="text-center pb-2 border-b border-dashed border-slate-400">
              <h2 className="text-base font-extrabold tracking-tight text-black uppercase">
                {STORE_PROFILE.name}
              </h2>
              <p className="text-[10px] text-slate-700 leading-tight mt-0.5">
                {STORE_PROFILE.address}
              </p>
              <p className="text-[10px] text-slate-700 leading-tight">
                WhatsApp / Telp: {STORE_PROFILE.phone}
              </p>
            </div>

            {/* Meta Data Transaksi */}
            <div className="py-2 border-b border-dashed border-slate-400 text-[10px] space-y-0.5 text-slate-800">
              <div className="flex justify-between">
                <span>No. Struk</span>
                <span className="font-bold">{transaction.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Waktu</span>
                <span>{formatTanggal(transaction.date)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir</span>
                <span>{transaction.cashierName || 'Petugas Kasir'}</span>
              </div>
              <div className="flex justify-between">
                <span>Status</span>
                <span className="font-bold text-emerald-700">{transaction.status || 'SUKSES'}</span>
              </div>
            </div>

            {/* Daftar Item Belanja */}
            <div className="py-2 border-b border-dashed border-slate-400 space-y-1.5">
              {(transaction.items || []).map((item, index) => {
                const itemSubtotal = item.subtotal || (item.price || 0) * (item.qty || 1);
                return (
                  <div key={index} className="space-y-0.5">
                    <div className="font-bold text-slate-900 leading-tight">
                      {item.name}
                    </div>
                    <div className="flex justify-between text-slate-700 text-[10px]">
                      <span>
                        {item.qty} pcs x {formatRupiah(item.price)}
                      </span>
                      <span className="font-semibold text-black">
                        {formatRupiah(itemSubtotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rangkuman Pembayaran */}
            <div className="py-2 border-b border-dashed border-slate-400 space-y-1 text-slate-800 text-[11px]">
              <div className="flex justify-between text-[10px]">
                <span>Total Item</span>
                <span>{totalItemCount} barang</span>
              </div>
              <div className="flex justify-between font-extrabold text-xs text-black pt-0.5">
                <span>TOTAL AKHIR</span>
                <span>{formatRupiah(transaction.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-[10px] pt-1">
                <span>Metode Bayar</span>
                <span className="font-semibold">{transaction.paymentMethod || 'TUNAI'}</span>
              </div>
              <div className="flex justify-between text-[10px]">
                <span>Uang Diterima</span>
                <span>{formatRupiah(transaction.cashGiven || transaction.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-[10px] font-bold text-black">
                <span>Kembalian</span>
                <span>{formatRupiah(transaction.change || 0)}</span>
              </div>
            </div>

            {/* Barcode Simulasi & Catatan Kaki */}
            <div className="pt-3 text-center space-y-2">
              {/* Barcode visual monokrom sederhana */}
              <div className="flex items-center justify-center gap-[2px] h-6 overflow-hidden opacity-85 px-4">
                {[
                  3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 3, 1, 2, 1, 3,
                  4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 4, 2, 1, 3, 2, 1, 4, 1, 2, 3,
                ].map((w, i) => (
                  <div
                    key={i}
                    className="bg-black h-full"
                    style={{ width: `${w}px` }}
                  />
                ))}
              </div>
              <div className="text-[9px] tracking-widest text-slate-600">
                *{transaction.id}*
              </div>

              {/* Teks Footer Struk (Dapat diatur dari Settings) */}
              <p className="text-[10px] text-slate-700 whitespace-pre-line leading-tight px-2 italic">
                {settings.receiptFooter || 'Terima kasih atas kunjungan Anda!\nSimpan produk di freezer suhu -18°C.'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Tombol Aksi (Layar Only, Tidak Ikut Dicetak) */}
        <div className="no-print px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              icon={isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              onClick={handleCopyWhatsApp}
              title="Salin teks struk untuk dikirim via chat"
            >
              {isCopied ? 'Tersalin!' : 'Salin Teks'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Share2 className="w-4 h-4 text-emerald-600" />}
              onClick={handleShareWhatsApp}
              title="Buka WhatsApp dengan draft pesan struk"
            >
              Kirim WA
            </Button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Tutup
            </Button>
            <Button
              size="sm"
              icon={<Printer className="w-4 h-4" />}
              onClick={handlePrint}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              Cetak Struk Sekarang
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
export default ReceiptModal;
