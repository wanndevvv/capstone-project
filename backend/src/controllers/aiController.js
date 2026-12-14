const axios = require('axios');
const prisma = require('../config/db');
const { parseWitaDateBoundary } = require('../utils/timezone');

/**
 * Controller Pengelolaan Generative AI Service
 * Berperan sebagai API Gateway & Data Proxy antara Frontend dan Service Python FastAPI (Port 8000),
 * dilengkapi pencatatan log (ai_request_logs) dan fallback analitik data riil PostgreSQL bila FastAPI offline.
 */

const getGenAiServiceUrl = () =>
  (process.env.GEN_AI_SERVICE_URL || process.env.FASTAPI_AI_URL || 'http://localhost:8000').replace(/\/+$/, '');
const getInternalServiceKey = () =>
  process.env.INTERNAL_SERVICE_KEY || 'secret_internal_service_key_azizah_2026';

// Format angka ke mata uang Rupiah
function formatRupiah(num) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num || 0);
}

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
 * Fallback cerdas analisis internal toko dari data aktual database PostgreSQL Neon
 */
async function generateSmartFallbackChat(message) {
  const lowStockProducts = await prisma.product.findMany({
    where: {
      stock: { lte: 10 },
      isActive: true,
    },
    select: {
      name: true,
      stock: true,
      minStock: true,
      price: true,
    },
    take: 5,
  });

  const recentTx = await prisma.transaction.findMany({
    where: { status: 'COMPLETED' },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: {
      items: true,
    },
  });

  const totalRecentRevenue = recentTx.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
  const qrisCount = recentTx.filter((t) => t.paymentMethod === 'QRIS' || t.paymentMethod === 'TRANSFER').length;
  const cashCount = recentTx.filter((t) => t.paymentMethod === 'CASH').length;

  const lowerQuery = message.toLowerCase();

  if (lowerQuery.includes('stok') || lowerQuery.includes('restok')) {
    if (lowStockProducts.length > 0) {
      const productListStr = lowStockProducts
        .map((p) => `• **${p.name}**: Sisa stok **${p.stock} unit** (Batas aman: ${p.minStock || 5} unit)`)
        .join('\n');

      return `Berdasarkan pengecekan inventaris toko terkini, terdapat produk yang stoknya menipis dan perlu segera dipesan:\n\n${productListStr}\n\n💡 *Saran*: Segera hubungi distributor sebelum akhir pekan untuk mengantisipasi lonjakan permintaan pelanggan.`;
    }
    return 'Kabar baik! Seluruh persediaan produk frozen food di toko Anda saat ini berada dalam level aman di atas ambang batas minimum stok.';
  }

  if (lowerQuery.includes('penjualan') || lowerQuery.includes('omset') || lowerQuery.includes('omzet')) {
    return `Berdasarkan rekap transaksi kasir terkini:\n\n• **Total Omset Sampel**: ${formatRupiah(totalRecentRevenue)} dari ${recentTx.length} pesanan kasir terakhir.\n• **Metode Bayar**: ${cashCount} transaksi Tunai dan ${qrisCount} transaksi Digital (QRIS/Transfer).\n• **Rata-rata Keranjang Belanja**: ${formatRupiah(recentTx.length > 0 ? Math.round(totalRecentRevenue / recentTx.length) : 0)}.\n\nPerforma kasir menunjukkan tren stabil. Pastikan stok produk olahan nugget dan sosis selalu siap di freezer depan.`;
  }

  if (lowerQuery.includes('promosi') || lowerQuery.includes('promo') || lowerQuery.includes('bundling')) {
    return `Berikut rekomendasi strategi promosi akhir pekan untuk Toko Frozen Food Azizah:\n\n1. **Paket Hemat Sarapan**: Bundling *Nugget Ayam + Sosis Sapi* dengan potongan harga Rp 5.000.\n2. **Promo Sore Santai**: Diskon 5% untuk produk dimsum & kentang goreng pada pukul 16:00 - 18:30 WIB.\n3. **Medsos Promo**: Gunakan generator caption promosi di katalog produk untuk update status WhatsApp story secara berkala.`;
  }

  return `Halo Ibu Ratna Wati! Saya asisten pintar Toko Frozen Food Azizah Lupak Dalam. Saat ini toko Anda aktif melayani pelanggan dengan sistem kasir POS, stok terintegrasi, dan laporan penjualan digital. Anda dapat menanyakan tentang status stok kritis, tren penjualan hari ini, atau ide promo produk!`;
}

/**
 * 1. Chat dengan AI Business Assistant (Konsultan Toko Azizah)
 * POST /api/v1/ai/chat
 * Akses: Khusus OWNER
 */
