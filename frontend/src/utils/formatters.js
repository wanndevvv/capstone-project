/**
 * Modul utilitas pemformatan angka, tanggal, dan status untuk Frozen Food Azizah.
 */

/**
 * Memformat angka nominal menjadi representasi mata uang Rupiah standar.
 * @param {number|string} amount - Nilai nominal integer rupiah.
 * @returns {string} String berformat 'Rp 25.000'.
 */
export function formatRupiah(amount) {
  const numericValue = typeof amount === 'number' ? amount : Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numericValue);
}

/**
 * Memformat string tanggal ISO menjadi waktu lokal Indonesia (WITA / GMT+8).
 * @param {string|Date} date - Objek tanggal atau string tanggal ISO.
 * @param {boolean} [includeTime=true] - Menentukan apakah waktu jam:menit ditampilkan.
 * @returns {string} String waktu terformat (contoh: '31 Okt 2026, 14:30 WITA').
 */
export function formatTanggal(date, includeTime = true) {
  if (!date) return '-';

  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '-';

  const options = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Makassar', // Format WITA sesuai PRD
  };

  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }

  const formatted = new Intl.DateTimeFormat('id-ID', options).format(d);
  return includeTime ? `${formatted} WITA` : formatted;
}

/**
 * Menentukan status dan kelas warna badge berdasarkan sisa stok produk.
 * @param {number} stock - Jumlah stok produk yang tersedia.
 * @param {number} [minStock=5] - Ambang batas minimum stok sebelum dinyatakan menipis.
 * @returns {{ label: string, variant: 'success' | 'warning' | 'danger' }} Status teks dan varian badge.
 */
export function getStockStatus(stock, minStock = 5) {
  const numStock = Number(stock) || 0;

  if (numStock <= 0) {
    return { label: 'Habis', variant: 'danger' };
  }

  if (numStock <= minStock) {
    return { label: 'Stok Menipis', variant: 'warning' };
  }

  return { label: 'Tersedia', variant: 'success' };
}

