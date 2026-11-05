/**
 * Layanan Integrasi Model & Rekomendasi Tim Gen AI / Machine Learning.
 * Berfungsi untuk mengambil peringkat produk terlaris berbasis algoritma cerdas,
 * analisis sentimen transaksi, dan insight rekomendasi restok cerdas.
 *
 * NOTE UNTUK TIM GEN AI:
 * Ganti URL di bawah atau atur VITE_AI_API_URL di file .env saat API AI siap.
 */

const AI_API_URL = import.meta.env.VITE_AI_API_URL || '/api/ai/top-products';

// Fallback data simulasi rekomendasi AI
const MOCK_AI_TOP_PRODUCTS = [
  {
    id: 'prod-01',
    rank: 1,
    name: 'Kanzler Crispy Chicken Nugget',
    unit: 'pack 500gr',
    price: 48000,
    soldCount: 38,
    totalRevenue: 1824000,
    aiConfidence: '98.5%',
    aiInsight: 'Permintaan tertinggi dari segmen keluarga & sarapan praktis.',
    trendBadge: '🔥 Sangat Laris',
  },
  {
    id: 'prod-02',
    rank: 2,
    name: 'Kanzler Beef Wiener Sausage',
    unit: 'pack 500gr',
    price: 52000,
    soldCount: 31,
    totalRevenue: 1612000,
    aiConfidence: '95.2%',
    aiInsight: 'Frekuensi repeat order stabil pada akhir pekan.',
    trendBadge: '📈 Tren Naik',
  },
  {
    id: 'prod-03',
    rank: 3,
    name: 'Dimsum Ayam Udang Premium (Isi 10)',
    unit: 'pack isi 10 + saus',
    price: 35000,
    soldCount: 26,
    totalRevenue: 910000,
    aiConfidence: '92.8%',
    aiInsight: 'Paling sering dipesan bundling via WhatsApp gerai.',
    trendBadge: '⭐ Favorit Konsumen',
  },
  {
    id: 'prod-04',
    rank: 4,
    name: 'Bakso Sapi Urat Super Azizah (Isi 25)',
    unit: 'pack isi 25 pcs',
    price: 45000,
    soldCount: 22,
    totalRevenue: 990000,
    aiConfidence: '90.4%',
    aiInsight: 'Stok menipis, disarankan restok 20 pack dalam 3 hari ke depan.',
    trendBadge: '⚡ Saran Restok',
  },
];

/**
 * Mengambil daftar produk terlaris dan analisis dari Model AI.
 *
 * @returns {Promise<{
 *   source: string,
 *   engineName: string,
 *   products: typeof MOCK_AI_TOP_PRODUCTS,
 *   modelSummary: string
 * }>}
 */
export async function fetchAiTopProducts() {
  try {
    const response = await fetch(AI_API_URL, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        source: 'LIVE_GEN_AI_API',
        engineName: data.engineName || 'Gemini 1.5 Flash / Product Intelligence',
        products: data.products || MOCK_AI_TOP_PRODUCTS,
        modelSummary: data.summary || 'Analisis AI menunjukkan produk olahan nugget dan sosis memiliki kecepatan perputaran stok (velocity) tertinggi.',
      };
    }
  } catch {
    // Fallback mandiri
  }

  return {
    source: 'MOCK_GEN_AI_ENGINE',
    engineName: 'Gen AI Recommendation Engine (Capstone Model)',
    products: MOCK_AI_TOP_PRODUCTS,
    modelSummary: 'Analisis AI memprediksi permintaan frozen food varian nugget dan sosis meningkat 18% menjelang akhir pekan.',
  };
}

