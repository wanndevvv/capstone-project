const prisma = require('../config/db');

/**
 * 1. Tambah stok produk (Restok barang masuk)
 * POST /api/v1/stock/restock
 * Akses: STAFF & OWNER
 */
const restock = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { productId, quantity, purchasePrice, note } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      // a. Cari produk target
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        const err = new Error('Produk tidak ditemukan');
        err.statusCode = 404;
        throw err;
      }

      const stockBefore = product.stock;
      const stockAfter = stockBefore + quantity;

      // b. Perbarui kuantitas stok di tabel products
      await tx.product.update({
        where: { id: productId },
        data: { stock: stockAfter },
      });

      // c. Catat ke buku besar mutasi stok (stock_movements)
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          type: 'RESTOCK',
          quantityChange: quantity,
          stockBefore,
          stockAfter,
          purchasePrice: purchasePrice !== undefined && purchasePrice !== null ? purchasePrice : null,
          note: note && note.trim() ? note.trim() : null,
          createdBy: userId,
        },
      });

      return {
        productId: product.id,
        productName: product.name,
        stockBefore,
        quantityAdded: quantity,
        stockAfter,
        movementId: movement.id,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Stok produk berhasil ditambahkan',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 2. Koreksi stok fisik manual / Opname (Khusus Owner)
 * POST /api/v1/stock/adjust
 * Akses: Khusus OWNER
 */
const adjustStock = async (req, res, next) => {
  try {
    const ownerId = req.user.id;
    const { productId, actualStock, reason } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      // a. Cari produk
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        const err = new Error('Produk tidak ditemukan');
        err.statusCode = 404;
        throw err;
      }

      const stockBefore = product.stock;
      const difference = actualStock - stockBefore;

      // b. Update stok produk dengan angka fisik aktual
      await tx.product.update({
        where: { id: productId },
        data: { stock: actualStock },
      });

      // c. Catat ke tabel mutasi stok (stock_movements)
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          type: 'ADJUSTMENT',
          quantityChange: difference,
          stockBefore,
          stockAfter: actualStock,
          note: reason.trim(),
          createdBy: ownerId,
        },
      });

      // d. Catat ke tabel audit_logs untuk jejak keamanan & transparansi
      await tx.auditLog.create({
        data: {
          userId: ownerId,
          action: 'STOCK_ADJUSTMENT',
          entity: 'products',
          entityId: productId,
          detail: {
            productName: product.name,
            stockBefore,
            stockAfter: actualStock,
            difference,
            reason: reason.trim(),
            movementId: movement.id,
          },
        },
      });

      return {
        productId: product.id,
        productName: product.name,
        stockBefore,
        stockAfter: actualStock,
        difference,
        reason: reason.trim(),
        movementId: movement.id,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Stok produk berhasil disesuaikan',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 3. Riwayat pergerakan stok (Buku Besar Mutasi Stok)
 * GET /api/v1/stock/movements
 * Akses: STAFF & OWNER
 */
const getStockMovements = async (req, res, next) => {
  try {
    const { productId, type, startDate, endDate, page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const where = {};

    if (productId && productId.trim()) {
      where.productId = productId.trim();
    }

    if (type && type.trim()) {
      where.type = type.trim();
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

    // Ambil total records dan data terpaginasi
    const [totalCount, movements] = await Promise.all([
      prisma.stockMovement.count({ where }),
      prisma.stockMovement.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          product: {
            select: {
              id: true,
              name: true,
              unit: true,
            },
          },
          creator: {
            select: {
              id: true,
              name: true,
              username: true,
            },
          },
        },
      }),
    ]);

    const formattedMovements = movements.map((m) => ({
      id: m.id,
      productId: m.productId,
      product: {
        id: m.product?.id,
        name: m.product?.name,
        unit: m.product?.unit,
      },
      type: m.type,
      quantityChange: m.quantityChange,
      stockBefore: m.stockBefore,
      stockAfter: m.stockAfter,
      purchasePrice: m.purchasePrice,
      referenceId: m.referenceId,
      note: m.note,
      createdByName: m.creator ? m.creator.name : 'Sistem',
      createdAt: m.createdAt,
    }));

    return res.status(200).json({
      success: true,
      data: formattedMovements,
      meta: {
        page: pageNum,
        limit: limitNum,
        totalCount,
        totalPages: Math.ceil(totalCount / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * 4. Daftar produk dengan stok menipis (di bawah batas minimum)
 * GET /api/v1/stock/low
 * Akses: STAFF & OWNER
 */
const getLowStockProducts = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

    // Ambil seluruh produk aktif beserta kategorinya
    const activeProducts = await prisma.product.findMany({
      where: {
        isActive: true,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: [
        { stock: 'asc' },
        { name: 'asc' },
      ],
    });

    // Filter produk yang kuantitas stoknya <= minStock
    const lowStockProducts = activeProducts
      .filter((p) => p.stock <= p.minStock)
      .slice(0, limitNum)
      .map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        minStock: p.minStock,
        unit: p.unit,
        categoryName: p.category ? p.category.name : null,
        status: p.stock <= 0 ? 'OUT_OF_STOCK' : 'CRITICAL',
      }));

    return res.status(200).json({
      success: true,
      data: lowStockProducts,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  restock,
  adjustStock,
  getStockMovements,
  getLowStockProducts,
};
