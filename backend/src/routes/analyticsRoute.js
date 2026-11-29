const express = require('express');
const router = express.Router();
const {
  getProductInsights,
  getRestockSuggestions,
  getSalesTrends,
  syncProductInsights,
} = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middlewares/auth');

/**
 * Seluruh endpoint analitik diproteksi:
 * 1. Wajib Login (Bearer JWT Owner) atau Internal Service (header x-service-key)
 * 2. Khusus Role OWNER (x-service-key otomatis diberi role OWNER oleh middleware auth)
 */
router.use(authenticate, authorize('OWNER'));

router.get('/insights', getProductInsights);
router.get('/restock-suggestions', getRestockSuggestions);
router.get('/trends', getSalesTrends);
router.post('/insights/sync', syncProductInsights);

module.exports = router;
