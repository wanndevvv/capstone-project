const prisma = require('../config/db');

/**
 * Controller Laporan Pendapatan & Bisnis Toko Frozen Food Azizah.
 * Menyediakan agregasi data penjualan, omset per metode pembayaran,
 * dan daftar produk terlaris sesuai spesifikasi OpenAPI (/api/v1/reports).
 */

/**
 * Mengambil ringkasan omset dan transaksi kasir (Laporan Omset).
 * Sesuai openapi.yaml: GET /api/v1/reports/summary
 */
const getReportsSummary = async (req, res, next) => {
  try {
    const { startDate, endDate, cashierId } = req.query;

    const where = {
      status: 'COMPLETED',
    };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        where.createdAt.lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    if (cashierId) {
      where.cashierId = cashierId;
    }

    const transactions = await prisma.transaction.findMany({
      where,
      select: {
        id: true,
        totalAmount: true,
        paymentMethod: true,
        createdAt: true,
      },
    });

    const totalTransactions = transactions.length;
    let totalRevenue = 0;
    const byPaymentMethod = {
      CASH: 0,
      TRANSFER: 0,
      QRIS: 0,
    };

    for (const trx of transactions) {
      const amount = Number(trx.totalAmount) || 0;
      totalRevenue += amount;
      const method = String(trx.paymentMethod || 'CASH').toUpperCase();
      if (byPaymentMethod[method] !== undefined) {
        byPaymentMethod[method] += amount;
      } else {
        byPaymentMethod[method] = amount;
      }
    }

    const averagePerTransaction =
      totalTransactions > 0 ? Math.round(totalRevenue / totalTransactions) : 0;

    return res.status(200).json({
      success: true,
      data: {
        period: {
          startDate: startDate || null,
          endDate: endDate || null,
        },
        totalRevenue,
        totalTransactions,
        averagePerTransaction,
        byPaymentMethod,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mengambil daftar produk terlaris berdasarkan kuantitas terjual.
 * Sesuai openapi.yaml: GET /api/v1/reports/top-products
 */
const getTopProducts = async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 5 } = req.query;
    const takeCount = Math.max(1, Math.min(50, Number(limit) || 5));

    const where = {
      transaction: {
        status: 'COMPLETED',
      },
    };

    if (startDate || endDate) {
      where.transaction.createdAt = {};
      if (startDate) {
        where.transaction.createdAt.gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        where.transaction.createdAt.lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    const items = await prisma.transactionItem.findMany({
      where,
      select: {
        productId: true,
        productName: true,
        quantity: true,
        subtotal: true,
      },
    });

    const productMap = new Map();

    for (const item of items) {
      const key = item.productId || item.productName;
      if (!productMap.has(key)) {
        productMap.set(key, {
          productId: item.productId,
          productName: item.productName,
          unitsSold: 0,
          totalRevenue: 0,
        });
      }

      const existing = productMap.get(key);
      existing.unitsSold += Number(item.quantity) || 0;
      existing.totalRevenue += Number(item.subtotal) || 0;
    }

    const sortedProducts = Array.from(productMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold)
      .slice(0, takeCount);

    return res.status(200).json({
      success: true,
      data: sortedProducts,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReportsSummary,
  getTopProducts,
};

