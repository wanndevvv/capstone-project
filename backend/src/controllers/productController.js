const prisma = require('../config/db');

/**
 * Helper untuk memvalidasi string UUID v4.
 */
function isUuid(str) {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
}

/**
 * Helper untuk menyelesaikan Category ID baik dari UUID, nama, maupun slug.
 */
async function resolveCategoryId(categoryInput) {
  if (!categoryInput || categoryInput === 'all') return null;

  // 1. Jika UUID, cari langsung via ID
  if (isUuid(categoryInput)) {
    const byId = await prisma.category.findUnique({ where: { id: categoryInput } });
    if (byId) return byId.id;
  }

  // 2. Cari via nama (case-insensitive)
  const byName = await prisma.category.findFirst({
    where: {
      name: { equals: categoryInput.trim(), mode: 'insensitive' },
    },
  });
  if (byName) return byName.id;

  // 3. Cari jika berupa slug dengan spasi (misal 'daging-aneka' -> 'Daging & Aneka')
  const partialName = categoryInput.replace(/-/g, ' ').trim();
  const byPartial = await prisma.category.findFirst({
    where: {
      name: { contains: partialName, mode: 'insensitive' },
    },
  });
  if (byPartial) return byPartial.id;

  // 4. Jika kategori baru yang valid, buat otomatis
  if (categoryInput.length <= 80 && !categoryInput.includes('http')) {
    try {
      const created = await prisma.category.create({
        data: { name: categoryInput.trim() },
      });
      return created.id;
    } catch {
      // Abaikan jika race condition
    }
  }

  return null;
}

/**
 * Mengambil daftar seluruh produk dengan opsi filter nama dan kategori.
 */
const getAllProducts = async (req, res, next) => {
  try {
    const { search, categoryId, isActive } = req.query;
    const where = {};

    if (search && search.trim()) {
      where.name = {
        contains: search.trim(),
        mode: 'insensitive',
      };
    }

    if (categoryId && categoryId !== 'all') {
      const resolvedCatId = await resolveCategoryId(categoryId);
      if (resolvedCatId) {
        where.categoryId = resolvedCatId;
      }
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true' || isActive === true;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mengambil detail satu produk berdasarkan ID (UUID).
 */
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan',
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menambahkan produk baru ke dalam database.
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      categoryId,
      category,
      description,
      imageUrl,
      image,
      price,
      stock,
      minStock,
      unit,
      isActive,
    } = req.body;

    const targetCategoryInput = categoryId || category;
    const validCategoryId = await resolveCategoryId(targetCategoryInput);

    const newProduct = await prisma.product.create({
      data: {
        name: name.trim(),
        categoryId: validCategoryId,
        description: description ? description.trim() : null,
        imageUrl: imageUrl || image || null,
        price: Math.round(Number(price) || 0),
        stock: Math.max(0, Math.round(Number(stock) || 0)),
        minStock: Math.max(0, Math.round(Number(minStock) || 0)),
        unit: unit ? unit.trim() : 'pcs',
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan',
      data: newProduct,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Memperbarui data produk yang sudah ada.
 */
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan',
        },
      });
    }

    const {
      name,
      categoryId,
      category,
      description,
      imageUrl,
      image,
      price,
      stock,
      minStock,
      unit,
      isActive,
    } = req.body;

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (imageUrl !== undefined || image !== undefined) updateData.imageUrl = imageUrl || image || null;
    if (price !== undefined) updateData.price = Math.round(Number(price));
    if (stock !== undefined) updateData.stock = Math.max(0, Math.round(Number(stock)));
    if (minStock !== undefined) updateData.minStock = Math.max(0, Math.round(Number(minStock)));
    if (unit !== undefined) updateData.unit = unit.trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const catInput = categoryId !== undefined ? categoryId : category;
    if (catInput !== undefined) {
      updateData.categoryId = await resolveCategoryId(catInput);
    }

    const updatedProduct = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: updateData,
        include: {
          category: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Catat mutasi ADJUSTMENT jika stok diubah langsung melalui edit produk
      if (updateData.stock !== undefined && updateData.stock !== existingProduct.stock) {
        const diff = updateData.stock - existingProduct.stock;
        await tx.stockMovement.create({
          data: {
            productId: id,
            type: 'ADJUSTMENT',
            quantityChange: diff,
            stockBefore: existingProduct.stock,
            stockAfter: updateData.stock,
            note: 'Penyesuaian stok melalui edit produk',
            createdBy: req.user?.id || null,
          },
        });
      }

      // Catat riwayat perubahan harga jika harga diubah melalui edit produk
      if (updateData.price !== undefined && updateData.price !== existingProduct.price) {
        await tx.priceHistory.create({
          data: {
            productId: id,
            oldPrice: existingProduct.price,
            newPrice: updateData.price,
            changedBy: req.user?.id || null,
          },
        });
      }

      return updated;
    });

    return res.status(200).json({
      success: true,
      message: 'Produk berhasil diperbarui',
      data: updatedProduct,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menghapus produk dari database.
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        error: {
          code: 'PRODUCT_NOT_FOUND',
          message: 'Produk tidak ditemukan',
        },
      });
    }

    await prisma.product.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: 'Produk berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Atur / Mutasi stok langsung per produk (Mendukung modal Atur Stok frontend)
 * POST /api/v1/products/:id/stock
 */
const updateProductStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { type = 'RESTOCK', quantityChange = 0, note } = req.body;

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id } });
      if (!product) {
        const err = new Error('Produk tidak ditemukan');
        err.statusCode = 404;
        throw err;
      }

      const numChange = Number(quantityChange) || 0;
      const stockBefore = product.stock;
      const stockAfter = Math.max(0, stockBefore + numChange);
      const movementType = type === 'RESTOCK' ? 'RESTOCK' : 'ADJUSTMENT';

      await tx.product.update({
        where: { id },
        data: { stock: stockAfter },
      });

      const movement = await tx.stockMovement.create({
        data: {
          productId: id,
          type: movementType,
          quantityChange: numChange,
          stockBefore,
          stockAfter,
          note: note && note.trim() ? note.trim() : (movementType === 'RESTOCK' ? 'Restok Masuk' : 'Penyesuaian Stok'),
          createdBy: userId,
        },
      });

      if (movementType === 'ADJUSTMENT') {
        await tx.auditLog.create({
          data: {
            userId,
            action: 'STOCK_ADJUSTMENT',
            entity: 'products',
            entityId: id,
            detail: {
              productName: product.name,
              stockBefore,
              stockAfter,
              quantityChange: numChange,
              note: note ? note.trim() : null,
              movementId: movement.id,
            },
          },
        });
      }

      return {
        productId: product.id,
        productName: product.name,
        stockBefore,
        stockAfter,
        quantityChange: numChange,
        movementId: movement.id,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Stok produk berhasil diperbarui',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProducts: getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStock,
};
