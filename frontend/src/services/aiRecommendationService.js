/**
 * Layanan Pemeringkatan Produk Terlaris Toko Frozen Food Azizah.
 * Mengambil data produk terlaris langsung dari endpoint database backend (/reports/top-products)
 * dan mengolah peringkat penjualan riil berdasarkan kuantitas transaksi kasir.
 *
 * Menerapkan prinsip keterbacaan, validasi data riil tanpa mock buatan,
 * dan graceful degradation jika koneksi backend offline.
 */

import { getTopProductsApi } from './reportService';
import { formatRupiah } from '../utils/formatters';

/**
 * Mengolah daftar item transaksi kasir lokal menjadi peringkat produk terlaris.
 * @param {Array<object>} transactions - Daftar riwayat transaksi lokal
 * @param {number} limit - Batas jumlah produk terlaris
 * @returns {Array<object>}
 */
function aggregateLocalTopProducts(transactions, limit = 5) {
  if (!Array.isArray(transactions) || transactions.length === 0) return [];

  const map = new Map();

  for (const trx of transactions) {
    const status = String(trx.status || '').toUpperCase();
    if (status.includes('VOID') || status.includes('BATAL') || status.includes('CANCEL')) {
      continue;
    }
    const items = Array.isArray(trx.items) ? trx.items : [];
    for (const it of items) {
      const pId = it.id || it.productId || it.name;
      const pName = it.name || it.productName || 'Produk';
      const qty = Number(it.quantity) || 1;
      const unitPrice = Number(it.price) || 0;
      const subtotal = Number(it.subtotal) || unitPrice * qty;

      const existing = map.get(pId);
      if (existing) {
        existing.soldCount += qty;
        existing.totalRevenue += subtotal;
      } else {
        map.set(pId, {
          id: String(pId),
          name: pName,
          unit: it.unit || 'pack',
          price: unitPrice,
          soldCount: qty,
          totalRevenue: subtotal,
        });
      }
    }
  }

  const sorted = Array.from(map.values())
    .sort((a, b) => b.soldCount - a.soldCount || b.totalRevenue - a.totalRevenue)
    .slice(0, limit);

  const totalRev = sorted.reduce((acc, cur) => acc + cur.totalRevenue, 0) || 1;

  return sorted.map((item, idx) => ({
    ...item,
    rank: idx + 1,
    salesShare: `${Math.round((item.totalRevenue / totalRev) * 100)}%`,
    insight: `Terjual ${item.soldCount} unit dengan total omset ${formatRupiah(item.totalRevenue)}.`,
    salesBadge: `Peringkat #${idx + 1}`,
  }));
}

/**
 * Mengambil daftar produk terlaris langsung dari database backend.
 *
 * @param {Array<object>} [fallbackTransactions] - Riwayat transaksi kasir lokal untuk fallback saat offline.
 * @returns {Promise<{
 *   source: string,
 *   engineName: string,
 *   products: Array<object>,
 *   modelSummary: string
 * }>}
 */
export async function fetchAiTopProducts(fallbackTransactions = []) {
  // 1. Ambil produk terlaris langsung dari endpoint REST API backend PostgreSQL (/api/v1/reports/top-products)
  try {
    const rawData = await getTopProductsApi({ limit: 5 });
    if (Array.isArray(rawData)) {
      // Jika database backend tidak memiliki data penjualan selesai / semua void
      if (rawData.length === 0) {
        return {
          source: 'LIVE_DATABASE_REPORTS',
          engineName: 'Database Transaksi Kasir',
          products: [],
          modelSummary: 'Belum ada transaksi penjualan yang tercatat di database.',
        };
      }

      const totalRev = rawData.reduce((acc, cur) => acc + (Number(cur.totalRevenue) || 0), 0) || 1;

      const mapped = rawData.map((item, idx) => {
        const soldCount = Number(item.unitsSold) || 0;
        const totalRevenue = Number(item.totalRevenue) || 0;
        const price = soldCount > 0 ? Math.round(totalRevenue / soldCount) : 0;
        const sharePercent = Math.round((totalRevenue / totalRev) * 100);

        return {
          id: item.productId || `top-${idx}`,
          rank: idx + 1,
          name: item.productName,
          unit: 'pack',
          price,
          soldCount,
          totalRevenue,
          salesShare: `${sharePercent}%`,
          insight: `Terjual ${soldCount} unit dengan akumulasi omset ${formatRupiah(totalRevenue)}.`,
          salesBadge: `Peringkat #${idx + 1}`,
          // Properti kompatibilitas
          aiConfidence: `${sharePercent}% Omset`,
          aiInsight: `Terjual ${soldCount} unit (${formatRupiah(totalRevenue)}).`,
          trendBadge: `Peringkat #${idx + 1}`,
        };
      });

      const topItem = mapped[0];
      const summary = topItem
        ? `Produk ${topItem.name} mencatatkan penjualan tertinggi dengan total ${topItem.soldCount} unit terjual (${formatRupiah(topItem.totalRevenue)}).`
        : 'Pemeringkatan produk dihitung langsung dari data riwayat transaksi kasir di database.';

      return {
        source: 'LIVE_DATABASE_REPORTS',
        engineName: 'Database Transaksi Kasir',
        products: mapped,
        modelSummary: summary,
      };
    }
  } catch (err) {
    console.info('Gagal mengambil laporan produk terlaris backend:', err.message);
  }

  // 2. Jika backend offline, periksa transaksi lokal
  if (Array.isArray(fallbackTransactions) && fallbackTransactions.length > 0) {
    const localTop = aggregateLocalTopProducts(fallbackTransactions, 5);
    if (localTop.length > 0) {
      const topItem = localTop[0];
      return {
        source: 'LOCAL_DATABASE_TRANSACTIONS',
        engineName: 'Database Transaksi Kasir (Lokal)',
        products: localTop.map((item) => ({
          ...item,
          aiConfidence: `${item.salesShare} Omset`,
          aiInsight: item.insight,
          trendBadge: item.salesBadge,
        })),
        modelSummary: `Produk ${topItem.name} memimpin penjualan dengan total ${topItem.soldCount} unit terjual.`,
      };
    }

    // Jika semua transaksi kasir berstatus VOID / dibatalkan
    return {
      source: 'LOCAL_DATABASE_TRANSACTIONS',
      engineName: 'Database Transaksi Kasir (Lokal)',
      products: [],
      modelSummary: 'Semua transaksi penjualan sebelumnya telah dibatalkan (VOID). Belum ada produk terjual saat ini.',
    };
  }

  // 3. Fallback jika database belum memiliki transaksi penjualan
  return {
    source: 'DATABASE_EMPTY',
    engineName: 'Database Transaksi Kasir',
    products: [],
    modelSummary: 'Belum ada data penjualan produk di database.',
  };
}

