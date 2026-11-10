const prisma = require('../config/db');

/**
 * Controller Kategori Produk Frozen Food Azizah.
 * Mengelola pembacaan dan pembuatan kategori di database PostgreSQL via Prisma.
 */

/**
 * Mengambil seluruh kategori produk beserta jumlah produk terkait.
 */
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      include: {
        _count: {
          select: { products: true },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return res.status(200).json({
      success: true,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Menambahkan kategori produk baru.
 */
const createCategory = async (req, res, next) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Nama kategori wajib diisi',
        },
      });
    }

    const existingCategory = await prisma.category.findUnique({
      where: { name: name.trim() },
    });

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'DUPLICATE_CATEGORY',
          message: 'Kategori dengan nama tersebut sudah ada',
        },
      });
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getCategories: getAllCategories,
  createCategory,
};
