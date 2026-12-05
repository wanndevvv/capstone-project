const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const assert = require('assert');
const axios = require('axios');

const BASE_URL = process.env.SMOKE_BASE_URL || `http://localhost:${process.env.PORT || 3000}`;
const SERVICE_KEY = process.env.INTERNAL_SERVICE_KEY;
const OWNER_USERNAME = process.env.SMOKE_OWNER_USERNAME || 'ratna';
const OWNER_PASSWORD = process.env.SMOKE_OWNER_PASSWORD || 'owner123';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  validateStatus: () => true,
});

async function runSmokeTests() {
  console.log(`🚀 Memulai Smoke Test Backend pada ${BASE_URL}...\n`);

  // 1. Health Check
  const health = await api.get('/');
  assert.strictEqual(health.status, 200, 'GET / harus mengembalikan 200');
  console.log('✅ 1. GET / -> 200 OK');

  // 2. Public Endpoints
  const pubStore = await api.get('/api/v1/public/store');
  assert.strictEqual(pubStore.status, 200, 'GET /api/v1/public/store harus 200');

  const pubProducts = await api.get('/api/v1/public/products');
  assert.strictEqual(pubProducts.status, 200, 'GET /api/v1/public/products harus 200');
  assert.ok(Array.isArray(pubProducts.data?.data), 'Public products data harus array');
  console.log(`✅ 2. Public Store & Products -> 200 OK (${pubProducts.data.data.length} produk)`);

  // 3. Auth Protection Check (401 tanpa token)
  const unauthAnalytics = await api.get('/api/v1/analytics/insights');
  assert.strictEqual(unauthAnalytics.status, 401, 'GET /analytics/insights tanpa token harus 401');
  console.log('✅ 3. Proteksi Auth (401 Unauthorized) terverifikasi');

  // 4. Login Owner
  const loginRes = await api.post('/api/v1/auth/login', {
    username: OWNER_USERNAME,
    password: OWNER_PASSWORD,
  });
  assert.strictEqual(loginRes.status, 200, `Login owner (${OWNER_USERNAME}) harus 200`);
  const token = loginRes.data?.data?.token;
  assert.ok(token, 'JWT token harus tersedia setelah login');
  const authHeaders = { Authorization: `Bearer ${token}` };
  console.log('✅ 4. POST /api/v1/auth/login -> 200 OK');

  // 5. Products, Stock, Reports (Read-Only)
  const productsRes = await api.get('/api/v1/products', { headers: authHeaders });
  assert.strictEqual(productsRes.status, 200, 'GET /api/v1/products harus 200');

  const lowStockRes = await api.get('/api/v1/stock/low', { headers: authHeaders });
  assert.strictEqual(lowStockRes.status, 200, 'GET /api/v1/stock/low harus 200');

  const reportRes = await api.get('/api/v1/reports/summary', { headers: authHeaders });
  assert.strictEqual(reportRes.status, 200, 'GET /api/v1/reports/summary harus 200');
  console.log('✅ 5. Products, Low Stock & Reports Summary -> 200 OK');

  // 6. Analytics Read & Sync Validation (400 check tanpa mengotori DB)
  const analyticsHeaders = SERVICE_KEY ? { 'x-service-key': SERVICE_KEY } : authHeaders;

  const insightsRes = await api.get('/api/v1/analytics/insights', { headers: analyticsHeaders });
  assert.strictEqual(insightsRes.status, 200, 'GET /api/v1/analytics/insights harus 200');

  const trendsRes = await api.get('/api/v1/analytics/trends', { headers: analyticsHeaders });
  assert.strictEqual(trendsRes.status, 200, 'GET /api/v1/analytics/trends harus 200');

  const invalidSyncEmpty = await api.post(
    '/api/v1/analytics/insights/sync',
    { insights: [] },
    { headers: analyticsHeaders }
  );
  assert.strictEqual(invalidSyncEmpty.status, 400, 'POST /insights/sync array kosong harus 400');
  assert.strictEqual(invalidSyncEmpty.data?.error?.code, 'VALIDATION_ERROR');

  const invalidSyncUuid = await api.post(
    '/api/v1/analytics/insights/sync',
    {
      insights: [
        {
          productId: 'bukan-uuid',
          periodStart: '2026-11-01',
          periodEnd: '2026-11-30',
        },
      ],
    },
    { headers: analyticsHeaders }
  );
  assert.strictEqual(invalidSyncUuid.status, 400, 'POST /insights/sync UUID invalid harus 400');
  assert.strictEqual(invalidSyncUuid.data?.error?.code, 'VALIDATION_ERROR');
  console.log('✅ 6. Analytics Read & Sync Validation (200 & 400 VALIDATION_ERROR) terverifikasi');

  console.log('\n🎉 Seluruh Smoke Test Backend LULUS!');
}

runSmokeTests().catch((err) => {
  console.error('\n❌ Smoke Test GAGAL:', err.message);
  process.exit(1);
});
