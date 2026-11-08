const express = require('express');
const router = express.Router();
const {
  getCategories,
  createCategory,
} = require('../controllers/categoryController');
const { authenticate, authorize } = require('../middlewares/auth');

/**
 * Route Publik: Ambil daftar kategori produk
 */
router.get('/', getCategories);

/**
 * Route Khusus Owner: Tambah kategori produk baru
 */
router.post('/', authenticate, authorize('OWNER'), createCategory);

module.exports = router;

