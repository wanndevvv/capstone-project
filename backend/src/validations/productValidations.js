const Joi = require('joi');

// validasi buat produk baru
const createProductSchema = Joi.object({
  name: Joi.string().max(120).required().messages({
    'string.empty': 'Nama produk tidak boleh kosong',
    'any.required': 'Nama produk wajib diisi',
  }),
  categoryId: Joi.string().uuid().allow(null, '').optional(),
  description: Joi.string().allow(null, '').optional(),
  imageUrl: Joi.string().uri().allow(null, '').optional(),
  price: Joi.number().integer().min(0).required().messages({
    'number.base': 'Harga produk harus berupa angka',
    'any.required': 'Harga produk wajib diisi',
  }),
  stock: Joi.number().integer().min(0).optional(),
  minStock: Joi.number().integer().min(0).optional(),
  unit: Joi.string().max(20).optional(),
});

// validasi update produk
const updateProductSchema = Joi.object({
  name: Joi.string().max(120).optional(),
  categoryId: Joi.string().uuid().allow(null, '').optional(),
  description: Joi.string().allow(null, '').optional(),
  imageUrl: Joi.string().uri().allow(null, '').optional(),
  price: Joi.number().integer().min(0).optional(),
  stock: Joi.number().integer().min(0).optional(),
  minStock: Joi.number().integer().min(0).optional(),
  unit: Joi.string().max(20).optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
};
