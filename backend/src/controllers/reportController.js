const prisma = require('../config/db');

/**
 * Controller Laporan Pendapatan & Bisnis Toko Frozen Food Azizah.
 * Menyediakan ringkasan omset per metode pembayaran dan daftar produk terlaris.
 */

/**
 * 1. Ringkasan Pendapatan dan Transaksi (Laporan Omset)
 * GET /api/v1/reports/summary
 * Akses: Khusus OWNER
 */
const getReportSummary = async (req, res, next) => {
  try {
    const { startDate, endDate, cashierId } = req.query;

    const where = {
      status: 'COMPLETED',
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

    for (const tx of transactions) {
      const amount = Number(tx.totalAmount) || 0;
      totalRevenue += amount;
      const method = String(tx.paymentMethod || 'CASH').toUpperCase();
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
 * 2. Daftar Produk Terlaris
 * GET /api/v1/reports/top-products
 * Akses: Khusus OWNER
 */
const getTopProducts = async (req, res, next) => {
  try {
    const { startDate, endDate, limit = 5 } = req.query;
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 5));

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

    const aggregated = new Map();

    for (const item of items) {
      const key = item.productId || item.productName;
      const existing = aggregated.get(key);
      const qty = Number(item.quantity) || 0;
      const subtotal = Number(item.subtotal) || 0;

      if (existing) {
        existing.unitsSold += qty;
        existing.totalRevenue += subtotal;
      } else {
        aggregated.set(key, {
          productId: item.productId,
          productName: item.productName,
          unitsSold: qty,
          totalRevenue: subtotal,
        });
      }
    }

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

/**
 * 3. Data Agregasi Pendapatan Harian untuk Grafik Tren
 * GET /api/v1/reports/daily
 * Akses: Khusus OWNER
 */
const getDailyReports = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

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

    const transactions = await prisma.transaction.findMany({
      where,
      select: {
        totalAmount: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    const dailyMap = new Map();

    for (const tx of transactions) {
      const dateKey = tx.createdAt.toISOString().slice(0, 10);
      const existing = dailyMap.get(dateKey);

      if (existing) {
        existing.revenue += tx.totalAmount;
        existing.totalTransactions += 1;
      } else {
        dailyMap.set(dateKey, {
          date: dateKey,
          revenue: tx.totalAmount,
          totalTransactions: 1,
        });
      }
    }

    const dailyData = Array.from(dailyMap.values());

    return res.status(200).json({
      success: true,
      data: dailyData,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Ekspor Rekapitulasi Transaksi Penjualan (CSV / Excel)
 * GET /api/v1/reports/export
 * Akses: Khusus OWNER
 */
const exportReports = async (req, res, next) => {
  try {
    const { startDate, endDate, format = 'csv' } = req.query;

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

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        cashier: {
          select: { name: true, username: true },
        },
        items: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Helper sanitasi kolom CSV sesuai standar RFC 4180
    const sanitizeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = [
      'No Invoice',
      'Tanggal & Waktu',
      'Kasir',
      'Metode Pembayaran',
      'Total Tagihan (Rp)',
      'Uang Diterima (Rp)',
      'Kembalian (Rp)',
      'Jumlah Macam Item',
      'Total Kuantitas Fisik',
      'Rincian Item Belanja',
      'Catatan',
    ];

    const rows = [headers.join(',')];

    for (const tx of transactions) {
      const itemsDetail = tx.items
        .map((i) => `${i.productName} (${i.quantity}x @Rp ${i.unitPrice})`)
        .join('; ');
      const totalQty = tx.items.reduce((sum, i) => sum + i.quantity, 0);

      const row = [
        sanitizeCsv(tx.invoiceNo),
        sanitizeCsv(tx.createdAt.toISOString()),
        sanitizeCsv(tx.cashier?.name || tx.cashier?.username || 'Kasir'),
        sanitizeCsv(tx.paymentMethod),
        tx.totalAmount,
        tx.amountPaid,
        tx.changeAmount,
        tx.items.length,
        totalQty,
        sanitizeCsv(itemsDetail),
        sanitizeCsv(tx.note || ''),
      ];
      rows.push(row.join(','));
    }

    const csvContent = '\uFEFF' + rows.join('\r\n');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `laporan-transaksi-azizah-${dateStamp}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReportSummary,
  getReportsSummary: getReportSummary,
  getTopProducts,
  getDailyReports,
  exportReports,
};
