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

// semua endpoint produk memerlukan autentikasi
router.use(authenticate);

// rute operasi produk
router.get('/', getAllProducts);
router.post('/', validate(createProductSchema), createProduct);
router.get('/:id', getProductById);
router.put('/:id', validate(updateProductSchema), updateProduct);
router.delete('/:id', deleteProduct);

module.exports = router;
