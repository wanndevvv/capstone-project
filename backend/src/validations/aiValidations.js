const Joi = require('joi');

/**
 * Validasi untuk endpoint Chat AI Asisten Bisnis Toko (/ai/chat).
 */
const chatSchema = Joi.object({
  message: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Pesan (message) wajib diisi',
    'any.required': 'Pesan (message) wajib diisi',
    'string.max': 'Pesan tidak boleh melebihi 2000 karakter',
  }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required(),
        content: Joi.string().trim().max(3000).required(),
      })
    )
    .optional()
    .default([]),
  model_key: Joi.string().trim().max(50).optional().default('gemini-main'),
});

/**
 * Validasi untuk endpoint Generator Caption Promosi Medsos (/ai/generate-caption).
 */
const generateCaptionSchema = Joi.object({
  productId: Joi.string().uuid().required().messages({
    'string.empty': 'Product ID wajib diisi',
    'string.guid': 'Format Product ID harus berupa UUID yang valid',
    'any.required': 'Product ID wajib diisi',
  }),
  tone: Joi.string().valid('santai', 'profesional', 'antusias').optional().default('antusias'),
  promoDetail: Joi.string().trim().max(500).allow('', null).optional(),
});

/**
 * Validasi untuk endpoint Ringkasan Eksekutif Laporan Penjualan (/ai/summarize-report).
 */
const summarizeReportSchema = Joi.object({
  startDate: Joi.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .messages({
      'string.pattern.base': 'startDate harus berformat YYYY-MM-DD',
      'any.required': 'startDate wajib diisi',
    }),
  endDate: Joi.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .required()
    .messages({
      'string.pattern.base': 'endDate harus berformat YYYY-MM-DD',
      'any.required': 'endDate wajib diisi',
    }),
});

module.exports = {
  chatSchema,
  generateCaptionSchema,
  summarizeReportSchema,
};
