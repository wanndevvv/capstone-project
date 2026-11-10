const express = require('express');
const router = express.Router();
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const {
  createProductSchema,
  updateProductSchema,
} = require('../validations/productValidations');

/**
 * Route Publik & Staf: Ambil katalog produk
 */
router.get('/', getAllProducts);
router.get('/:id', getProductById);

/**
 * Endpoint Mutasi Produk (Khusus Staf / Owner yang terautentikasi)
 */
router.post('/', authenticate, validate(createProductSchema), createProduct);
router.put('/:id', authenticate, validate(updateProductSchema), updateProduct);
router.delete('/:id', authenticate, deleteProduct);

module.exports = router;
