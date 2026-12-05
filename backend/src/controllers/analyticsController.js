const prisma = require('../config/db');
const { buildWitaDateRangeFilter, getWitaDateParts } = require('../utils/timezone');

const INDO_DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

/**
 * Mengonversi record ProductInsight Prisma menjadi format respons JSON yang rapi.
 */
function formatInsightRecord(row) {
  return {
    id: row.id,
    productId: row.productId,
    productName: row.product?.name || null,
    category: row.product?.category?.name || null,
    currentStock: row.product?.stock ?? null,
    minStock: row.product?.minStock ?? null,
    price: row.product?.price ?? null,
    unit: row.product?.unit || null,
    periodStart: row.periodStart ? row.periodStart.toISOString().slice(0, 10) : null,
    periodEnd: row.periodEnd ? row.periodEnd.toISOString().slice(0, 10) : null,
    unitsSold: row.unitsSold,
    revenue: row.revenue,
    rankByUnits: row.rankByUnits,
    rankByRevenue: row.rankByRevenue,
    abcClass: row.abcClass,
    avgDailySales: row.avgDailySales !== null ? Number(row.avgDailySales) : null,
    avgDailySales14d: row.avgDailySales14d !== null ? Number(row.avgDailySales14d) : null,
    forecast7d: row.forecast7d,
    suggestedRestockQty: row.suggestedRestockQty,
    daysUntilStockout: row.daysUntilStockout,
    dataPoints: row.dataPoints,
    dataSourceType: row.dataSourceType,
    confidenceLevel: row.confidenceLevel,
    method: row.method,
    generatedAt: row.generatedAt,
  };
}

/**
 * 1. Hasil Analitik Terbaru per Produk (dari tabel product_insights)
 * GET /api/v1/analytics/insights
 * Akses: OWNER atau Internal Service (x-service-key)
 */
