import React, { useState } from 'react';
import { MOCK_PRODUCTS, CATEGORIES } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Search, Plus, RefreshCw, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/useAuth';

/**
 * Halaman Manajemen Produk & Stok Frozen Food Azizah.
 * Menyediakan katalog produk, pemantauan stok menipis, dan aksi restok cepat.
 */
export function ProductsPage() {
  const { isOwner } = useAuth();
  const [products, setProducts] = useState(MOCK_PRODUCTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockAmount, setRestockAmount] = useState('10');

  const filteredProducts = products.filter((p) => {
    const matchCategory =
      selectedCategory === 'all' || p.category === selectedCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  const handleRestockSubmit = (e) => {
    e.preventDefault();
    if (!restockProduct) return;

    const added = parseInt(restockAmount, 10) || 0;
    setProducts((prev) =>
      prev.map((item) =>
        item.id === restockProduct.id
          ? { ...item, stock: item.stock + added, isAvailable: true }
          : item
      )
    );
    setRestockProduct(null);
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Katalog Produk & Stok</h1>
          <p className="text-xs text-slate-500">
            Kelola persediaan frozen food, perbarui stok, dan pantau ketersediaan
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isOwner && (
            <Button
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => alert('Fitur tambah produk lengkap akan aktif di Branch Manajemen Produk.')}
            >
              Tambah Produk
            </Button>
          )}
        </div>
      </div>

      {/* Kartu Ringkasan Stok */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5 border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Total Produk
          </div>
          <div className="text-xl font-bold text-slate-900 mt-1">{products.length} SKU</div>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Stok Tersedia
          </div>
          <div className="text-xl font-bold text-emerald-600 mt-1">
            {products.filter((p) => p.stock > p.minStock).length} SKU
          </div>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Stok Menipis
          </div>
          <div className="text-xl font-bold text-amber-600 mt-1">
            {products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length} SKU
          </div>
        </Card>

        <Card className="p-3.5 border-slate-200">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Stok Habis
          </div>
          <div className="text-xl font-bold text-rose-600 mt-1">
            {products.filter((p) => p.stock <= 0).length} SKU
          </div>
        </Card>
      </div>

      {/* Peringatan Stok Menipis (jika ada) */}
      {lowStockProducts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <span className="font-bold">Perhatian Stok:</span> Terdapat{' '}
            {lowStockProducts.length} produk dengan stok kritis atau habis. Segera lakukan restok ke distributor.
          </div>
        </div>
      )}

      {/* Filter Pencarian dan Kategori */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder="Cari nama produk atau SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Daftar Produk */}
      <div className="space-y-2.5">
        {filteredProducts.map((p) => {
          const status = getStockStatus(p.stock, p.minStock);

          return (
            <Card
              key={p.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <img
                  src={p.image}
                  alt={p.name}
                  className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                  loading="lazy"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-medium text-slate-400">
                      {p.sku}
                    </span>
                    <Badge variant={status.variant} showDot>
                      {status.label}
                    </Badge>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                    {p.name}
                  </h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Kategori: {p.categoryName} • Unit: {p.unit}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                <div className="text-right">
                  <div className="text-sm font-bold text-slate-900">
                    {formatRupiah(p.price)}
                  </div>
                  <div className="text-xs text-slate-500">
                    Sisa Stok: <span className="font-semibold text-slate-800">{p.stock}</span>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => setRestockProduct(p)}
                >
                  Restok
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Modal Cepat Restok */}
      <Modal
        isOpen={Boolean(restockProduct)}
        onClose={() => setRestockProduct(null)}
        title="Restok Produk Cepat"
      >
        {restockProduct && (
          <form onSubmit={handleRestockSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1">
              <div className="font-semibold text-slate-900">{restockProduct.name}</div>
              <div className="text-slate-500">
                Stok saat ini: <span className="font-bold">{restockProduct.stock} unit</span>
              </div>
            </div>

            <Input
              label="Jumlah Tambahan Stok"
              type="number"
              min="1"
              value={restockAmount}
              onChange={(e) => setRestockAmount(e.target.value)}
              helperText="Jumlah unit yang masuk dari supplier."
              required
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setRestockProduct(null)}>
                Batal
              </Button>
              <Button type="submit">Konfirmasi Restok</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
