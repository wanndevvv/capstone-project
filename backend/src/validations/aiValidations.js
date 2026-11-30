const Joi = require('joi');

/**
 * Validasi payload untuk Chat dengan Asisten Bisnis AI
 * POST /api/v1/ai/chat
 */
const chatSchema = Joi.object({
  message: Joi.string()
    .trim()
    .min(1)
    .max(2000)
    .required()
    .messages({
      'string.base': 'Pesan harus berupa teks',
      'string.empty': 'Pesan (message) wajib diisi',
      'any.required': 'Pesan (message) wajib diisi',
      'string.max': 'Pesan tidak boleh melebihi 2000 karakter',
    }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required().messages({
          'any.only': 'Role percakapan harus user atau assistant',
          'any.required': 'Role percakapan wajib ditentukan',
        }),
        content: Joi.string().trim().max(3000).required().messages({
          'string.empty': 'Isi pesan riwayat tidak boleh kosong',
          'any.required': 'Konten pesan riwayat wajib diisi',
        }),
      })
    )
    .optional()
    .default([]),
  model_key: Joi.string()
    .trim()
    .max(50)
    .optional()
    .default('gemini-main')
    .messages({
      'string.base': 'Model key harus berupa teks',
    }),
});

/**
 * Validasi payload untuk Generator Caption Promosi Medsos
 * POST /api/v1/ai/generate-caption
 */
const generateCaptionSchema = Joi.object({
  productId: Joi.string()
    .uuid()
    .required()
    .messages({
      'string.empty': 'Product ID wajib diisi',
      'string.guid': 'Format Product ID harus berupa UUID yang valid',
      'any.required': 'Product ID wajib diisi',
    }),
  tone: Joi.string()
    .valid('santai', 'profesional', 'antusias')
    .default('antusias')
    .optional()
    .messages({
      'any.only': 'Tone gaya bahasa harus salah satu dari: santai, profesional, antusias',
    }),
  promoDetail: Joi.string()
    .trim()
    .max(500)
    .allow('', null)
    .optional()
    .messages({
      'string.base': 'promoDetail harus berupa teks',
    }),
});

/**
 * Validasi payload untuk Ringkasan Eksekutif Penjualan
 * POST /api/v1/ai/summarize-report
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