const getProductInsights = async (req, res, next) => {
  try {
    const { productId, abcClass, method, dataSourceType, limit = 100 } = req.query;
    const limitNum = Math.max(1, Math.min(200, parseInt(limit, 10) || 100));

    const where = {};
    if (productId) where.productId = productId;
    if (abcClass) where.abcClass = String(abcClass).toUpperCase();
    if (method) where.method = method;
    if (dataSourceType) where.dataSourceType = String(dataSourceType).toUpperCase();

    const rows = await prisma.productInsight.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            stock: true,
            minStock: true,
            unit: true,
            category: { select: { name: true } },
          },
        },
      },
      orderBy: [{ periodEnd: 'desc' }, { generatedAt: 'desc' }, { rankByUnits: 'asc' }],
    });

    // Ambil insight terbaru per productId (kecuali user filter method spesifik & mau semua)
    const latestByProduct = new Map();
    for (const row of rows) {
      if (!latestByProduct.has(row.productId)) {
        latestByProduct.set(row.productId, formatInsightRecord(row));
      }
    }

    const insights = Array.from(latestByProduct.values()).slice(0, limitNum);

    return res.status(200).json({
      success: true,
      data: insights,
      meta: {
        total: insights.length,
        timezone: 'Asia/Makassar',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. Saran Restok Produk (Gabungan product_insights + stok terkini products)
 * GET /api/v1/analytics/restock-suggestions
 * Akses: OWNER atau Internal Service (x-service-key)
 */
const getRestockSuggestions = async (req, res, next) => {
  try {
    const { onlyUrgent = 'false' } = req.query;
    const urgentOnly = String(onlyUrgent).toLowerCase() === 'true';

    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: { select: { name: true } },
        productInsights: {
          orderBy: [{ periodEnd: 'desc' }, { generatedAt: 'desc' }],
          take: 1,
        },
      },
      orderBy: { stock: 'asc' },
    });

    const suggestions = [];

    for (const p of products) {
      const latestInsight = p.productInsights[0] || null;
      const suggestedQty = latestInsight?.suggestedRestockQty ?? Math.max(0, (p.minStock || 0) * 2 - p.stock);
      const isBelowMin = p.stock <= (p.minStock || 0);
      const daysUntilStockout = latestInsight?.daysUntilStockout ?? null;

      if (urgentOnly && !isBelowMin && (daysUntilStockout === null || daysUntilStockout > 7)) {
        continue;
      }

      if (suggestedQty > 0 || isBelowMin) {
        suggestions.push({
          productId: p.id,
          productName: p.name,
          category: p.category?.name || null,
          currentStock: p.stock,
          minStock: p.minStock,
          unit: p.unit,
          isBelowMinStock: isBelowMin,
          suggestedRestockQty: suggestedQty,
          daysUntilStockout,
          forecast7d: latestInsight?.forecast7d ?? null,
          avgDailySales: latestInsight?.avgDailySales !== null && latestInsight?.avgDailySales !== undefined
            ? Number(latestInsight.avgDailySales)
            : null,
          confidenceLevel: latestInsight?.confidenceLevel ?? null,
          dataSourceType: latestInsight?.dataSourceType ?? null,
        });
      }
    }

    suggestions.sort((a, b) => {
      const da = a.daysUntilStockout ?? 9999;
      const db = b.daysUntilStockout ?? 9999;
      if (da !== db) return da - db;
      return (b.suggestedRestockQty || 0) - (a.suggestedRestockQty || 0);
    });

    return res.status(200).json({
      success: true,
      data: suggestions,
      meta: {
        total: suggestions.length,
        timezone: 'Asia/Makassar',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. Pola Hari & Jam Ramai Penjualan (WITA / Asia/Makassar)
 * GET /api/v1/analytics/trends
 * Akses: OWNER atau Internal Service (x-service-key)
 */
const getSalesTrends = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const where = { status: 'COMPLETED' };
    const dateRange = buildWitaDateRangeFilter(startDate, endDate);
    if (dateRange) {
      where.createdAt = dateRange;
    }

    const transactions = await prisma.transaction.findMany({
      where,
      select: {
        totalAmount: true,
        createdAt: true,
      },
    });

    const dayBuckets = INDO_DAYS_FULL.map((dayName, idx) => ({
      dayIndex: idx,
      dayName,
      totalTransactions: 0,
      totalRevenue: 0,
    }));

    const hourBuckets = Array.from({ length: 24 }, (_, hour) => ({
      hourWita: hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      totalTransactions: 0,
      totalRevenue: 0,
    }));

    for (const tx of transactions) {
      const { hour, dayOfWeek } = getWitaDateParts(tx.createdAt);
      const amount = Number(tx.totalAmount) || 0;

      if (dayBuckets[dayOfWeek]) {
        dayBuckets[dayOfWeek].totalTransactions += 1;
        dayBuckets[dayOfWeek].totalRevenue += amount;
      }
      if (hourBuckets[hour]) {
        hourBuckets[hour].totalTransactions += 1;
        hourBuckets[hour].totalRevenue += amount;
      }
    }

    const activeHours = hourBuckets.filter((h) => h.totalTransactions > 0);
    const peakDay = [...dayBuckets].sort((a, b) => b.totalTransactions - a.totalTransactions)[0] || null;
    const peakHour = [...hourBuckets].sort((a, b) => b.totalTransactions - a.totalTransactions)[0] || null;

    return res.status(200).json({
      success: true,
      data: {
        totalTransactions: transactions.length,
        peakDay: peakDay && peakDay.totalTransactions > 0 ? peakDay : null,
        peakHour: peakHour && peakHour.totalTransactions > 0 ? peakHour : null,
        byDayOfWeek: dayBuckets,
        byHourWita: activeHours,
      },
      meta: {
        timezone: 'Asia/Makassar',
        period: {
          startDate: startDate || null,
          endDate: endDate || null,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Sinkronisasi / Upsert Hasil Analitik Data Science ke tabel product_insights
 * POST /api/v1/analytics/insights/sync
 * Akses: OWNER atau Internal Service (x-service-key)
 */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const syncProductInsights = async (req, res, next) => {
  try {
    const items = Array.isArray(req.body?.insights) ? req.body.insights : [];

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Payload insights harus berupa array yang tidak kosong',
        },
      });
    }

    const parsedItems = [];
    const productIds = new Set();

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item || typeof item !== 'object') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}] harus berupa objek`,
          },
        });
      }

      if (!item.productId || !UUID_REGEX.test(String(item.productId))) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}].productId harus berupa UUID yang valid`,
          },
        });
      }

      if (!item.periodStart || !DATE_REGEX.test(String(item.periodStart))) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}].periodStart wajib berformat YYYY-MM-DD`,
          },
        });
      }

      if (!item.periodEnd || !DATE_REGEX.test(String(item.periodEnd))) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}].periodEnd wajib berformat YYYY-MM-DD`,
          },
        });
      }

      const periodStart = new Date(`${item.periodStart}T00:00:00.000Z`);
      const periodEnd = new Date(`${item.periodEnd}T00:00:00.000Z`);

      if (Number.isNaN(periodStart.getTime()) || Number.isNaN(periodEnd.getTime())) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}] memiliki tanggal periodStart atau periodEnd tidak valid`,
          },
        });
      }

      if (periodStart > periodEnd) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Item insights[${i}].periodStart tidak boleh lebih besar dari periodEnd`,
          },
        });
      }

      productIds.add(item.productId);
      parsedItems.push({ item, periodStart, periodEnd });
    }

    const existingProducts = await prisma.product.findMany({
      where: { id: { in: Array.from(productIds) } },
      select: { id: true },
    });
    const existingSet = new Set(existingProducts.map((p) => p.id));
    const missingIds = Array.from(productIds).filter((id) => !existingSet.has(id));

    if (missingIds.length > 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `productId tidak ditemukan di master produk: ${missingIds.join(', ')}`,
        },
      });
    }

    let upsertedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const { item, periodStart, periodEnd } of parsedItems) {
        const method = item.method || 'moving_average_7d';

        const payload = {
          unitsSold: item.unitsSold ?? null,
          revenue: item.revenue ?? null,
          rankByUnits: item.rankByUnits ?? null,
          rankByRevenue: item.rankByRevenue ?? null,
          abcClass: item.abcClass ?? null,
          avgDailySales: item.avgDailySales ?? null,
          avgDailySales14d: item.avgDailySales14d ?? null,
          forecast7d: item.forecast7d ?? null,
          suggestedRestockQty: item.suggestedRestockQty ?? null,
          daysUntilStockout: item.daysUntilStockout ?? null,
          dataPoints: item.dataPoints ?? null,
          dataSourceType: item.dataSourceType ?? null,
          confidenceLevel: item.confidenceLevel ?? null,
          generatedAt: new Date(),
        };

        await tx.productInsight.upsert({
          where: {
            productId_periodStart_periodEnd_method: {
              productId: item.productId,
              periodStart,
              periodEnd,
              method,
            },
          },
          update: payload,
          create: {
            productId: item.productId,
            periodStart,
            periodEnd,
            method,
            ...payload,
          },
        });
        upsertedCount += 1;
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        upsertedCount,
      },
      message: `${upsertedCount} baris product_insights berhasil disinkronkan`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProductInsights,
  getRestockSuggestions,
  getSalesTrends,
  syncProductInsights,
};
