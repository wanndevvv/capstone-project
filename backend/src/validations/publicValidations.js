const Joi = require('joi');

/**
 * Validasi pembaruan profil toko (Khusus Owner)
 * PUT /api/v1/public/store atau PUT /api/v1/profile
 */
const updateStoreProfileSchema = Joi.object({
  name: Joi.string().trim().max(120).optional().messages({
    'string.max': 'Nama toko maksimal 120 karakter',
  }),
  description: Joi.string().trim().allow('', null).optional(),
  address: Joi.string().trim().allow('', null).optional(),
  whatsapp: Joi.string().trim().max(25).allow('', null).optional().messages({
    'string.max': 'Nomor WhatsApp maksimal 25 karakter',
  }),
  openingHours: Joi.string().trim().max(100).allow('', null).optional().messages({
    'string.max': 'Jam operasional maksimal 100 karakter',
  }),
  instagramUrl: Joi.string().trim().allow('', null).optional(),
  logoUrl: Joi.string().trim().allow('', null).optional(),
});

/**
 * Validasi query pencarian produk katalog publik
 * GET /api/v1/public/products
 */
const publicProductsQuerySchema = Joi.object({
  search: Joi.string().trim().max(100).optional().allow(''),
  categoryId: Joi.string().guid({ version: ['uuidv4'] }).optional().allow(''),
  page: Joi.number().integer().min(1).default(1).optional(),
  limit: Joi.number().integer().min(1).max(100).default(20).optional(),
});

module.exports = {
  updateStoreProfileSchema,
  publicProductsQuerySchema,
};
