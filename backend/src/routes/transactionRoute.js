const express = require('express');
const router = express.Router();
const {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  voidTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const validate = require('../middlewares/validation');
const { authenticate, authorize } = require('../middlewares/auth');
const {
  createTransactionSchema,
  voidTransactionSchema,
} = require('../validations/transactionValidations');

/**
 * Seluruh endpoint transaksi memerlukan autentikasi login (Bearer JWT)
 */
router.use(authenticate);

/**
 * 1. Simpan Transaksi Penjualan Kasir (POS)
 * Bisa diakses oleh STAFF maupun OWNER yang sedang bertugas
 */
router.post('/', validate(createTransactionSchema), createTransaction);

/**
 * 2. Ambil Daftar Riwayat Transaksi
 * STAFF hanya melihat miliknya sendiri, OWNER melihat semua
 */
router.get('/', getAllTransactions);

/**
 * 3. Ambil Detail Satu Transaksi
 */
router.get('/:id', getTransactionById);

/**
 * 4. Batalkan (Void) Transaksi
 * KHUSUS OWNER
 */
router.post('/:id/void', authorize('OWNER'), validate(voidTransactionSchema), voidTransaction);

/**
 * 5. Hapus Transaksi (Safe Void - Harmonisasi Tombol Delete Frontend)
 * Menjalankan pembatalan aman untuk menjaga integritas database
 */
router.delete('/:id', voidTransaction);

module.exports = router;
