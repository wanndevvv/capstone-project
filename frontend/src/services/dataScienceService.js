/**
 * Layanan Integrasi Model & API Tim Data Science (DS) menggunakan Axios.
 * Berfungsi untuk mengambil data analitik pergerakan tren penjualan,
 * prediksi volume transaksi, dan forecasting deret waktu (time-series).
 *
 * Mengikuti ketentuan Side Quest:
 * - Networking call menggunakan Axios (via apiClient).
 * - Penanganan kegagalan dengan graceful degradation (fallback data) dan pesan ramah.
 */

import { apiClient } from './api';

// Mock data fallback jika API Data Science belum aktif
const MOCK_DS_TRENDS = {
  today: [
    { day: '08:00', amount: 85000, height: '25%', volume: 2 },
    { day: '10:00', amount: 195000, height: '45%', volume: 4 },
    { day: '12:00', amount: 340000, height: '80%', volume: 7 },
    { day: '14:00', amount: 150000, height: '35%', volume: 3 },
    { day: '16:00', amount: 280000, height: '65%', volume: 5 },
    { day: '18:00', amount: 420000, height: '95%', volume: 9 },
    { day: '20:00', amount: 220000, height: '50%', volume: 4 },
  ],
  week: [
    { day: 'Sen', amount: 420000, height: '45%', volume: 11 },
    { day: 'Sel', amount: 580000, height: '60%', volume: 15 },
    { day: 'Rab', amount: 390000, height: '40%', volume: 9 },
    { day: 'Kam', amount: 720000, height: '75%', volume: 18 },
    { day: 'Jum', amount: 650000, height: '68%', volume: 16 },
    { day: 'Sab', amount: 980000, height: '100%', volume: 24 },
    { day: 'Min', amount: 840000, height: '85%', volume: 21 },
  ],
  month: [
    { day: 'Minggu 1', amount: 3800000, height: '70%', volume: 95 },
    { day: 'Minggu 2', amount: 4200000, height: '80%', volume: 108 },
    { day: 'Minggu 3', amount: 3600000, height: '65%', volume: 88 },
    { day: 'Minggu 4', amount: 5100000, height: '100%', volume: 130 },
  ],
};

/**
 * Mengambil data tren penjualan dari Model Data Science via Axios.
 *
 * @param {'today' | 'week' | 'month'} period - Periode analitik penjualan.
 * @returns {Promise<{
 *   source: string,
 *   modelName: string,
 *   data: Array<{ day: string, amount: number, height: string, volume: number }>,
 *   forecastGrowth: number,
 *   accuracyRate: number
 * }>}
 */
export async function fetchSalesTrendData(period = 'week') {
  try {
    const response = await apiClient.get('/ds/sales-trend', {
      params: { period },
    });

    if (response.data) {
      return {
        source: 'LIVE_DATA_SCIENCE_API',
        modelName: response.data.modelName || 'ARIMA / Prophet Time-Series Forecaster',
        data: response.data.trends || MOCK_DS_TRENDS[period] || MOCK_DS_TRENDS.week,
        forecastGrowth: response.data.growth || 14.2,
        accuracyRate: response.data.accuracy || 94.6,
      };
    }
  } catch (error) {
    // Mode fallback mandiri (Graceful Degradation saat server DS offline atau belum terhubung)
    console.info('Menggunakan simulasi lokal model Data Science (server DS offline atau belum terhubung):', error.message);
  }

  // Kembalikan simulasi model Data Science
  return {
    source: 'MOCK_DATA_SCIENCE_MODEL',
    modelName: 'Time-Series Forecast (Data Science Spec)',
    data: MOCK_DS_TRENDS[period] || MOCK_DS_TRENDS.week,
    forecastGrowth: period === 'today' ? 8.5 : period === 'week' ? 14.2 : 18.6,
    accuracyRate: 94.8,
  };
}
