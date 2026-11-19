const Joi = require('joi');

/**
 * Validasi query parameter untuk Laporan Omset / Summary
 * GET /api/v1/reports/summary
 */
const reportSummaryQuerySchema = Joi.object({
  startDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format startDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  endDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format endDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  cashierId: Joi.string()
    .guid({ version: ['uuidv4'] })
    .optional()
    .messages({
      'string.guid': 'cashierId harus berupa UUID yang valid',
    }),
});

/**
 * Validasi query parameter untuk Laporan Top Produk
 * GET /api/v1/reports/top-products
 */
const topProductsQuerySchema = Joi.object({
  startDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format startDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  endDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format endDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(5)
    .optional()
    .messages({
      'number.base': 'Limit harus berupa angka',
      'number.min': 'Limit minimal 1',
      'number.max': 'Limit maksimal 100',
    }),
});

/**
 * Validasi query parameter untuk Laporan Tren Harian
 * GET /api/v1/reports/daily
 */
const dailyReportsQuerySchema = Joi.object({
  startDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format startDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  endDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format endDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
});

/**
 * Validasi query parameter untuk Ekspor Laporan
 * GET /api/v1/reports/export
 */
const exportReportsQuerySchema = Joi.object({
  startDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format startDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  endDate: Joi.string()
    .isoDate()
    .optional()
    .messages({
      'string.isoDate': 'Format endDate harus berupa format tanggal ISO valid (YYYY-MM-DD)',
    }),
  format: Joi.string()
    .valid('csv', 'xlsx')
    .default('csv')
    .optional(),
});

module.exports = {
  reportSummaryQuerySchema,
  topProductsQuerySchema,
  dailyReportsQuerySchema,
  exportReportsQuerySchema,
};
