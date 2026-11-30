const express = require('express');
const router = express.Router();

const {
  chatWithAI,
  generatePromoCaption,
  summarizeSalesReport,
  handleAiChat,
  handleGenerateCaption,
  handleSummarizeReport,
} = require('../controllers/aiController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validation');
const {
  chatSchema,
  generateCaptionSchema,
  summarizeReportSchema,
} = require('../validations/aiValidations');

/**
 * 1. Chat Asisten Konsultan Bisnis AI
 * POST /api/v1/ai/chat
 * Proteksi: Wajib Login & Khusus Owner
 */
router.post(
  '/chat',
  authenticate,
  authorize('OWNER'),
  validate(chatSchema),
  chatWithAI || handleAiChat
);

/**
 * 2. Generator Draf Caption Promosi Medsos
 * POST /api/v1/ai/generate-caption
 * Proteksi: Wajib Login (Bisa diakses Owner maupun Staff Kasir untuk katalog & promosi)
 */
router.post(
  '/generate-caption',
  authenticate,
  validate(generateCaptionSchema),
  generatePromoCaption || handleGenerateCaption
);

/**
 * 3. Ringkasan Eksekutif Laporan Penjualan
 * POST /api/v1/ai/summarize-report
 * Proteksi: Wajib Login & Khusus Owner
 */
router.post(
  '/summarize-report',
  authenticate,
  authorize('OWNER'),
  validate(summarizeReportSchema),
  summarizeSalesReport || handleSummarizeReport
);

module.exports = router;
