/**
 * Modul utilitas untuk manajemen pengaturan printer struk thermal dan pembuatan format struk teks WhatsApp.
 * Pengaturan disimpan persisten di localStorage agar preferensi kasir (58mm/80mm, footer, auto-print)
 * tetap tersimpan saat peramban dimuat ulang.
 */

import { STORE_PROFILE } from '../data/mockData';
import { formatRupiah, formatTanggal } from './formatters';

export const CASHIER_SETTINGS_KEY = 'frozen_food_azizah_cashier_settings';

export const DEFAULT_CASHIER_SETTINGS = {
  paperWidth: '58mm', // Pilihan: '58mm' (printer mini/portable) atau '80mm' (printer meja kasir)
  autoPrintReceipt: true, // Otomatis membuka preview struk setelah pembayaran kasir tuntas
  soundAlert: true, // Efek suara konfirmasi transaksi
  receiptFooter: 'Terima kasih atas kunjungan Anda!\nSimpan produk di freezer suhu -18°C.',
};

/**
 * Mengambil pengaturan printer struk kasir dari localStorage dengan nilai default fallback.
 * @returns {typeof DEFAULT_CASHIER_SETTINGS} Objek preferensi cetak struk kasir.
 */
export function getReceiptSettings() {
  try {
    const raw = localStorage.getItem(CASHIER_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_CASHIER_SETTINGS, ...parsed };
    }
  } catch (error) {
    console.warn('Gagal membaca preferensi printer kasir:', error);
  }
  return DEFAULT_CASHIER_SETTINGS;
}

/**
 * Menyimpan pembaruan preferensi printer struk kasir ke localStorage.
 * @param {Partial<typeof DEFAULT_CASHIER_SETTINGS>} updates - Properti yang ingin diubah.
 * @returns {typeof DEFAULT_CASHIER_SETTINGS} Objek preferensi terbaru yang tersimpan.
 */
export function saveReceiptSettings(updates) {
  const current = getReceiptSettings();
  const merged = { ...current, ...updates };
  try {
    localStorage.setItem(CASHIER_SETTINGS_KEY, JSON.stringify(merged));
  } catch (error) {
    console.error('Gagal menyimpan preferensi printer kasir:', error);
  }
  return merged;
}

/**
 * Memformat transaksi kasir menjadi teks rapi untuk dibagikan via WhatsApp atau disalin ke papan klip.
 * Membantu UMKM melayani pesanan chat tanpa memerlukan printer fisik.
 * @param {object} transaction - Objek data transaksi kasir.
 * @param {object} [settings] - Pengaturan footer struk kasir opsional.
 * @returns {string} String teks struk berformat rapi dengan emoji dan markdown WhatsApp.
 */
export function formatReceiptWhatsAppText(transaction, settings = {}) {
  if (!transaction) return '';

  const divider = '--------------------------------';
  const itemsText = (transaction.items || [])
    .map((item) => {
      const itemSubtotal = item.subtotal || (item.price || 0) * (item.qty || 1);
      return `${item.name}\n  ${item.qty} x ${formatRupiah(item.price)} = ${formatRupiah(itemSubtotal)}`;
    })
    .join('\n');

  const footer = settings.receiptFooter || DEFAULT_CASHIER_SETTINGS.receiptFooter;

  return [
    `*${STORE_PROFILE.name.toUpperCase()}*`,
    `${STORE_PROFILE.address}`,
    `Telp/WA: ${STORE_PROFILE.phone}`,
    divider,
    `No. Struk : *${transaction.id}*`,
    `Waktu     : ${formatTanggal(transaction.date)}`,
    `Kasir     : ${transaction.cashierName || 'Kasir Toko'}`,
    `Status    : ${transaction.status || 'SUKSES'}`,
    divider,
    itemsText,
    divider,
    `*TOTAL BELANJA : ${formatRupiah(transaction.totalAmount)}*`,
    `Metode Bayar  : ${transaction.paymentMethod || 'TUNAI'}`,
    `Uang Diterima : ${formatRupiah(transaction.cashGiven || transaction.totalAmount)}`,
    `Kembalian     : ${formatRupiah(transaction.change || 0)}`,
    divider,
    footer,
  ].join('\n');
}

