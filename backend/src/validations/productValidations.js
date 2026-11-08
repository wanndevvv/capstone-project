const Joi = require('joi');

/**
 * Skema validasi pembuatan produk baru.
 * Sesuai dengan spesifikasi openapi.yaml dan schema.prisma.
 */
const createProductSchema = Joi.object({
  name: Joi.string().trim().max(120).required().messages({
    'string.empty': 'Nama produk tidak boleh kosong',
    'any.required': 'Nama produk wajib diisi',
  }),
  categoryId: Joi.string().uuid().allow(null, '').optional().messages({
    'string.guid': 'Format ID kategori tidak valid (harus UUID)',
  }),
  category: Joi.string().allow(null, '').optional(),
  description: Joi.string().allow('', null).optional(),
  imageUrl: Joi.string().allow('', null).optional(),
  image: Joi.string().allow('', null).optional(),
  price: Joi.number().integer().min(0).required().messages({
    'number.base': 'Harga produk harus berupa angka',
    'number.min': 'Harga produk tidak boleh negatif',
    'any.required': 'Harga produk wajib diisi',
  }),
  stock: Joi.number().integer().min(0).default(0).optional(),
  minStock: Joi.number().integer().min(0).default(5).optional(),
  unit: Joi.string().trim().max(20).default('pcs').optional(),
  isActive: Joi.boolean().default(true).optional(),
});

/**
 * Skema validasi pembaruan produk.
 */
const updateProductSchema = Joi.object({
  name: Joi.string().trim().max(120).optional(),
  categoryId: Joi.string().uuid().allow(null, '').optional(),
  category: Joi.string().allow(null, '').optional(),
  description: Joi.string().allow('', null).optional(),
  imageUrl: Joi.string().allow('', null).optional(),
  image: Joi.string().allow('', null).optional(),
  price: Joi.number().integer().min(0).optional(),
  stock: Joi.number().integer().min(0).optional(),
  minStock: Joi.number().integer().min(0).optional(),
  unit: Joi.string().trim().max(20).optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
};