const chatWithAI = async (req, res, next) => {
  const startTime = Date.now();
  const { message, history = [], model_key = 'gemini-main' } = req.body;
  const user = req.user;

  try {
    // Siapkan header untuk diteruskan ke Service FastAPI
    const forwardHeaders = {
      'Content-Type': 'application/json',
      'x-service-key': getInternalServiceKey(),
    };
    if (req.headers.authorization) {
      forwardHeaders['Authorization'] = req.headers.authorization;
    }

    let answer = null;
    let model = 'gemini-3.6-flash';
    let resModelKey = model_key;
    let latencyMs = 0;
    let inputTokens = 120;
    let outputTokens = 80;
    let toolsUsed = [];
    let sqlFailed = false;

    const callFastApiChat = async (selectedModelKey) => {
      return axios.post(
        `${getGenAiServiceUrl()}/chat`,
        {
          message,
          history,
          model_key: selectedModelKey || undefined,
        },
        {
          headers: forwardHeaders,
          timeout: 35000, // Timeout 35 detik untuk mendukung multi-step SQL tool calling
        }
      );
    };

    // 1. Coba hubungi Service FastAPI Python (otomatis coba model alternatif bila kena rate limit 429/503)
    try {
      let aiResponse;
      try {
        aiResponse = await callFastApiChat(model_key);
      } catch (primaryErr) {
        const statusCode = primaryErr.response?.status;
        if ((statusCode === 429 || statusCode === 503) && model_key !== 'gemini-alt') {
          console.warn(`⚠️ Model ${model_key} terkena limit (${statusCode}), mencoba fallback ke gemini-alt...`);
          aiResponse = await callFastApiChat('gemini-alt');
        } else {
          throw primaryErr;
        }
      }

      if (aiResponse.data && aiResponse.data.answer) {
        answer = aiResponse.data.answer;
        model = aiResponse.data.model || model;
        resModelKey = aiResponse.data.model_key || resModelKey;
        latencyMs = aiResponse.data.latency_ms || Date.now() - startTime;
        inputTokens = aiResponse.data.input_tokens || inputTokens;
        outputTokens = aiResponse.data.output_tokens || outputTokens;
        toolsUsed = Array.isArray(aiResponse.data.tools_used) ? aiResponse.data.tools_used : [];
        sqlFailed = Boolean(aiResponse.data.sql_failed);
      }
    } catch (fastApiErr) {
      console.warn('⚠️ Service FastAPI offline/gagal, menggunakan analisis data riil database:', fastApiErr.message);
    }

    // 2. Jika Service AI eksternal offline, gunakan fallback data analitik internal
    if (!answer) {
      answer = await generateSmartFallbackChat(message);
      model = 'internal-analytics-engine';
      latencyMs = Date.now() - startTime;
    }

    // Catat log pemakaian ke tabel ai_request_logs
    await logAiRequest({
      userId: user?.id,
      feature: 'BUSINESS_CONSULTANT',
      promptSummary: message,
      model,
      inputTokens,
      outputTokens,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        answer,
        model,
        model_key: resModelKey,
        latency_ms: latencyMs,
        tools_used: toolsUsed,
        sql_failed: sqlFailed,
        tokens: {
          inputTokens,
          outputTokens,
        },
      },
    });
  } catch (error) {
    console.error('❌ Error pada chatWithAI:', error.message);

    await logAiRequest({
      userId: user?.id,
      feature: 'BUSINESS_CONSULTANT',
      promptSummary: message,
      model: 'gemini-3.6-flash',
      status: 'FAILED',
    });

    next(error);
  }
};

/**
 * 2. Generator Draf Caption Promosi Medsos & Deskripsi Produk
 * POST /api/v1/ai/generate-caption
 * Akses: OWNER & STAFF
 */
