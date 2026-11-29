/**
 * Helper Timezone Resmi Toko Frozen Food Azizah: WITA (Asia/Makassar, UTC+08:00).
 * Digunakan agar batas filter tanggal (startDate/endDate) dan agregasi harian/jam
 * konsisten antara Backend, SQL View Data Science, dan Chatbot AI.
 */

const STORE_TIMEZONE = 'Asia/Makassar';
const STORE_UTC_OFFSET = '+08:00';

/**
 * Mengubah string tanggal YYYY-MM-DD menjadi batas awal atau akhir hari dalam WITA (+08:00).
 * Jika string sudah menyertakan komponen waktu/offset, langsung dikonversi ke Date.
 *
 * @param {string} dateStr - Tanggal format YYYY-MM-DD
 * @param {boolean} isEndOfDay - true untuk 23:59:59.999+08:00, false untuk 00:00:00.000+08:00
 * @returns {Date}
 */
function parseWitaDateBoundary(dateStr, isEndOfDay = false) {
  const trimmed = String(dateStr).trim();
  if (trimmed.includes('T')) {
    return new Date(trimmed);
  }
  const suffix = isEndOfDay ? `T23:59:59.999${STORE_UTC_OFFSET}` : `T00:00:00.000${STORE_UTC_OFFSET}`;
  return new Date(`${trimmed}${suffix}`);
}

/**
 * Membangun filter Prisma createdAt (gte/lte) berbasis WITA (+08:00).
 *
 * @param {string} [startDate]
 * @param {string} [endDate]
 * @returns {object|undefined}
 */
function buildWitaDateRangeFilter(startDate, endDate) {
  if (!startDate && !endDate) return undefined;
  const range = {};
  if (startDate) {
    range.gte = parseWitaDateBoundary(startDate, false);
  }
  if (endDate) {
    range.lte = parseWitaDateBoundary(endDate, true);
  }
  return range;
}

/**
 * Mengubah Date menjadi string tanggal YYYY-MM-DD dalam zona waktu WITA (Asia/Makassar).
 *
 * @param {Date|string} date
 * @returns {string}
 */
function formatWitaDateKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: STORE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
}

/**
 * Mengambil jam (0-23) dan hari dalam minggu (0=Minggu .. 6=Sabtu) dalam zona waktu WITA.
 *
 * @param {Date|string} date
 * @returns {{ hour: number, dayOfWeek: number, dateKey: string }}
 */
function getWitaDateParts(date) {
  const d = new Date(date);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STORE_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
    weekday: 'short',
  }).formatToParts(d);

  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number(map.hour) % 24;
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    hour,
    dayOfWeek: weekdayMap[map.weekday] ?? 0,
    dateKey: `${map.year}-${map.month}-${map.day}`,
  };
}

module.exports = {
  STORE_TIMEZONE,
  STORE_UTC_OFFSET,
  parseWitaDateBoundary,
  buildWitaDateRangeFilter,
  formatWitaDateKey,
  getWitaDateParts,
};
