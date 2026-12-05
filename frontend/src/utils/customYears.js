/**
 * Utilitas pengelolaan tahun kustom (CRM) untuk filter Riwayat Transaksi dan grafik Tren Penjualan.
 * Memungkinkan Owner menambah tahun secara manual melalui antarmuka tanpa mengubah kode.
 */

const CUSTOM_YEARS_STORAGE_KEY = 'frozen_food_azizah_custom_years';

/**
 * Mengambil daftar tahun kustom yang ditambahkan manual oleh Owner.
 * @returns {Array<number>} Daftar tahun unik terurut menaik.
 */
export function getCustomYears() {
  try {
    const raw = localStorage.getItem(CUSTOM_YEARS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return Array.from(
          new Set(
            parsed
              .map((y) => parseInt(y, 10))
              .filter((y) => !isNaN(y) && y >= 2000 && y <= 2100)
          )
        ).sort((a, b) => a - b);
      }
    }
  } catch {
    // Abaikan jika gagal membaca localStorage
  }
  return [];
}

/**
 * Menambahkan tahun baru secara manual ke penyimpanan persisten lokal.
 * @param {number|string} yearInput - Tahun 4 digit (rentang 2000 - 2100).
 * @returns {Array<number>} Daftar tahun kustom terbaru.
 */
export function addCustomYear(yearInput) {
  const yearNum = parseInt(String(yearInput).trim(), 10);
  if (isNaN(yearNum) || yearNum < 2000 || yearNum > 2100) {
    throw new Error('Masukkan tahun yang valid (4 digit antara 2000 - 2100).');
  }

  const existing = getCustomYears();
  const updated = Array.from(new Set([...existing, yearNum])).sort((a, b) => a - b);

  try {
    localStorage.setItem(CUSTOM_YEARS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('custom_years_updated'));
  } catch {
    // Abaikan jika storage penuh
  }

  return updated;
}

/**
 * Menghapus tahun kustom tertentu dari penyimpanan persisten lokal.
 * @param {number|string} yearInput - Tahun yang akan dihapus.
 * @returns {Array<number>} Daftar tahun kustom terbaru.
 */
export function removeCustomYear(yearInput) {
  const yearNum = parseInt(String(yearInput).trim(), 10);
  const existing = getCustomYears();
  const updated = existing.filter((y) => y !== yearNum);

  try {
    localStorage.setItem(CUSTOM_YEARS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('custom_years_updated'));
  } catch {
    // Abaikan jika storage penuh
  }

  return updated;
}
