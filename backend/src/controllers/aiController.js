const axios = require('axios');
const prisma = require('../config/db');

/**
 * Controller Pengelolaan Generative AI Service
 * Berperan sebagai API Gateway & Data Proxy antara Frontend dan Service Python FastAPI (Port 8000)
 */

const getGenAiServiceUrl = () => process.env.GEN_AI_SERVICE_URL || 'http://localhost:8000';
const getInternalServiceKey = () => process.env.INTERNAL_SERVICE_KEY || 'secret_internal_service_key_azizah_2026';

// Helper validator UUID v4
const isUuid = (str) => {
  return typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
};

// Helper mencatat log pemakaian AI ke tabel ai_request_logs
const logAiRequest = async ({ userId, feature, promptSummary, model, inputTokens, outputTokens, status }) => {
  try {
    const validUserId = isUuid(userId) ? userId : null;
    await prisma.aiRequestLog.create({
      data: {
        userId: validUserId,
        feature,
        promptSummary: promptSummary ? String(promptSummary).substring(0, 500) : null,
        model: model ? String(model).substring(0, 60) : 'gemini-3.6-flash',
        inputTokens: typeof inputTokens === 'number' ? inputTokens : null,
        outputTokens: typeof outputTokens === 'number' ? outputTokens : null,
        status: status || 'SUCCESS',
      },
    });
  } catch (err) {
    console.error('⚠️ Gagal mencatat log ke ai_request_logs:', err.message);
  }
};

/**
 * 1. Chat dengan AI Business Assistant (Konsultan Toko Azizah)
 * POST /api/v1/ai/chat
 * Akses: Khusus OWNER
 */
const chatWithAI = async (req, res, next) => {
  const { message, history = [], model_key } = req.body;
  const user = req.user;

  try {
    // Siapkan header untuk diteruskan ke Service FastAPI
    // Meneruskan Bearer token user dan x-service-key agar tool calling FastAPI ke Backend selalu valid
    const forwardHeaders = {
      'Content-Type': 'application/json',
      'x-service-key': getInternalServiceKey(),
    };

    if (req.headers.authorization) {
      forwardHeaders['Authorization'] = req.headers.authorization;
    }

    // Panggil Service FastAPI di Port 8000
    const aiResponse = await axios.post(
      `${getGenAiServiceUrl()}/chat`,
      {
        message,
        history,
        model_key: model_key || undefined,
      },
      {
        headers: forwardHeaders,
        timeout: 35000, // 35 detik batas waktu LLM
      }
    );

    const {
      answer,
      model,
      model_key: resModelKey,
      latency_ms,
      input_tokens,
      output_tokens,
    } = aiResponse.data;

    // Catat riwayat log ke database PostgreSQL
    await logAiRequest({
      userId: user?.id,
      feature: 'BUSINESS_CONSULTANT',
      promptSummary: message,
      model: model || 'gemini-3.6-flash',
      inputTokens: input_tokens,
      outputTokens: output_tokens,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        answer,
        model: model || 'gemini-3.6-flash',
        model_key: resModelKey || model_key || 'gemini-main',
        latency_ms: latency_ms || 0,
        tokens: {
          inputTokens: input_tokens || 0,
          outputTokens: output_tokens || 0,
        },
      },
    });
  } catch (error) {
    console.error('❌ Error pada chatWithAI:', error.message);

    // Catat status gagal ke ai_request_logs
    await logAiRequest({
      userId: user?.id,
      feature: 'BUSINESS_CONSULTANT',
      promptSummary: message,
      model: 'gemini-3.6-flash',
      status: 'FAILED',
    });

    if (error.code === 'ECONNREFUSED' || error.message.includes('timeout')) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: 'Layanan AI sedang mengalami gangguan jaringan atau belum aktif di port 8000. Silakan coba beberapa saat lagi.',
        },
      });
    }

    if (error.response) {
      return res.status(error.response.status).json({
        success: false,
        error: {
          code: 'AI_SERVICE_ERROR',
          message: error.response.data?.detail || error.response.data?.message || 'Permintaan ke model AI gagal diproses.',
        },
      });
    }

    next(error);
  }
};

/**
 * 2. Generator Draf Caption Promosi Medsos & Deskripsi Produk
 * POST /api/v1/ai/generate-caption
 * Akses: Khusus OWNER
 */
