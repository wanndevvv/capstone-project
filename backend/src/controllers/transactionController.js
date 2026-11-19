const prisma = require('../config/db');

/**
 * Helper untuk men-generate Invoice Number otomatis
 * Format: INV-YYYYMMDD-XXXX (contoh: INV-20261114-0001)
 */
async function generateInvoiceNo(tx) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateStr = `${year}${month}${day}`;
  const prefix = `INV-${dateStr}-`;

  // Cari transaksi terakhir dengan prefix tanggal yang sama
  const client = tx || prisma;
  const lastTx = await client.transaction.findFirst({
    where: {
      invoiceNo: {
        startsWith: prefix,
      },
    },
    orderBy: {
      invoiceNo: 'desc',
    },
    select: {
      invoiceNo: true,
    },
  });

  let nextSequence = 1;
  if (lastTx && lastTx.invoiceNo) {
    const parts = lastTx.invoiceNo.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${prefix}${String(nextSequence).padStart(4, '0')}`;
}

/**
 * 1. Simpan Transaksi Penjualan Kasir (POS)
 * POST /api/v1/transactions
 */
const createTransaction = async (req, res, next) => {
  try {
    const cashierId = req.user.id;
    const { items, paymentMethod = 'CASH', amountPaid = 0, changeAmount = 0, note, invoiceNo } = req.body;

    // Jalankan seluruh proses dalam database transaction atomik
    const result = await prisma.$transaction(async (tx) => {
      // a. Tentukan nomor invoice
      let finalInvoiceNo = invoiceNo && invoiceNo.trim() ? invoiceNo.trim() : null;
      if (!finalInvoiceNo) {
        finalInvoiceNo = await generateInvoiceNo(tx);
      } else {
        // Cek duplikasi jika dikirim manual oleh frontend
        const existing = await tx.transaction.findUnique({
          where: { invoiceNo: finalInvoiceNo },
        });
        if (existing) {
          const err = new Error(`Invoice dengan nomor '${finalInvoiceNo}' sudah ada`);
          err.statusCode = 400;
          throw err;
        }
      }

      // b. Ambil semua product ID dan kunci datanya
      const productIds = items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
        },
      });

      const productMap = new Map();
      products.forEach((p) => productMap.set(p.id, p));

      // c. Validasi ketersediaan dan hitung subtotal & totalAmount
      let totalAmount = 0;
      const transactionItemsData = [];
      const stockUpdates = [];

      for (const item of items) {
        const product = productMap.get(item.productId);

        if (!product) {
          const err = new Error(`Produk dengan ID '${item.productId}' tidak ditemukan`);
          err.statusCode = 400;
          throw err;
        }

        if (!product.isActive) {
          const err = new Error(`Produk '${product.name}' sedang nonaktif`);
          err.statusCode = 400;
          throw err;
        }

        if (product.stock < item.quantity) {
          const err = new Error(
            `Stok produk '${product.name}' tidak mencukupi (tersedia: ${product.stock}, diminta: ${item.quantity})`
          );
          err.statusCode = 400;
          throw err;
        }

        const unitPrice = product.price;
        const subtotal = unitPrice * item.quantity;
        totalAmount += subtotal;

        transactionItemsData.push({
          productId: product.id,
          productName: product.name,
          unitPrice,
          quantity: item.quantity,
          subtotal,
        });

        stockUpdates.push({
          product,
          quantity: item.quantity,
          stockBefore: product.stock,
          stockAfter: product.stock - item.quantity,
        });
      }

      // d. Buat record transaksi & items
      const newTransaction = await tx.transaction.create({
        data: {
          invoiceNo: finalInvoiceNo,
          cashierId,
          totalAmount,
          amountPaid: amountPaid || totalAmount,
          changeAmount: changeAmount || Math.max(0, (amountPaid || totalAmount) - totalAmount),
          paymentMethod,
          status: 'COMPLETED',
          note: note || null,
          items: {
            create: transactionItemsData,
          },
        },
        include: {
          cashier: {
            select: { id: true, name: true },
          },
          items: true,
        },
      });

      // e. Update stok produk dan catat log mutasi stock_movements
      for (const update of stockUpdates) {
        await tx.product.update({
          where: { id: update.product.id },
          data: { stock: update.stockAfter },
        });

        await tx.stockMovement.create({
          data: {
            productId: update.product.id,
            type: 'SALE',
            quantityChange: -update.quantity,
            stockBefore: update.stockBefore,
            stockAfter: update.stockAfter,
            referenceId: newTransaction.id,
            note: `Penjualan kasir (${finalInvoiceNo})`,
            createdBy: cashierId,
          },
        });
      }

      return newTransaction;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi berhasil diproses',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. Ambil Daftar Riwayat Transaksi
 * GET /api/v1/transactions
 */
const getAllTransactions = async (req, res, next) => {
  try {
    const { startDate, endDate, status, paymentMethod, cashierId } = req.query;
    const user = req.user;

    const where = {};

    // Kontrol Akses: Jika STAFF, batasi hanya melihat transaksi miliknya
    if (user.role === 'STAFF') {
      where.cashierId = user.id;
    } else if (cashierId) {
      where.cashierId = cashierId;
    }

    if (status) {
      where.status = status;
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    // Filter tanggal (createdAt)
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
          select: { id: true, name: true },
        },
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. Ambil Detail Satu Transaksi
 * GET /api/v1/transactions/:id
 */
const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = req.user;

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: {
        cashier: {
          select: { id: true, name: true },
        },
        voider: {
          select: { id: true, name: true },
        },
        items: true,
      },
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Transaksi tidak ditemukan' },
      });
    }

    // Jika staff, jangan izinkan melihat transaksi kasir lain
    if (user.role === 'STAFF' && transaction.cashierId !== user.id) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki hak akses untuk transaksi ini' },
      });
    }

    return res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Batalkan (Void) / Hapus Transaksi (Safe Void)
 * POST /api/v1/transactions/:id/void & DELETE /api/v1/transactions/:id
 * Menjalankan mekanisme pembatalan aman agar tidak terjadi anomali data stok dan keuangan:
 * 1. Mengubah status transaksi menjadi VOID
 * 2. Mengembalikan kuantitas stok produk ke database
 * 3. Mencatat mutasi VOID_RETURN di buku besar stok (stock_movements)
 * 4. Mencatat jejak audit di tabel audit_logs
 */
const voidTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};
    const userId = req.user.id;

    // Helper cek format UUID
    const isUuid = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

    const result = await prisma.$transaction(async (tx) => {
      // Ambil data transaksi beserta item (dukung pencarian via UUID maupun InvoiceNo)
      const transaction = await tx.transaction.findFirst({
        where: isUuid(id) ? { id } : { invoiceNo: id },
        include: {
          items: true,
        },
      });

      if (!transaction) {
        const err = new Error('Transaksi tidak ditemukan');
        err.statusCode = 404;
        throw err;
      }

      if (transaction.status === 'VOID') {
        const err = new Error('Transaksi ini sudah berstatus VOID sebelumnya');
        err.statusCode = 400;
        throw err;
      }

      const now = new Date();
      const finalReason = reason && reason.trim() ? reason.trim() : 'Pembatalan transaksi kasir (Safe Void)';

      // a. Update status transaksi menjadi VOID
      const updatedTx = await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: 'VOID',
          voidedAt: now,
          voidedBy: userId,
          note: transaction.note
            ? `${transaction.note} | Void Reason: ${finalReason}`
            : `Void Reason: ${finalReason}`,
        },
      });

      // b. Kembalikan stok produk dan catat movement VOID_RETURN
      for (const item of transaction.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product) {
          const stockBefore = product.stock;
          const stockAfter = product.stock + item.quantity;

          await tx.product.update({
            where: { id: product.id },
            data: { stock: stockAfter },
          });

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: 'VOID_RETURN',
              quantityChange: item.quantity,
              stockBefore,
              stockAfter,
              referenceId: transaction.id,
              note: `Pembatalan transaksi (${transaction.invoiceNo}): ${finalReason}`,
              createdBy: userId,
            },
          });
        }
      }

      // c. Catat ke tabel audit_logs
      await tx.auditLog.create({
        data: {
          userId,
          action: 'TRANSACTION_VOID',
          entity: 'transactions',
          entityId: transaction.id,
          detail: {
            invoiceNo: transaction.invoiceNo,
            reason: finalReason,
            itemsCount: transaction.items.length,
            totalAmount: transaction.totalAmount,
          },
        },
      });

      return updatedTx;
    });

    return res.status(200).json({
      success: true,
      message: `Transaksi ${result.invoiceNo} berhasil dibatalkan (VOID) dan stok produk telah dikembalikan`,
      data: {
        id: result.id,
        invoiceNo: result.invoiceNo,
        status: result.status,
        voidedAt: result.voidedAt,
        voidedBy: result.voidedBy,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTransaction,
  getAllTransactions,
  getTransactionById,
  voidTransaction,
  deleteTransaction: voidTransaction,
};
