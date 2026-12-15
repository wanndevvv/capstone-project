const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const prisma = require('../config/db');

/**
 * Script Export Data Aktual Database Development untuk Tim Data Science (DS).
 * Menghasilkan:
 * 1. products_actual.json & products_mapping_reference.csv (daftar produk + UUID resmi)
 * 2. transactions_actual.json (header + items seluruh transaksi: COMPLETED & VOID)
 * 3. stock_movements_actual.json (riwayat mutasi stok)
 * 4. price_history_actual.json (riwayat perubahan harga produk)
 *
 * Jalankan dari folder backend/:
 *   node src/scripts/exportDataForDs.js
 */
async function exportDataForDs() {
  const outDir = path.resolve(__dirname, '../../catatan-pribadi/ds-export');
  fs.mkdirSync(outDir, { recursive: true });

  console.log('📦 Mengambil data aktual dari PostgreSQL...');

  const products = await prisma.product.findMany({
    include: { category: { select: { id: true, name: true } } },
    orderBy: [{ category: { name: 'asc' } }, { name: 'asc' }],
  });

  const transactions = await prisma.transaction.findMany({
    include: { items: true },
    orderBy: { createdAt: 'asc' },
  });

  const stockMovements = await prisma.stockMovement.findMany({
    orderBy: { createdAt: 'asc' },
  });

  const priceHistories = await prisma.priceHistory.findMany({
    include: { product: { select: { name: true, price: true } } },
    orderBy: { changedAt: 'asc' },
  });

  const formattedProducts = products.map((p) => ({
    product_id: p.id,
    product_name: p.name,
    category_id: p.categoryId,
    category_name: p.category?.name || null,
    price: p.price,
    current_stock: p.stock,
    min_stock: p.minStock,
    unit: p.unit,
    is_active: p.isActive,
    updated_at: p.updatedAt,
  }));

  fs.writeFileSync(
    path.join(outDir, 'products_actual.json'),
    JSON.stringify(formattedProducts, null, 2),
    'utf-8'
  );

  // CSV referensi mapping UUID untuk tim DS
  const csvHeader = 'product_uuid,product_name,category_name,price_idr,current_stock,min_stock,unit,is_active';
  const csvRows = formattedProducts.map((p) => {
    const safeName = `"${String(p.product_name).replace(/"/g, '""')}"`;
    const safeCat = `"${String(p.category_name || '').replace(/"/g, '""')}"`;
    const safeUnit = `"${String(p.unit || '').replace(/"/g, '""')}"`;
    return [p.product_id, safeName, safeCat, p.price, p.current_stock, p.min_stock, safeUnit, p.is_active].join(',');
  });
  fs.writeFileSync(
    path.join(outDir, 'products_mapping_reference.csv'),
    '\uFEFF' + [csvHeader, ...csvRows].join('\r\n'),
    'utf-8'
  );

  fs.writeFileSync(
    path.join(outDir, 'transactions_actual.json'),
    JSON.stringify(transactions, null, 2),
    'utf-8'
  );

  fs.writeFileSync(
    path.join(outDir, 'stock_movements_actual.json'),
    JSON.stringify(stockMovements, null, 2),
    'utf-8'
  );

  const formattedPriceHistories = priceHistories.map((ph) => ({
    id: ph.id,
    productId: ph.productId,
    productName: ph.product?.name || null,
    oldPrice: ph.oldPrice,
    newPrice: ph.newPrice,
    changedBy: ph.changedBy,
    changedAt: ph.changedAt,
  }));

  fs.writeFileSync(
    path.join(outDir, 'price_history_actual.json'),
    JSON.stringify(formattedPriceHistories, null, 2),
    'utf-8'
  );

  const completedCount = transactions.filter((t) => t.status === 'COMPLETED').length;
  const voidCount = transactions.filter((t) => t.status === 'VOID').length;

  console.log(`✅ Export selesai ke: ${outDir}`);
  console.log(`   - Produk        : ${formattedProducts.length} item`);
  console.log(`   - Transaksi     : ${transactions.length} transaksi (${completedCount} COMPLETED, ${voidCount} VOID)`);
  console.log(`   - Mutasi Stok   : ${stockMovements.length} record`);
  console.log(`   - Riwayat Harga : ${formattedPriceHistories.length} record`);
}

exportDataForDs()
  .catch((err) => {
    console.error('❌ Gagal export data untuk DS:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
