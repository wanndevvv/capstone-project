const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const { createCategorySchema } = require('../validations/categoryValidations');

/**
 * Route Publik & Staf: Ambil daftar kategori produk
 */
router.get('/', getAllCategories);
router.get('/:id', getCategoryById);

/**
 * Route Mutasi: Tambah, update, dan hapus kategori produk
 */
router.post('/', authenticate, validate(createCategorySchema), createCategory);
router.put('/:id', authenticate, validate(createCategorySchema), updateCategory);
router.delete('/:id', authenticate, deleteCategory);

module.exports = router;