const generatePromoCaption = async (req, res, next) => {
  const { productId, tone = 'antusias', promoDetail } = req.body;
  const user = req.user;

  try {
    // 1. Ambil data produk riil dari database PostgreSQL
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: true,
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: `Produk dengan ID ${productId} tidak ditemukan`,
        },
      });
    }

    const priceFormatted = formatRupiah(product.price);
    const categoryName = product.category?.name || 'Makanan Beku';
    let caption = null;
    let hashtags = [];
    let model = 'gemini-3.6-flash';

    // 2. Coba minta generasi ke FastAPI
    try {
      const forwardHeaders = {
        'Content-Type': 'application/json',
        'x-service-key': getInternalServiceKey(),
      };
      if (req.headers.authorization) {
        forwardHeaders['Authorization'] = req.headers.authorization;
      }

      const prompt = `Tolong buatkan draf caption promosi media sosial (WhatsApp Story & Instagram) untuk produk Toko Frozen Food Azizah berikut ini:
- Nama Produk: ${product.name}
- Kategori: ${categoryName}
- Harga Jual: ${priceFormatted}
- Sisa Stok Toko: ${product.stock} unit
- Deskripsi Asli: ${product.description || 'Produk makanan beku pilihan higienis dan halal'}
- Nada / Gaya Bahasa: ${tone} (santai/ramah, profesional, atau antusias)
${promoDetail ? `- Detail Promo Tambahan: ${promoDetail}` : ''}

Format output:
1. Tulis langsung teks caption yang menarik, sertakan call-to-action (CTA) untuk mampir ke toko atau memesan via WhatsApp.
2. Di bagian akhir, sertakan beberapa hashtag relevan yang diawali tanda pagar (#).`;

      const aiResponse = await axios.post(
        `${getGenAiServiceUrl()}/chat`,
        {
          message: prompt,
          history: [],
        },
        {
          headers: forwardHeaders,
          timeout: 15000,
        }
      );

      if (aiResponse.data && aiResponse.data.answer) {
        caption = aiResponse.data.answer;
        model = aiResponse.data.model || model;
      }
    } catch (fastApiErr) {
      console.warn('⚠️ FastAPI caption offline, menggunakan template generator:', fastApiErr.message);
    }

    // 3. Fallback cerdas berbasis template jika FastAPI offline
    if (!caption) {
      if (tone === 'santai') {
        caption = `Hai bund! Bingung mau siapin camilan apa buat keluarga? Tenang, ada ${product.name} di Toko Frozen Food Azizah! Praktis tinggal goreng, rasanya dijamin nagih. Harganya terjangkau banget cuma ${priceFormatted}.\n\n${promoDetail ? `Spesial: ${promoDetail}\n\n` : ''}Yuk mampir ke gerai kami di Lupak Dalam atau order langsung sekarang ya!`;
      } else if (tone === 'profesional') {
        caption = `Toko Frozen Food Azizah menghadirkan ${product.name} berkualitas premium. Dijamin higienis, halal, dan tersimpan dalam suhu pendingin optimal untuk menjaga kesegaran rasa. Dapatkan dengan harga ${priceFormatted}.\n\n${promoDetail ? `Catatan Penawaran: ${promoDetail}\n\n` : ''}Toko Frozen Food Azizah - Pilihan Makanan Beku Terpercaya di Kapuas Kuala. Hubungi kontak resmi kami untuk pemesanan grosir maupun eceran.`;
      } else {
        caption = `🔥 PROMO SPESIAL HARI INI DI TOKO AZIZAH! 🔥\n\nBikin stok freezer makin lengkap dengan ${product.name}! Rasa lezat, higienis, dan pastinya hemat cuma ${priceFormatted} aja! 🤤👍\n\n${promoDetail ? `🎉 ${promoDetail}\n\n` : ''}Jangan sampai kehabisan ya bund! Yuk amankan stok camilan favorit sekarang juga sebelum kehabisan! 🛒❄️`;
      }
      model = 'internal-template-generator';
    }

    const cleanCategoryTag = `#${categoryName.replace(/[^a-zA-Z0-9]/g, '')}`;
    const cleanProductNameTag = `#${product.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 18)}`;
    hashtags = [
      '#FrozenFoodAzizah',
      '#KulinerKapuas',
      '#FrozenFoodMurah',
      cleanCategoryTag,
      cleanProductNameTag,
    ].filter(Boolean);

    await logAiRequest({
      userId: user?.id,
      feature: 'PROMO_CAPTION',
      promptSummary: `Caption untuk produk: ${product.name} (Tone: ${tone})`,
      model,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        productId: product.id,
        productName: product.name,
        tone,
        caption,
        hashtags,
        model,
      },
    });
  } catch (error) {
    console.error('❌ Error pada generatePromoCaption:', error.message);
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
    const start = parseWitaDateBoundary(startDate, false);
    const end = parseWitaDateBoundary(endDate, true);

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

    const totalRevenue = transactions.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
    const totalTransactions = transactions.length;

    // Hitung produk paling banyak terjual dalam periode ini
    const productSalesMap = {};
    let qrisRevenue = 0;
    let cashRevenue = 0;

    transactions.forEach((tx) => {
      if (tx.paymentMethod === 'QRIS' || tx.paymentMethod === 'TRANSFER') {
        qrisRevenue += tx.totalAmount || 0;
      } else {
        cashRevenue += tx.totalAmount || 0;
      }

      (tx.items || []).forEach((item) => {
        if (!productSalesMap[item.productName]) {
          productSalesMap[item.productName] = { quantity: 0, subtotal: 0 };
        }
        productSalesMap[item.productName].quantity += item.quantity;
        productSalesMap[item.productName].subtotal += item.subtotal;
      });
    });

    const sortedProducts = Object.entries(productSalesMap)
      .map(([name, stat]) => ({ name, ...stat }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const topProductNames = sortedProducts.length > 0
      ? sortedProducts.map((p) => `${p.name} (${p.quantity} unit - ${formatRupiah(p.subtotal)})`).join(', ')
      : 'Semua produk bergerak merata';

    const digitalRatio = totalRevenue > 0 ? Math.round((qrisRevenue / totalRevenue) * 100) : 0;
    const periodLabel = `${startDate} s/d ${endDate}`;

    let executiveSummary = null;
    let model = 'gemini-3.6-flash';

    // 2. Coba minta analisis naratif cerdas ke FastAPI LLM
    try {
      const topProductsSummary = sortedProducts.length > 0
        ? sortedProducts.map((p, idx) => `${idx + 1}. ${p.name} (${p.quantity} unit, omset ${formatRupiah(p.subtotal)})`).join('\n')
        : 'Belum ada data produk terjual pada periode ini.';

      const prompt = `Kamu adalah Konsultan Bisnis Toko Frozen Food Azizah. Tolong buatkan ringkasan eksekutif laporan performa penjualan toko untuk periode ${periodLabel}.

Data Faktual Toko:
- Total Omset Kotor: ${formatRupiah(totalRevenue)}
- Total Transaksi Kasir Selesai: ${totalTransactions} transaksi
- Pembagian Metode Pembayaran: Tunai ${formatRupiah(cashRevenue)} (${100 - digitalRatio}%), Digital ${formatRupiah(qrisRevenue)} (${digitalRatio}%)
- Top Produk Terlaris:
${topProductsSummary}

Tolong susun dalam format bahasa Indonesia yang mudah dipahami Ibu Ratna Wati (Pemilik Usaha):
Berikan paragraf ringkasan eksekutif (Executive Summary) yang ramah dan solutif.`;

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
          timeout: 15000,
        }
      );

      if (aiResponse.data && aiResponse.data.answer) {
        executiveSummary = aiResponse.data.answer;
        model = aiResponse.data.model || model;
      }
    } catch (fastApiErr) {
      console.warn('⚠️ FastAPI summarize offline, menggunakan rule-based fallback:', fastApiErr.message);
    }

    // 3. Fallback cerdas analisis internal jika FastAPI offline
    if (!executiveSummary) {
      executiveSummary = totalTransactions > 0
        ? `Performa penjualan periode ${periodLabel} mencatatkan total perolehan omset sebesar ${formatRupiah(totalRevenue)} dari ${totalTransactions} transaksi berhasil. Porsi pembayaran digital mencapai ${digitalRatio}% dan transaksi tunai ${100 - digitalRatio}%. Produk terfavorit dipimpin oleh ${topProductNames}.`
        : `Pada periode ${periodLabel}, sistem belum mencatat transaksi selesai di buku kasir. Pastikan seluruh transaksi operasional selalu dicatat tepat waktu agar evaluasi bisnis lebih presisi.`;
      model = 'internal-analytics-engine';
    }

    const keyHighlights = [
      `Total akumulasi omset penjualan: ${formatRupiah(totalRevenue)} dengan ${totalTransactions} transaksi selesai.`,
      `Penyumbang omset utama: ${topProductNames}.`,
      `Distribusi metode pembayaran: Tunai ${formatRupiah(cashRevenue)} (${100 - digitalRatio}%) dan Digital ${formatRupiah(qrisRevenue)} (${digitalRatio}%).`,
    ];

    const actionRecommendations = [
      'Pertahankan stok cadangan ekstra untuk produk dengan volume penjualan tertinggi di akhir pekan.',
      digitalRatio < 40
        ? 'Tingkatkan edukasi promo pembayaran QRIS di meja kasir untuk meminimalkan penanganan uang kembalian receh.'
        : 'Metode pembayaran digital berjalan efektif, pastikan jaringan internet stabil saat jam sibuk.',
      'Lakukan peninjauan stok fisik (opname) rutin seminggu sekali untuk memastikan kesesuaian barang di freezer.',
    ];

    await logAiRequest({
      userId: user?.id,
      feature: 'REPORT_SUMMARY',
      promptSummary: `Ringkasan penjualan periode ${periodLabel}`,
      model,
      status: 'SUCCESS',
    });

    return res.status(200).json({
      success: true,
      data: {
        period: periodLabel,
        totalRevenue,
        totalTransactions,
        executiveSummary,
        keyHighlights,
        actionRecommendations,
      },
    });
  } catch (error) {
    console.error('❌ Error pada summarizeSalesReport:', error.message);
    next(error);
  }
};

module.exports = {
  chatWithAI,
  generatePromoCaption,
  summarizeSalesReport,
  handleAiChat: chatWithAI,
  handleGenerateCaption: generatePromoCaption,
  handleSummarizeReport: summarizeSalesReport,
};