const generatePromoCaption = async (req, res, next) => {
  const { productId, tone = 'antusias', promoDetail } = req.body;
  const user = req.user;

  try {
    // 1. Ambil data produk riil dari database PostgreSQL
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: { name: true },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan di database toko',
        },
      });
    }

    // 2. Susun prompt terstruktur berbasis data aktual produk
    const formattedPrice = `Rp ${Number(product.price).toLocaleString('id-ID')}`;
    const categoryName = product.category?.name || 'Makanan Beku';
    
    const structuredPrompt = `Tolong buatkan draf caption promosi siap posting untuk media sosial dan WhatsApp Story Toko Frozen Food Azizah.

Data Produk:
- Nama Produk: ${product.name}
- Kategori: ${categoryName}
- Harga Jual: ${formattedPrice}
- Satuan: ${product.unit}
- Stok Tersedia: ${product.stock}
- Gaya Bahasa (Tone): ${tone}
${promoDetail ? `- Catatan Promo Khusus: ${promoDetail}` : ''}

Format respons yang wajib kamu berikan:
Berikan narasi caption yang menarik, persuasif, dan rapi dengan emoji F&B yang pas. Di bagian akhir, sertakan baris hashtag seperti: #FrozenFoodAzizah #NamaProduk #KulinerKapuas #PromoMakananBeku.`;

    // 3. Panggil Service FastAPI
    const forwardHeaders = {
      'Content-Type': 'application/json',
      'x-service-key': getInternalServiceKey(),
    };
    if (req.headers.authorization) {
      forwardHeaders['Authorization'] = req.headers.authorization;
    }

    const aiResponse = await axios.post(
      `${getGenAiServiceUrl()}/chat`,
      {
        message: structuredPrompt,
        history: [],
      },
      {
        headers: forwardHeaders,
        timeout: 35000,
      }
    );

    const rawAnswer = aiResponse.data.answer || '';

    // Ekstraksi hashtags dari jawaban
    const hashtagRegex = /#\w+/g;
    const matchedHashtags = rawAnswer.match(hashtagRegex) || [
      '#FrozenFoodAzizah',
      '#MakananBekuHalal',
      `#${product.name.replace(/[^a-zA-Z0-9]/g, '')}`,
      '#KulinerKapuas',
    ];

    // Bersihkan caption dari blok hashtag berulang di akhir jika diinginkan
    const captionClean = rawAnswer.trim();

    // Catat log
    await logAiRequest({
      userId: user?.id,
      feature: 'PROMO_CAPTION',
      promptSummary: `Promo caption untuk ${product.name} (Tone: ${tone})`,
      model: aiResponse.data.model || 'gemini-3.6-flash',
      inputTokens: aiResponse.data.input_tokens,
      outputTokens: aiResponse.data.output_tokens,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        productId: product.id,
        productName: product.name,
        price: product.price,
        caption: captionClean,
        hashtags: Array.from(new Set(matchedHashtags)),
      },
    });
  } catch (error) {
    console.error('❌ Error pada generatePromoCaption:', error.message);

    await logAiRequest({
      userId: user?.id,
      feature: 'PROMO_CAPTION',
      promptSummary: `Gagal generate promo caption productId: ${productId}`,
      model: 'gemini-3.6-flash',
      status: 'FAILED',
    });

    if (error.code === 'ECONNREFUSED' || error.message.includes('timeout')) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: 'Layanan AI sedang offline atau tidak dapat dihubungi di port 8000.',
        },
      });
    }

    next(error);
  }
};

/**
 * 3. Ringkasan Eksekutif Laporan Penjualan (Bahasa Sehari-hari)
 * POST /api/v1/ai/summarize-report
 * Akses: Khusus OWNER
 */
