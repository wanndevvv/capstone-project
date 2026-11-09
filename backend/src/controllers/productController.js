const prisma = require('../config/db');

// ambil semua data produk
const getAllProducts = async (req, res, next) => {
  try {
    const { search, categoryId, isActive } = req.query;

    const where = {};

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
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

    res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

// ambil detail produk berdasarkan id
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
        error: { message: 'Produk tidak ditemukan' },
      });
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// tambah produk baru
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      categoryId,
      description,
      imageUrl,
      price,
      stock,
      minStock,
      unit,
    } = req.body;

    if (categoryId) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          error: { message: 'Kategori tidak valid atau tidak ditemukan' },
        });
      }
    }

    const product = await prisma.product.create({
      data: {
        name,
        categoryId: categoryId || null,
        description: description || null,
        imageUrl: imageUrl || null,
        price,
        stock: stock !== undefined ? stock : 0,
        minStock: minStock !== undefined ? minStock : 0,
        unit: unit || 'pcs',
      },
    });

    res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan',
      data: {
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        price: product.price,
        stock: product.stock,
        minStock: product.minStock,
        unit: product.unit,
        isActive: product.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// perbarui data produk
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      name,
      categoryId,
      description,
      imageUrl,
      price,
      stock,
      minStock,
      unit,
      isActive,
    } = req.body;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        error: { message: 'Produk tidak ditemukan' },
      });
    }

    if (categoryId) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: categoryId },
      });
      if (!categoryExists) {
        return res.status(400).json({
          success: false,
          error: { message: 'Kategori tidak valid atau tidak ditemukan' },
        });
      }
    }

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(categoryId !== undefined && { categoryId: categoryId || null }),
        ...(description !== undefined && { description }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(price !== undefined && { price }),
        ...(stock !== undefined && { stock }),
        ...(minStock !== undefined && { minStock }),
        ...(unit !== undefined && { unit }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    res.status(200).json({
      success: true,
      message: 'Produk berhasil diperbarui',
      data: {
        id: updatedProduct.id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        stock: updatedProduct.stock,
        minStock: updatedProduct.minStock,
        unit: updatedProduct.unit,
        isActive: updatedProduct.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// hapus produk
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return res.status(404).json({
        success: false,
        error: { message: 'Produk tidak ditemukan' },
      });
    }

    await prisma.product.delete({
      where: { id },
    });

    res.status(200).json({
      success: true,
      message: 'Produk berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
