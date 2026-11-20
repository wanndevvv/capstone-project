const Joi = require('joi');

/**
 * Validasi payload untuk Chat dengan Asisten Bisnis AI
 * POST /api/v1/ai/chat
 */
const chatSchema = Joi.object({
  message: Joi.string()
    .trim()
    .min(1)
    .required()
    .messages({
      'string.base': 'Pesan harus berupa teks',
      'string.empty': 'Pesan (message) tidak boleh kosong',
      'any.required': 'Pesan (message) wajib diisi',
    }),
  history: Joi.array()
    .items(
      Joi.object({
        role: Joi.string().valid('user', 'assistant').required().messages({
          'any.only': 'Role percakapan harus user atau assistant',
          'any.required': 'Role percakapan wajib ditentukan',
        }),
        content: Joi.string().required().messages({
          'string.empty': 'Isi pesan riwayat tidak boleh kosong',
          'any.required': 'Konten pesan riwayat wajib diisi',
        }),
      })
    )
    .optional()
    .messages({
      'array.base': 'History harus berupa array dari pesan riwayat',
    }),
  model_key: Joi.string()
    .trim()
    .optional()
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
    .guid({ version: ['uuidv4'] })
    .required()
    .messages({
      'string.guid': 'productId harus berupa format UUID v4 yang valid',
      'string.empty': 'productId tidak boleh kosong',
      'any.required': 'productId wajib diisi',
    }),
  tone: Joi.string()
    .valid('santai', 'profesional', 'antusias')
    .default('antusias')
    .optional()
    .messages({
      'any.only': 'Tone gaya bahasa harus salah satu dari: santai, profesional, antusias',
    }),
  promoDetail: Joi.string()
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
    .isoDate()
    .required()
    .messages({
      'string.isoDate': 'Format startDate harus berupa tanggal ISO valid (YYYY-MM-DD)',
      'any.required': 'startDate wajib diisi',
    }),
  endDate: Joi.string()
    .isoDate()
    .required()
    .messages({
      'string.isoDate': 'Format endDate harus berupa tanggal ISO valid (YYYY-MM-DD)',
      'any.required': 'endDate wajib diisi',
    }),
});

module.exports = {
  chatSchema,
  generateCaptionSchema,
  summarizeReportSchema,
};
