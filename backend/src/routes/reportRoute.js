const express = require('express');
const router = express.Router();
const {
  getReportSummary,
  getTopProducts,
  getDailyReports,
  exportReports,
} = require('../controllers/reportController');
const { authenticate, authorize } = require('../middlewares/auth');

/**
 * Seluruh endpoint laporan diproteksi:
 * 1. Harus Login (Bearer JWT)
 * 2. Khusus Role OWNER
 */
router.use(authenticate, authorize('OWNER'));

/**
 * 1. Ringkasan Pendapatan dan Transaksi (Laporan Omset)
 */
router.get('/summary', getReportSummary);

/**
 * 2. Daftar Produk Terlaris
 */
router.get('/top-products', getTopProducts);

/**
 * 3. Grafik Tren Harian (Laporan Update)
 */
router.get('/daily', getDailyReports);

/**
 * 4. Ekspor Rekapitulasi Transaksi Penjualan (CSV / Excel)
 */
router.get('/export', exportReports);

module.exports = router;
