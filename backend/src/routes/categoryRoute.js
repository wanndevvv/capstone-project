const express = require('express');
const router = express.Router();
const {
  getAllCategories,
  createCategory,
} = require('../controllers/categoryController');
const validate = require('../middlewares/validation');
const { authenticate } = require('../middlewares/auth');
const { createCategorySchema } = require('../validations/categoryValidations');

// semua endpoint kategori memerlukan autentikasi
router.use(authenticate);

// rute operasi kategori
router.get('/', getAllCategories);
router.post('/', validate(createCategorySchema), createCategory);

module.exports = router;
