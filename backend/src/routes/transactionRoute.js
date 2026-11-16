const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  voidTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');

// Middleware untuk menyertakan user jika token valid tanpa memblokir request
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret_key_default');
      req.user = decoded;
    } catch {
      // Lanjutkan tanpa user jika token tidak valid
    }
  }
  next();
};

/**
 * Endpoint Transaksi Penjualan Kasir POS:
 * Mendukung pencatatan transaksi baik dengan token kasir maupun saat mode kasir offline/lokal.
 */
router.post('/', optionalAuth, createTransaction);
router.get('/', optionalAuth, getAllTransactions);
router.get('/:id', optionalAuth, getTransactionById);
router.post('/:id/void', optionalAuth, voidTransaction);
router.delete('/:id', optionalAuth, deleteTransaction);

module.exports = router;

