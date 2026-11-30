const express = require('express');
const router = express.Router();
const {
  restock,
  adjustStock,
  getStockMovements,
  getLowStockProducts,
} = require('../controllers/stockController');
const validate = require('../middlewares/validation');
const { authenticate, authorize } = require('../middlewares/auth');
const {
  restockSchema,
  adjustStockSchema,
} = require('../validations/stockValidations');

/**
 * Seluruh endpoint stok memerlukan autentikasi login (Bearer JWT)
 */
router.use(authenticate);

/**
 * 1. Tambah stok produk (Restok barang masuk)
 * Bisa diakses oleh STAFF maupun OWNER
 */
router.post('/restock', validate(restockSchema), restock);

/**
 * 2. Koreksi stok fisik manual (Opname)
 * Khusus role OWNER
 */
router.post('/adjust', authorize('OWNER'), validate(adjustStockSchema), adjustStock);

/**
 * 3. Riwayat pergerakan stok (Buku Besar Mutasi Stok)
 */
router.get('/movements', getStockMovements);

/**
 * 4. Daftar produk dengan stok menipis (di bawah batas minimum)
 */
router.get('/low', getLowStockProducts);

module.exports = router;
