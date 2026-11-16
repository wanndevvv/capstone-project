const prisma = require('../config/db');

/**
 * Controller Transaksi Penjualan Kasir (POS) Frozen Food Azizah.
 * Mengelola proses checkout transaksi, pencatatan item transaksi snapshot,
 * pemotongan stok otomatis secara atomik via Prisma $transaction,
 * serta pembatalan transaksi (void).
 */

/**
 * Helper untuk memvalidasi format string UUID v4.
 */
function isUuid(str) {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
}

/**
 * Simpan transaksi kasir baru ke database secara atomik.
 */
const createTransaction = async (req, res, next) => {
  try {
    const {
      invoiceNo,
      paymentMethod = 'CASH',
      amountPaid = 0,
      changeAmount = 0,
      note,
      items = [],
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: { message: 'Daftar item belanja tidak boleh kosong' },
      });
    }

    // Tentukan ID kasir yang bertugas (dari JWT atau fallback kasir/owner pertama di DB)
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
        error: { message: 'Petugas kasir tidak ditemukan di sistem' },
      });
    }

    // Normalisasi metode pembayaran
    let mappedMethod = 'CASH';
    const rawMethod = String(paymentMethod).toUpperCase();
    if (['CASH', 'TUNAI'].includes(rawMethod)) mappedMethod = 'CASH';
    else if (['QRIS'].includes(rawMethod)) mappedMethod = 'QRIS';
    else if (['TRANSFER', 'BANK'].includes(rawMethod)) mappedMethod = 'TRANSFER';

    // Buat nomor invoice unik jika tidak disediakan
    const finalInvoiceNo =
      invoiceNo && String(invoiceNo).trim()
        ? String(invoiceNo).trim()
        : `INV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;

    // Eksekusi transaksi atomik di database
    const result = await prisma.$transaction(async (tx) => {
      let totalAmountCalc = 0;
      const preparedItems = [];

      for (const item of items) {
        let product = null;

        // Cari produk berdasarkan ID (UUID)
        if (item.productId && isUuid(item.productId)) {
          product = await tx.product.findUnique({ where: { id: item.productId } });
        } else if (item.id && isUuid(item.id)) {
          product = await tx.product.findUnique({ where: { id: item.id } });
        }

        // Jika tidak ketemu berdasarkan ID, cari berdasarkan nama produk
        if (!product && (item.productName || item.name)) {
          const searchName = (item.productName || item.name).trim();
          product = await tx.product.findFirst({
            where: { name: { equals: searchName, mode: 'insensitive' } },
          });
        }

        const qty = Math.max(1, Number(item.quantity || item.qty || 1));
        const unitPrice = product ? product.price : Math.max(0, Number(item.unitPrice || item.price || 0));
        const subtotal = unitPrice * qty;
        totalAmountCalc += subtotal;

        // Potong stok produk di database dan catat mutasi stok
        if (product) {
          const stockBefore = product.stock;
          const stockAfter = Math.max(0, stockBefore - qty);

          await tx.product.update({
            where: { id: product.id },
            data: { stock: stockAfter },
          });

          await tx.stockMovement.create({
            data: {
              productId: product.id,
              type: 'SALE',
              quantityChange: -qty,
              stockBefore,
              stockAfter,
              referenceId: null,
              note: `Penjualan Kasir (${finalInvoiceNo})`,
              createdBy: cashierId,
            },
          });

          preparedItems.push({
            productId: product.id,
            productName: product.name,
            unitPrice,
            quantity: qty,
            subtotal,
          });
        } else {
          // Fallback jika item tidak terikat ke katalog produk
          const fallbackProduct = await tx.product.findFirst();
          if (fallbackProduct) {
            preparedItems.push({
              productId: fallbackProduct.id,
              productName: item.productName || item.name || 'Produk Frozen Food',
              unitPrice,
              quantity: qty,
              subtotal,
            });
          }
        }
      }

      // Buat entitas transaksi utama di database
      const createdTx = await tx.transaction.create({
        data: {
          invoiceNo: finalInvoiceNo,
          cashierId,
          totalAmount: totalAmountCalc,
          amountPaid: Number(amountPaid) || totalAmountCalc,
          changeAmount: Number(changeAmount) || Math.max(0, (Number(amountPaid) || totalAmountCalc) - totalAmountCalc),
          paymentMethod: mappedMethod,
          status: 'COMPLETED',
          note: note || 'Penjualan Kasir POS',
          items: {
            create: preparedItems,
          },
        },
        include: {
          items: true,
          cashier: {
            select: { id: true, name: true, username: true, role: true },
          },
        },
      });

      return createdTx;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi berhasil diproses dan disimpan ke database',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mengambil daftar riwayat transaksi dari database.
 */
const getAllTransactions = async (req, res, next) => {
  try {
    const { startDate, endDate, status, paymentMethod, cashierId } = req.query;
    const where = {};

    if (status) {
      where.status = status;
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    if (cashierId && isUuid(cashierId)) {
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
      include: {
        items: true,
        cashier: {
          select: { id: true, name: true, username: true, role: true },
        },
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
 * Mengambil detail transaksi berdasarkan ID.
 */
const getTransactionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const transaction = await prisma.transaction.findFirst({
      where: {
        OR: [{ id: isUuid(id) ? id : undefined }, { invoiceNo: id }].filter(Boolean),
      },
      include: {
        items: true,
        cashier: {
          select: { id: true, name: true, username: true, role: true },
        },
      },
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: { message: 'Transaksi tidak ditemukan' },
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
 * Membatalkan transaksi (Void) oleh Owner dan mengembalikan stok produk ke database.
 */
const voidTransaction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const existingTx = await prisma.transaction.findFirst({
      where: {
        OR: [{ id: isUuid(id) ? id : undefined }, { invoiceNo: id }].filter(Boolean),
      },
      include: { items: true },
    });

    if (!existingTx) {
      return res.status(404).json({
        success: false,
        error: { message: 'Transaksi tidak ditemukan' },
      });
    }

    if (existingTx.status === 'VOID') {
      return res.status(400).json({
        success: false,
        error: { message: 'Transaksi sudah dibatalkan sebelumnya' },
      });
    }

    // Kembalikan stok produk via Prisma transaction
    const voidedResult = await prisma.$transaction(async (tx) => {
      for (const item of existingTx.items) {
        if (item.productId) {
          const prod = await tx.product.findUnique({ where: { id: item.productId } });
          if (prod) {
            const stockBefore = prod.stock;
            const stockAfter = stockBefore + item.quantity;

            await tx.product.update({
              where: { id: prod.id },
              data: { stock: stockAfter },
            });

            await tx.stockMovement.create({
              data: {
                productId: prod.id,
                type: 'VOID_RETURN',
                quantityChange: item.quantity,
                stockBefore,
                stockAfter,
                note: `Pengembalian Retur Void (${existingTx.invoiceNo}): ${reason || 'Pembatalan transaksi'}`,
                createdBy: req.user?.id || existingTx.cashierId,
              },
            });
          }
        }
      }

      const updated = await tx.transaction.update({
        where: { id: existingTx.id },
        data: {
          status: 'VOID',
          voidedAt: new Date(),
          voidedBy: req.user?.id || null,
          note: reason ? `${existingTx.note || ''} [VOID: ${reason}]`.trim() : existingTx.note,
        },
        include: { items: true },
      });

      return updated;
    });

    return res.status(200).json({
      success: true,
      message: `Transaksi ${existingTx.invoiceNo} berhasil dibatalkan dan stok dikembalikan`,
      data: voidedResult,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menghapus data transaksi (khusus koreksi data Owner).
 * Menghapus relasi item transaksi, mengembalikan stok jika transaksi sebelumnya COMPLETED,
 * dan menghapus record transaksi secara atomik di database PostgreSQL.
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
        error: { message: 'Transaksi tidak ditemukan' },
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
                  note: `Pengembalian stok dari penghapusan transaksi (${existingTx.invoiceNo})`,
                  createdBy: req.user?.id || existingTx.cashierId,
                },
              });
            }
          }
        }
      }

      // 2. Hapus detail item transaksi terlebih dahulu untuk menjaga integritas relasi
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
  deleteTransaction,
};

