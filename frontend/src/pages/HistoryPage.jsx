import React, { useState } from 'react';
import { MOCK_TRANSACTIONS } from '../data/mockData';
import { formatRupiah, formatTanggal } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { Receipt, Calendar, ChevronRight, Printer } from 'lucide-react';

/**
 * Halaman Riwayat Transaksi Penjualan Frozen Food Azizah.
 * Menyediakan audit rekaman kasir dan rincian struk belanja.
 */
export function HistoryPage() {
  const [selectedTrx, setSelectedTrx] = useState(null);

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Riwayat Transaksi</h1>
          <p className="text-xs text-slate-500">
            Daftar transaksi kasir yang tercatat hari ini dan sebelumnya
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="neutral">Waktu Indonesia Tengah (WITA)</Badge>
        </div>
      </div>

      {/* Daftar Kartu Transaksi */}
      <div className="space-y-3">
        {MOCK_TRANSACTIONS.map((trx) => (
          <Card
            key={trx.id}
            isInteractive
            onClick={() => setSelectedTrx(trx)}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                <Receipt className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-900">{trx.id}</span>
                  <Badge variant={trx.paymentMethod === 'QRIS' ? 'info' : 'success'}>
                    {trx.paymentMethod}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatTanggal(trx.date)}
                  </span>
                  <span>•</span>
                  <span>Kasir: {trx.cashierName}</span>
                </div>
                <p className="text-xs text-slate-600">
                  {trx.items.map((i) => `${i.name} (${i.qty})`).join(', ')}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <div className="text-right">
                <div className="text-base font-bold text-slate-900">
                  {formatRupiah(trx.totalAmount)}
                </div>
                <span className="text-[11px] text-emerald-600 font-semibold">
                  {trx.status}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </div>
          </Card>
        ))}
      </div>

      {/* Modal Detail Struk Transaksi */}
      <Modal
        isOpen={Boolean(selectedTrx)}
        onClose={() => setSelectedTrx(null)}
        title="Rincian Struk Transaksi"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button
              variant="outline"
              size="sm"
              icon={<Printer className="w-4 h-4" />}
              onClick={() => alert('Fitur cetak struk Bluetooth / PDF akan aktif di branch POS.')}
            >
              Cetak Struk
            </Button>
            <Button size="sm" onClick={() => setSelectedTrx(null)}>
              Tutup
            </Button>
          </div>
        }
      >
        {selectedTrx && (
          <div className="space-y-4 text-xs">
            <div className="text-center pb-3 border-b border-dashed border-slate-200">
              <h4 className="font-bold text-slate-900 text-sm">FROZEN FOOD AZIZAH</h4>
              <p className="text-slate-500">Bontang Baru, Kota Bontang, Kaltim</p>
              <div className="mt-2 font-mono text-[11px] text-slate-600">
                {selectedTrx.id} • {formatTanggal(selectedTrx.date)}
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-semibold text-slate-700">Rincian Item:</div>
              <div className="divide-y divide-slate-100">
                {selectedTrx.items.map((item, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between">
                    <div>
                      <div className="font-medium text-slate-800">{item.name}</div>
                      <div className="text-slate-400 text-[11px]">
                        {item.qty} × {formatRupiah(item.price)}
                      </div>
                    </div>
                    <div className="font-semibold text-slate-900">
                      {formatRupiah(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-dashed border-slate-200 space-y-1.5">
              <div className="flex justify-between font-bold text-slate-900 text-sm">
                <span>Total:</span>
                <span>{formatRupiah(selectedTrx.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Metode Pembayaran:</span>
                <span className="font-semibold">{selectedTrx.paymentMethod}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Nominal Diterima:</span>
                <span>{formatRupiah(selectedTrx.cashGiven)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Kembalian:</span>
                <span>{formatRupiah(selectedTrx.change)}</span>
              </div>
            </div>

            <div className="pt-2 text-center text-slate-400 text-[11px]">
              Kasir: {selectedTrx.cashierName} • Terima kasih atas kunjungan Anda!
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
