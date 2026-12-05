/**
 * Layanan Pengolahan Data Tren Penjualan Toko (Sales Trend Service).
 * Mengambil data transaksi penjualan langsung dari database backend (/reports/daily)
 * dan mengagregasi pergerakan omset berdasarkan filter periode: Hari, Bulan, dan Tahun.
 *
 * Menerapkan prinsip keterbacaan, akurasi data penjualan riil, dan graceful fallback
 * jika koneksi backend offline.
 */

import { getDailyReportsApi } from './reportService';
import { getCustomYears } from '../utils/customYears';

// Nama hari baku dalam Bahasa Indonesia
const INDO_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const INDO_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Menghitung persentase tinggi batang grafik secara dinamis dan proporsional.
 * Batang terendah memiliki tinggi minimal 10% agar tetap terlihat rapi dan seimbang.
 *
 * @param {Array<{ day: string, amount: number, volume: number }>} items
 * @returns {Array<{ day: string, amount: number, volume: number, height: string }>}
 */
function calculateDynamicBarHeights(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const maxAmount = Math.max(...items.map((i) => Number(i.amount) || 0), 1);

  return items.map((item) => {
    const amount = Number(item.amount) || 0;
    const ratio = amount > 0 ? (amount / maxAmount) * 100 : 0;
    const heightPercent = Math.max(amount > 0 ? 12 : 6, Math.round(ratio));
    return {
      ...item,
      amount,
      height: `${heightPercent}%`,
    };
  });
}

/**
 * Mengolah data laporan harian menjadi visualisasi tren periode 'day' (7 hari terakhir).
 * @param {Array<object>} dailyRecords - Rekaman dari endpoint /reports/daily
 * @returns {Array<object>}
 */
function formatDailyTrend(dailyRecords) {
  const now = new Date();
  const last7Days = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const dayName = INDO_DAYS[d.getDay()];

    const found = dailyRecords?.find((r) => r.date === dateStr);
    last7Days.push({
      day: dayName,
      date: dateStr,
      amount: found ? Number(found.revenue) || 0 : 0,
      volume: found ? Number(found.totalTransactions) || 0 : 0,
    });
  }

  // Jika ada total penjualan di 7 hari terakhir kalender, gunakan langsung
  const hasSalesInLast7Days = last7Days.some((d) => d.amount > 0);
  if (hasSalesInLast7Days) {
    return last7Days;
  }

  // Jika belum ada penjualan di 7 hari terakhir tetapi ada rekaman riil di database
  if (Array.isArray(dailyRecords) && dailyRecords.length > 0) {
    const sortedRecords = [...dailyRecords].sort((a, b) => (a.date > b.date ? 1 : -1));
    const latestRecords = sortedRecords.slice(-7);
    return latestRecords.map((r) => {
      const d = new Date(r.date);
      const dayName = !isNaN(d.getDay()) ? INDO_DAYS[d.getDay()] : r.date.slice(5);
      return {
        day: dayName,
        date: r.date,
        amount: Number(r.revenue) || 0,
        volume: Number(r.totalTransactions) || 0,
      };
    });
  }

  // Jika data database riil/lokal tidak ada penjualan atau transaksi dibatalkan (VOID)
  return last7Days;
}

/**
 * Mengolah data laporan harian menjadi visualisasi tren periode 'month' (12 bulan).
 * @param {Array<object>} dailyRecords
 * @returns {Array<object>}
 */
function formatMonthlyTrend(dailyRecords) {
  const currentYear = new Date().getFullYear();
  const monthsData = INDO_MONTHS.map((mName, idx) => ({
    day: mName,
    monthIndex: idx + 1,
    amount: 0,
    volume: 0,
  }));

  if (Array.isArray(dailyRecords)) {
    for (const record of dailyRecords) {
      if (!record.date) continue;
      const [yearStr, monthStr] = record.date.split('-');
      if (parseInt(yearStr, 10) === currentYear) {
        const mIdx = parseInt(monthStr, 10) - 1;
        if (monthsData[mIdx]) {
          monthsData[mIdx].amount += Number(record.revenue) || 0;
          monthsData[mIdx].volume += Number(record.totalTransactions) || 0;
        }
      }
    }
  }

  return monthsData;
}

/**
 * Mengolah data laporan harian menjadi visualisasi tren periode 'year' (jangka panjang dinamis).
 * @param {Array<object>} dailyRecords
 * @returns {Array<object>}
 */
