const prisma = require('../config/db');

/**
 * Controller Transaksi Penjualan Kasir (POS) Frozen Food Azizah.
 * Mengelola proses checkout transaksi, pencatatan item transaksi snapshot,
 * pemotongan stok otomatis secara atomik via Prisma $transaction,
 * pembatalan transaksi (void), serta penghapusan transaksi.
 */

/**
 * Helper untuk memvalidasi format string UUID v4.
 */
function isUuid(str) {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
}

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
    const { items, paymentMethod = 'CASH', amountPaid = 0, changeAmount = 0, note, invoiceNo } = req.body;

    // Tentukan ID kasir dari token JWT, atau fallback kasir/owner pertama di DB
    let cashierId = req.user?.id;
    if (!cashierId || !isUuid(cashierId)) {
      const defaultUser = await prisma.user.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
      });
      cashierId = defaultUser?.id;
    }

    if (!cashierId) {
      return res.status(400).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'Petugas kasir tidak ditemukan di sistem' },
      });
    }

    // Normalisasi metode pembayaran
    let mappedPayment = 'CASH';
    const rawPayment = String(paymentMethod).toUpperCase();
    if (['CASH', 'TUNAI'].includes(rawPayment)) mappedPayment = 'CASH';
    else if (['QRIS'].includes(rawPayment)) mappedPayment = 'QRIS';
    else if (['TRANSFER', 'BANK'].includes(rawPayment)) mappedPayment = 'TRANSFER';

    // Jalankan seluruh proses checkout secara atomik
    const result = await prisma.$transaction(async (tx) => {
      let finalInvoiceNo = invoiceNo && invoiceNo.trim() ? invoiceNo.trim() : null;
      if (!finalInvoiceNo) {
        finalInvoiceNo = await generateInvoiceNo(tx);
      } else {
        const existing = await tx.transaction.findUnique({
          where: { invoiceNo: finalInvoiceNo },
        });
        if (existing) {
          const err = new Error(`Invoice dengan nomor '${finalInvoiceNo}' sudah ada`);
          err.statusCode = 400;
          throw err;
        }
      }

      // Ambil seluruh produk yang dibeli
      const productIds = items
        .map((i) => i.productId || i.id)
        .filter((id) => isUuid(id));

      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
        },
      });

      const productMap = new Map();
      products.forEach((p) => productMap.set(p.id, p));

      let totalAmountCalc = 0;
      const transactionItemsData = [];
      const stockUpdates = [];

      for (const item of items) {
        const targetId = item.productId || item.id;
        let product = productMap.get(targetId);

        // Jika ID belum cocok, cari berdasarkan nama jika ada
        if (!product && (item.productName || item.name)) {
          const searchName = (item.productName || item.name).trim();
          product = await tx.product.findFirst({
            where: { name: { equals: searchName, mode: 'insensitive' } },
          });
        }

        if (!product) {
          const err = new Error(`Produk '${item.productName || item.name || targetId}' tidak ditemukan di katalog`);
          err.statusCode = 400;
          throw err;
        }

        if (!product.isActive) {
          const err = new Error(`Produk '${product.name}' sedang nonaktif`);
          err.statusCode = 400;
          throw err;
        }

        const quantity = Math.max(1, Number(item.quantity || item.qty || 1));
        if (product.stock < quantity) {
          const err = new Error(
            `Stok produk '${product.name}' tidak mencukupi (tersedia: ${product.stock}, diminta: ${quantity})`
          );
          err.statusCode = 400;
          throw err;
        }

        const unitPrice = product.price;
        const subtotal = unitPrice * quantity;
        totalAmountCalc += subtotal;

        transactionItemsData.push({
          productId: product.id,
          productName: product.name,
          unitPrice,
          quantity,
          subtotal,
        });

        stockUpdates.push({
          product,
          quantity,
          stockBefore: product.stock,
          stockAfter: product.stock - quantity,
        });
      }

      const finalAmountPaid = Number(amountPaid) || totalAmountCalc;
      const finalChangeAmount = Number(changeAmount) || Math.max(0, finalAmountPaid - totalAmountCalc);

      const newTransaction = await tx.transaction.create({
        data: {
          invoiceNo: finalInvoiceNo,
          cashierId,
          totalAmount: totalAmountCalc,
          amountPaid: finalAmountPaid,
          changeAmount: finalChangeAmount,
          paymentMethod: mappedPayment,
          status: 'COMPLETED',
          note: note || null,
          items: {
            create: transactionItemsData,
          },
        },
        include: {
          cashier: {
            select: { id: true, name: true, username: true, role: true },
          },
          items: true,
        },
      });

      // Update stok produk dan catat riwayat pergerakan stok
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
    if (user?.role === 'STAFF') {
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
          select: { id: true, name: true, username: true, role: true },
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
    const trimmedId = String(id || '').trim();

    const orConditions = [{ invoiceNo: trimmedId }];
    if (isUuid(trimmedId)) {
      orConditions.push({ id: trimmedId });
    }

    const transaction = await prisma.transaction.findFirst({
      where: {
        OR: orConditions,
      },
      include: {
        cashier: {
          select: { id: true, name: true, username: true, role: true },
        },
        voider: {
          select: { id: true, name: true, username: true, role: true },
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

    if (user?.role === 'STAFF' && transaction.cashierId !== user.id) {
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

      // Kembalikan stok produk dan catat movement VOID_RETURN
      for (const item of transaction.items) {
        if (item.productId) {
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

/**
 * 5. Menghapus data transaksi (khusus koreksi data Owner).
 * Menghapus relasi item transaksi, mengembalikan stok jika transaksi sebelumnya COMPLETED,
 * dan menghapus record transaksi secara atomik di database PostgreSQL.
 * DELETE /api/v1/transactions/:id
 */
const deleteTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const trimmedId = String(id || '').trim();

    const orConditions = [{ invoiceNo: trimmedId }];
    if (isUuid(trimmedId)) {
      orConditions.push({ id: trimmedId });
    }

    const existingTx = await prisma.transaction.findFirst({
      where: {
        OR: orConditions,
      },
      include: {
        items: true,
      },
    });

    if (!existingTx) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Transaksi tidak ditemukan' },
      });
    }

    await prisma.$transaction(async (tx) => {
      // 1. Kembalikan stok produk jika transaksi berstatus COMPLETED
      if (existingTx.status === 'COMPLETED' && Array.isArray(existingTx.items)) {
        for (const item of existingTx.items) {
          if (item.productId && item.quantity > 0) {
            const product = await tx.product.findUnique({ where: { id: item.productId } });
            if (product) {
              const stockBefore = product.stock;
              const stockAfter = stockBefore + item.quantity;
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
                  referenceId: null,
                  note: `Pengembalian stok dari penghapusan transaksi (${existingTx.invoiceNo})`,
                  createdBy: req.user?.id || existingTx.cashierId,
                },
              });
            }
          }
        }
      }

      // 2. Hapus detail item transaksi terlebih dahulu
      await tx.transactionItem.deleteMany({
        where: { transactionId: existingTx.id },
      });

      // 3. Hapus entitas transaksi utama dari database
      await tx.transaction.delete({
        where: { id: existingTx.id },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Transaksi berhasil dihapus dari database dan stok telah disesuaikan',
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
