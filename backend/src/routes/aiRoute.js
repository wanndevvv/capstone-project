const express = require('express');
const router = express.Router();
const {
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
 * 1. Endpoint Chat AI Asisten Bisnis Toko
 * POST /api/v1/ai/chat
 * Proteksi: Wajib Login & Khusus Owner
 */
router.post('/chat', authenticate, authorize('OWNER'), validate(chatSchema), handleAiChat);

/**
 * 2. Endpoint Generator Caption Promosi Medsos
 * POST /api/v1/ai/generate-caption
 * Proteksi: Wajib Login (Owner / Staff)
 */
router.post(
  '/generate-caption',
  authenticate,
  validate(generateCaptionSchema),
  handleGenerateCaption
);

/**
 * 3. Endpoint Ringkasan Eksekutif Laporan Penjualan
 * POST /api/v1/ai/summarize-report
 * Proteksi: Wajib Login & Khusus Owner
 */
router.post(
  '/summarize-report',
  authenticate,
  authorize('OWNER'),
  validate(summarizeReportSchema),
  handleSummarizeReport
);

module.exports = router;
