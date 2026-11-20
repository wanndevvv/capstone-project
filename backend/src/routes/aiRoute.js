const express = require('express');
const router = express.Router();

const {
  chatWithAI,
  generatePromoCaption,
  summarizeSalesReport,
} = require('../controllers/aiController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validation');
const {
  chatSchema,
  generateCaptionSchema,
  summarizeReportSchema,
} = require('../validations/aiValidations');

/**
 * Seluruh endpoint Generative AI diproteksi:
 * 1. Harus Login (Bearer JWT)
 * 2. Khusus Role OWNER (Ibu Ratna Wati) sesuai PRD Bab 16.6
 */
router.use(authenticate, authorize('OWNER'));

/**
 * 1. Chat Asisten Konsultan Bisnis AI (Multi-turn Tool Calling)
 * POST /api/v1/ai/chat
 */
router.post('/chat', validate(chatSchema), chatWithAI);

/**
 * 2. Generator Draf Caption Promosi Medsos & Deskripsi Produk
 * POST /api/v1/ai/generate-caption
 */
router.post('/generate-caption', validate(generateCaptionSchema), generatePromoCaption);

/**
 * 3. Ringkasan Eksekutif Laporan Penjualan (Bahasa Sehari-hari)
 * POST /api/v1/ai/summarize-report
 */
router.post('/summarize-report', validate(summarizeReportSchema), summarizeSalesReport);

module.exports = router;
