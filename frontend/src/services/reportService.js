/**
 * Layanan Integrasi Laporan Omset & Analisis Penjualan (reportService).
 * Menghubungkan dashboard laporan owner dengan endpoint backend Express
 * (/api/v1/reports/summary & /api/v1/reports/top-products).
 *
 * Menerapkan graceful degradation: jika backend offline, data dihitung otomatis
 * dari transaksi persisten lokal.
 */

import { apiClient } from './api';

/**
 * Mengambil ringkasan omset dan metrik penjualan dari backend.
 * @param {object} params - { startDate, endDate, cashierId }
 * @returns {Promise<object|null>}
 */
export async function getReportsSummaryApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/summary', { params });
    if (response.data && response.data.success && response.data.data) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint laporan backend offline / fallback lokal:', err.message);
  }
  return null;
}

/**
 * Mengambil daftar produk terlaris dari backend.
 * @param {object} params - { startDate, endDate, limit }
 * @returns {Promise<Array<object>|null>}
 */
export async function getTopProductsApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/top-products', { params });
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint top-products backend offline / fallback lokal:', err.message);
  }
  return null;
}

/**
 * Mengambil data agregasi pendapatan harian dari backend untuk visualisasi grafik tren.
 * @param {object} params - { startDate, endDate }
 * @returns {Promise<Array<object>|null>}
 */
export async function getDailyReportsApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/daily', { params });
    if (response.data && response.data.success && Array.isArray(response.data.data)) {
      return response.data.data;
    }
  } catch (err) {
    console.info('Endpoint reports/daily backend offline / fallback lokal:', err.message);
  }
  return null;
}

/**
 * Mengunduh rekaman transaksi penjualan langsung dari backend Express (/api/v1/reports/export).
 * @param {object} params - { startDate, endDate, format }
 * @returns {Promise<boolean>}
 */
export async function exportReportsApi(params = {}) {
  try {
    const response = await apiClient.get('/reports/export', {
      params: { ...params, format: params.format || 'csv' },
      responseType: 'blob',
    });
    if (response.data) {
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const dateStamp = new Date().toISOString().slice(0, 10);
      link.setAttribute('download', `laporan-transaksi-azizah-${dateStamp}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      return true;
    }
  } catch (err) {
    console.info('Gagal mengunduh ekspor laporan dari backend:', err.message);
  }
  return false;
}


