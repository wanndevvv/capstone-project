const express = require('express');
const router = express.Router();
const {
  getStoreProfile,
  updateStoreProfile,
  getPublicProducts,
  getPublicCategories,
} = require('../controllers/publicController');
const validate = require('../middlewares/validation');
const { authenticate, authorize } = require('../middlewares/auth');
const {
  updateStoreProfileSchema,
} = require('../validations/publicValidations');

/**
 * 1. Ambil data profil gerai usaha Frozen Food Azizah
 * Akses: Publik (Bebas tanpa login)
 */
router.get('/store', getStoreProfile);

/**
 * 2. Perbarui profil gerai usaha (Nama, Alamat, WhatsApp, Jam Buka, Medsos)
 * Akses: Khusus role OWNER
 */
router.put('/store', authenticate, authorize('OWNER'), validate(updateStoreProfileSchema), updateStoreProfile);

/**
 * 3. Ambil katalog produk etalase publik (Privasi: Kuantitas stok riil disembunyikan)
 * Akses: Publik (Bebas tanpa login)
 */
router.get('/products', getPublicProducts);

/**
 * 4. Ambil daftar kategori produk publik
 * Akses: Publik (Bebas tanpa login)
 */
router.get('/categories', getPublicCategories);

module.exports = router;
