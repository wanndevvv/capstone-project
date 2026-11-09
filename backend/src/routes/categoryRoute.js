const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  createCategory,
} = require('../controllers/categoryController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const { createCategorySchema } = require('../validations/categoryValidations');

/**
 * Route Publik & Staf: Ambil daftar kategori produk
 */
router.get('/', getAllCategories);

/**
 * Route Mutasi: Tambah kategori produk baru (Terautentikasi)
 */
router.post('/', authenticate, validate(createCategorySchema), createCategory);

module.exports = router;
