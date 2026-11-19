const Joi = require('joi');

/**
 * Validasi penambahan stok produk (Restok masuk)
 * POST /api/v1/stock/restock
 */
const restockSchema = Joi.object({
  productId: Joi.string()
    .guid({ version: ['uuidv4'] })
    .required()
    .messages({
      'string.empty': 'Product ID tidak boleh kosong',
      'string.guid': 'Product ID harus berupa UUID yang valid',
      'any.required': 'Product ID wajib disertakan',
    }),
  quantity: Joi.number()
    .integer()
    .min(1)
    .required()
    .messages({
      'number.base': 'Jumlah restok (quantity) harus berupa angka',
      'number.min': 'Jumlah restok minimal 1 unit',
      'any.required': 'Jumlah restok (quantity) wajib diisi',
    }),
  purchasePrice: Joi.number()
    .integer()
    .min(0)
    .optional()
    .allow(null)
    .messages({
      'number.base': 'Harga beli harus berupa angka',
      'number.min': 'Harga beli tidak boleh negatif',
    }),
  note: Joi.string()
    .trim()
    .max(255)
    .optional()
    .allow('', null)
    .messages({
      'string.max': 'Catatan maksimal 255 karakter',
    }),
});

/**
 * Validasi penyesuaian stok opname / koreksi manual
 * POST /api/v1/stock/adjust
 */
const adjustStockSchema = Joi.object({
  productId: Joi.string()
    .guid({ version: ['uuidv4'] })
    .required()
    .messages({
      'string.empty': 'Product ID tidak boleh kosong',
      'string.guid': 'Product ID harus berupa UUID yang valid',
      'any.required': 'Product ID wajib disertakan',
    }),
  actualStock: Joi.number()
    .integer()
    .min(0)
    .required()
    .messages({
      'number.base': 'Jumlah stok fisik aktual harus berupa angka',
      'number.min': 'Jumlah stok fisik tidak boleh bernilai negatif',
      'any.required': 'Jumlah stok fisik aktual (actualStock) wajib diisi',
    }),
  reason: Joi.string()
    .trim()
    .min(3)
    .max(255)
    .required()
    .messages({
      'string.empty': 'Alasan penyesuaian stok tidak boleh kosong',
      'string.min': 'Alasan penyesuaian minimal 3 karakter',
      'string.max': 'Alasan penyesuaian maksimal 255 karakter',
      'any.required': 'Alasan penyesuaian stok (reason) wajib disertakan',
    }),
});

module.exports = {
  restockSchema,
  adjustStockSchema,
};
