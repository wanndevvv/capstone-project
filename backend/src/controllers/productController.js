const prisma = require('../config/db');

/**
 * Controller Manajemen Produk Frozen Food Azizah.
 * Mengelola operasi CRUD produk dan sinkronisasi dengan database PostgreSQL via Prisma.
 */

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
      where.categoryId = categoryId;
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
      description,
      imageUrl,
      image,
      price,
      stock,
      minStock,
      unit,
      isActive,
    } = req.body;

    // Verifikasi keberadaan kategori jika categoryId disertakan
    let validCategoryId = null;
    if (categoryId) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (categoryExists) {
        validCategoryId = categoryExists.id;
      }
    }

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

    if (categoryId !== undefined) {
      if (categoryId) {
        const cat = await prisma.category.findUnique({ where: { id: categoryId } });
        updateData.categoryId = cat ? cat.id : null;
      } else {
        updateData.categoryId = null;
      }
    }

    const updatedProduct = await prisma.product.update({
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

module.exports = {
  getAllProducts,
  getProducts: getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
