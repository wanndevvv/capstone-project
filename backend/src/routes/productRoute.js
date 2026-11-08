const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const validate = require('../middlewares/validation');
const { authenticate, authorize } = require('../middlewares/auth');
const {
  createProductSchema,
  updateProductSchema,
} = require('../validations/productValidations');

/**
 * Route Publik & Staf: Ambil katalog produk
 */
router.get('/', getProducts);
router.get('/:id', getProductById);

/**
 * Route Khusus Owner: Tambah, edit, dan hapus produk
 */
router.post(
  '/',
  authenticate,
  authorize('OWNER'),
  validate(createProductSchema),
  createProduct
);

router.put(
  '/:id',
  authenticate,
  authorize('OWNER'),
  validate(updateProductSchema),
  updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorize('OWNER'),
  deleteProduct
);

module.exports = router;