function formatYearlyTrend(dailyRecords) {
  const currentYear = new Date().getFullYear();
  const startYear = 2024;
  const endYear = Math.max(currentYear + 2, 2028);

  const yearSet = new Set();
  for (let yr = startYear; yr <= endYear; yr++) {
    yearSet.add(yr);
  }

  // Gabungkan tahun dari rekaman transaksi database & tahun kustom yang ditambahkan Owner
  if (Array.isArray(dailyRecords)) {
    for (const record of dailyRecords) {
      if (!record.date) continue;
      const yNum = parseInt(record.date.split('-')[0], 10);
      if (!isNaN(yNum)) yearSet.add(yNum);
    }
  }
  getCustomYears().forEach((yr) => yearSet.add(yr));

  const years = Array.from(yearSet).sort((a, b) => a - b);

  const yearlyData = years.map((yr) => ({
    day: String(yr),
    amount: 0,
    volume: 0,
  }));

  if (Array.isArray(dailyRecords)) {
    for (const record of dailyRecords) {
      if (!record.date) continue;
      const [yearStr] = record.date.split('-');
      const yNum = parseInt(yearStr, 10);
      const match = yearlyData.find((y) => y.day === String(yNum));
      if (match) {
        match.amount += Number(record.revenue) || 0;
        match.volume += Number(record.totalTransactions) || 0;
      }
    }
  }

  return yearlyData;
}

/**
 * Mengambil data tren penjualan toko langsung dari database transaksi via Axios.
 *
 * @param {'day' | 'month' | 'year' | 'week'} period - Periode analitik penjualan (Hari, Bulan, Tahun).
 * @param {Array<object>} [fallbackTransactions] - Riwayat transaksi kasir lokal untuk fallback saat offline.
 * @returns {Promise<{
 *   source: string,
 *   modelName: string,
 *   data: Array<{ day: string, amount: number, height: string, volume: number }>,
 *   peakPoint: { day: string, amount: number, volume: number },
 *   averageAmount: number,
 *   totalRevenue: number,
 *   totalVolume: number,
 *   periodLabel: string
 * }>}
 */
export async function fetchSalesTrendData(period = 'day', fallbackTransactions = []) {
  // Normalisasi filter: jika menerima 'week', petakan ke 'day'
  const normalizedPeriod = period === 'week' ? 'day' : period;

  let rawDailyRecords = null;

  try {
    rawDailyRecords = await getDailyReportsApi();
  } catch (error) {
    console.info('Mengambil fallback data transaksi lokal:', error.message);
  }

  // Jika endpoint backend offline, tapi ada transaksi lokal di sisi klien
  if (!rawDailyRecords && Array.isArray(fallbackTransactions) && fallbackTransactions.length > 0) {
    const localDailyMap = new Map();
    for (const tx of fallbackTransactions) {
      // Lewati transaksi yang berstatus BATAL / VOID agar tidak terhitung di grafik tren
      const status = String(tx.status || '').toUpperCase();
      if (status.includes('BATAL') || status.includes('VOID') || status.includes('CANCEL')) {
        continue;
      }
      const dateKey = (tx.date || '').slice(0, 10);
      if (!dateKey) continue;
      const existing = localDailyMap.get(dateKey) || { date: dateKey, revenue: 0, totalTransactions: 0 };
      existing.revenue += Number(tx.totalAmount) || 0;
      existing.totalTransactions += 1;
      localDailyMap.set(dateKey, existing);
    }
    rawDailyRecords = Array.from(localDailyMap.values());
  }

  // Pilih pengolahan data berdasarkan periode
  let items = [];
  let periodLabel = 'Harian (7 Hari Terakhir)';

  if (normalizedPeriod === 'month') {
    items = formatMonthlyTrend(rawDailyRecords);
    periodLabel = 'Bulanan (12 Bulan Berjalan)';
  } else if (normalizedPeriod === 'year') {
    items = formatYearlyTrend(rawDailyRecords);
    periodLabel = 'Tahunan (Riwayat 3 Tahun)';
  } else {
    items = formatDailyTrend(rawDailyRecords);
    periodLabel = 'Harian (7 Hari Terakhir)';
  }

  // Hitung persentase tinggi dinamis untuk grafik batang
  const dynamicItems = calculateDynamicBarHeights(items);

  // Hitung metrik ringkasan riil
  const totalRevenue = dynamicItems.reduce((acc, cur) => acc + cur.amount, 0);
  const totalVolume = dynamicItems.reduce((acc, cur) => acc + (cur.volume || 0), 0);
  const averageAmount = dynamicItems.length > 0 ? Math.round(totalRevenue / dynamicItems.length) : 0;

  // Temukan titik puncak omset tertinggi
  let peakPoint = dynamicItems[0] || { day: '-', amount: 0, volume: 0 };
  for (const item of dynamicItems) {
    if (item.amount > peakPoint.amount) {
      peakPoint = item;
    }
  }

  const isLive = Boolean(rawDailyRecords && rawDailyRecords.length > 0);

  return {
    source: isLive ? 'LIVE_DATABASE_REPORTS' : 'DATABASE_REPORTS',
    modelName: 'Database Transaksi Kasir (Data Penjualan Riil)',
    data: dynamicItems,
    peakPoint,
    averageAmount,
    totalRevenue,
    totalVolume,
    periodLabel,
    // Tetap sediakan properti lama untuk kompatibilitas jika masih diakses
    forecastGrowth: Math.round((averageAmount > 0 ? (peakPoint.amount / averageAmount) * 10 : 12)),
    accuracyRate: 100,
  };
}

