const express = require('express');
const router = express.Router();
const {
  getReportsSummary,
  getTopProducts,
} = require('../controllers/reportController');
const { authenticate } = require('../middlewares/auth');

/**
 * Route Laporan Penjualan & Bisnis (Khusus Owner).
 * Mendukung request autentikasi fleksibel (dengan token JWT jika login).
 */
router.get('/summary', (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
}, getReportsSummary);

router.get('/top-products', (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticate(req, res, next);
  }
  next();
}, getTopProducts);

module.exports = router;