const summarizeSalesReport = async (req, res, next) => {
  const { startDate, endDate } = req.body;
  const user = req.user;

  try {
    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T23:59:59.999Z`);

    // 1. Ambil agregasi data penjualan aktual dari database
    const transactions = await prisma.transaction.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: start,
          lte: end,
        },
      },
      include: {
        items: true,
      },
    });

    const totalTransactions = transactions.length;
    const totalRevenue = transactions.reduce((sum, tx) => sum + (tx.totalAmount || 0), 0);
    const avgRevenue = totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;

    // Hitung produk terlaris dalam periode
    const productSalesMap = {};
    const paymentMap = {};

    transactions.forEach((tx) => {
      paymentMap[tx.paymentMethod] = (paymentMap[tx.paymentMethod] || 0) + 1;
      (tx.items || []).forEach((item) => {
        if (!productSalesMap[item.productName]) {
          productSalesMap[item.productName] = { quantity: 0, subtotal: 0 };
        }
        productSalesMap[item.productName].quantity += item.quantity;
        productSalesMap[item.productName].subtotal += item.subtotal;
      });
    });

    const topProducts = Object.entries(productSalesMap)
      .map(([name, stat]) => ({ name, ...stat }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const topProductsSummary = topProducts.length > 0
      ? topProducts.map((p, idx) => `${idx + 1}. ${p.name} (${p.quantity} unit, omset Rp ${p.subtotal.toLocaleString('id-ID')})`).join('\n')
      : 'Belum ada data produk terjual pada periode ini.';

    // 2. Susun prompt untuk LLM merangkum data dingin menjadi evaluasi bisnis ramah UMKM
    const prompt = `Kamu adalah Konsultan Bisnis Toko Frozen Food Azizah. Tolong buatkan ringkasan eksekutif laporan performa penjualan toko untuk periode ${startDate} s/d ${endDate}.

Data Faktual Toko:
- Total Omset Kotor: Rp ${totalRevenue.toLocaleString('id-ID')}
- Total Transaksi Kasir Selesai: ${totalTransactions} transaksi
- Rata-rata Nilai Belanja per Transaksi: Rp ${avgRevenue.toLocaleString('id-ID')}
- Pembagian Metode Pembayaran: ${JSON.stringify(paymentMap)}
- Top 5 Produk Terlaris:
${topProductsSummary}

Tolong susun dalam format bahasa Indonesia yang mudah dipahami Ibu Ratna Wati (Pemilik Usaha):
1. Paragraf Ringkasan Eksekutif (Executive Summary).
2. Tiga Poin Sorotan Utama (Key Highlights).
3. Dua Rekomendasi Aksi Praktis (Action Recommendations) untuk stok dan penjualan minggu berikutnya.`;

    // 3. Panggil Service FastAPI
    const forwardHeaders = {
      'Content-Type': 'application/json',
      'x-service-key': getInternalServiceKey(),
    };
    if (req.headers.authorization) {
      forwardHeaders['Authorization'] = req.headers.authorization;
    }

    const aiResponse = await axios.post(
      `${getGenAiServiceUrl()}/chat`,
      {
        message: prompt,
        history: [],
      },
      {
        headers: forwardHeaders,
        timeout: 35000,
      }
    );

    const rawNarrative = aiResponse.data.answer || '';

    // Catat log
    await logAiRequest({
      userId: user?.id,
      feature: 'REPORT_SUMMARY',
      promptSummary: `Laporan penjualan periode ${startDate} - ${endDate}`,
      model: aiResponse.data.model || 'gemini-3.6-flash',
      inputTokens: aiResponse.data.input_tokens,
      outputTokens: aiResponse.data.output_tokens,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        period: `${startDate} s/d ${endDate}`,
        totalRevenue,
        totalTransactions,
        executiveSummary: rawNarrative,
        keyHighlights: topProducts.map((p) => `Produk laris: ${p.name} terjual ${p.quantity} pcs`),
        actionRecommendations: [
          'Pertahankan ketersediaan stok untuk produk terlaris di atas batas minimum.',
          'Gunakan metode pembayaran QRIS/Transfer untuk mempermudah rekapitulasi harian kasir.',
        ],
      },
    });
  } catch (error) {
    console.error('❌ Error pada summarizeSalesReport:', error.message);

    await logAiRequest({
      userId: user?.id,
      feature: 'REPORT_SUMMARY',
      promptSummary: `Gagal summarize report periode ${startDate} - ${endDate}`,
      model: 'gemini-3.6-flash',
      status: 'FAILED',
    });

    if (error.code === 'ECONNREFUSED' || error.message.includes('timeout')) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'AI_SERVICE_UNAVAILABLE',
          message: 'Layanan AI sedang offline atau tidak dapat dihubungi di port 8000.',
        },
      });
    }

    next(error);
  }
};

module.exports = {
  chatWithAI,
  generatePromoCaption,
  summarizeSalesReport,
};
