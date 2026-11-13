const prisma = require('../config/db');

/**
 * 1. Ringkasan Pendapatan dan Transaksi (Laporan Omset)
 * GET /api/v1/reports/summary
 * Akses: Khusus OWNER
 */
const getReportSummary = async (req, res, next) => {
  try {
    const { startDate, endDate, cashierId } = req.query;

    const where = {
      status: 'COMPLETED', // Hanya transaksi yang sah/selesai
    };

    if (cashierId) {
      where.cashierId = cashierId;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        where.createdAt.lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    // Ambil transaksi yang sesuai kriteria
    const transactions = await prisma.transaction.findMany({
      where,
      select: {
        totalAmount: true,
        paymentMethod: true,
      },
    });

    const totalTransactions = transactions.length;
    let totalRevenue = 0;
    const byPaymentMethod = {
      CASH: 0,
      TRANSFER: 0,
      QRIS: 0,
    };

    for (const tx of transactions) {
      totalRevenue += tx.totalAmount;
      if (byPaymentMethod[tx.paymentMethod] !== undefined) {
        byPaymentMethod[tx.paymentMethod] += tx.totalAmount;
      } else {
        byPaymentMethod[tx.paymentMethod] = tx.totalAmount;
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
 * 2. Daftar Produk Terlaris
 * GET /api/v1/reports/top-products
 * Akses: Khusus OWNER
 */
const getTopProducts = async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 5 } = req.query;
    const limitNum = parseInt(limit, 10) || 5;

    const transactionWhere = {
      status: 'COMPLETED',
    };

    if (startDate || endDate) {
      transactionWhere.createdAt = {};
      if (startDate) {
        transactionWhere.createdAt.gte = new Date(`${startDate}T00:00:00.000Z`);
      }
      if (endDate) {
        transactionWhere.createdAt.lte = new Date(`${endDate}T23:59:59.999Z`);
      }
    }

    // Ambil item dari transaksi COMPLETED dalam rentang waktu
    const items = await prisma.transactionItem.findMany({
      where: {
        transaction: transactionWhere,
      },
      select: {
        productId: true,
        productName: true,
        quantity: true,
        subtotal: true,
      },
    });

    // Agregasi per produk
    const aggregated = new Map();

    for (const item of items) {
      const existing = aggregated.get(item.productId);
      if (existing) {
        existing.unitsSold += item.quantity;
        existing.totalRevenue += item.subtotal;
      } else {
        aggregated.set(item.productId, {
          productId: item.productId,
          productName: item.productName,
          unitsSold: item.quantity,
          totalRevenue: item.subtotal,
        });
      }
    }

    // Urutkan berdasarkan unitsSold descending, kemudian totalRevenue descending
    const sortedProducts = Array.from(aggregated.values())
      .sort((a, b) => {
        if (b.unitsSold !== a.unitsSold) {
          return b.unitsSold - a.unitsSold;
        }
        return b.totalRevenue - a.totalRevenue;
      })
      .slice(0, limitNum);

    return res.status(200).json({
      success: true,
      data: sortedProducts,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReportSummary,
  getTopProducts,
};
