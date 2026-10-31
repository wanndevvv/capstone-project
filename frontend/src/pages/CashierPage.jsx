import React, { useState } from 'react';
import { CATEGORIES, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Search, ShoppingBag, Plus, Minus, Trash2, CheckCircle2 } from 'lucide-react';

/**
 * Halaman Kasir (Point of Sale) Frozen Food Azizah.
 * Memuat katalog cepat produk, filter kategori, dan panel keranjang interaktif.
 */
export function CashierPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([
    { ...MOCK_PRODUCTS[0], qty: 2 },
    { ...MOCK_PRODUCTS[1], qty: 1 },
  ]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Filter produk berdasarkan kategori dan pencarian
  const filteredProducts = MOCK_PRODUCTS.filter((product) => {
    const matchCategory =
      selectedCategory === 'all' || product.category === selectedCategory;
    const matchSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const addToCart = (product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeItem = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => setCart([]);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <div className="space-y-5">
      {/* Header Halaman Kasir */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Kasir Digital (POS)</h1>
          <p className="text-xs text-slate-500">
            Pilih produk untuk menambahkan ke pesanan kasir
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="info">Mode Siap Transaksi</Badge>
          <span className="text-xs text-slate-400">•</span>
          <span className="text-xs text-slate-500 font-medium">Bontang (WITA)</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Katalog Produk (8 Kolom di Layar Lebar) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Kolom Pencarian */}
          <Input
            placeholder="Cari nama frozen food atau SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />

          {/* Filter Kategori Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Grid Produk */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, product.minStock);
              const isOutOfStock = product.stock <= 0;

              return (
                <Card
                  key={product.id}
                  className="flex flex-col justify-between group hover:border-blue-200 transition-colors"
                >
                  <div className="relative aspect-4/3 overflow-hidden bg-slate-50">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute top-2 right-2">
                      <Badge variant={status.variant} showDot>
                        {status.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">
                        {product.unit}
                      </span>
                      <h3 className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                      <div>
                        <div className="text-xs font-bold text-slate-900">
                          {formatRupiah(product.price)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Stok: {product.stock}
                        </div>
                      </div>

                      <Button
                        size="sm"
                        disabled={isOutOfStock}
                        onClick={() => addToCart(product)}
                        className="h-8 px-2.5 rounded-lg"
                        title={isOutOfStock ? 'Stok habis' : 'Tambah ke pesanan'}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Keranjang Kasir (5 Kolom di Layar Lebar) */}
        <div className="lg:col-span-5">
          <Card className="p-4 sm:p-5 sticky top-20 border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">Pesanan Aktif</h2>
                <Badge variant="neutral">{totalItems} item</Badge>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* List Item Keranjang */}
            <div className="divide-y divide-slate-100 my-3 max-h-72 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-slate-400 text-xs">
                  Belum ada produk di keranjang. Klik tanda (+) pada produk untuk menambahkan.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-medium text-slate-900 truncate">
                        {item.name}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {formatRupiah(item.price)} × {item.qty} ={' '}
                        <span className="font-semibold text-slate-800">
                          {formatRupiah(item.price * item.qty)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold text-slate-900">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        disabled={item.qty >= item.stock}
                        className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Ringkasan Pembayaran */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Subtotal ({totalItems} item)</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Pajak (0% UMKM)</span>
                <span>Rp 0</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
                <span>Total Bayar</span>
                <span className="text-blue-600">{formatRupiah(totalAmount)}</span>
              </div>

              <div className="pt-3">
                <Button
                  isFullWidth
                  size="lg"
                  disabled={cart.length === 0}
                  onClick={() => setIsSuccessModalOpen(true)}
                >
                  Proses Pembayaran ({formatRupiah(totalAmount)})
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modal Simulasi Transaksi Sukses */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <Card className="max-w-sm w-full p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Pembayaran Berhasil!</h3>
              <p className="text-xs text-slate-500 mt-1">
                Simulasi transaksi selesai. Total {formatRupiah(totalAmount)} tercatat di sistem kasir.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs text-left space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>ID Transaksi:</span>
                <span className="font-mono font-semibold text-slate-800">TRX-DEMO-991</span>
              </div>
              <div className="flex justify-between">
                <span>Metode:</span>
                <span className="font-semibold text-slate-800">TUNAI / QRIS</span>
              </div>
            </div>
            <Button
              isFullWidth
              onClick={() => {
                setIsSuccessModalOpen(false);
                clearCart();
              }}
            >
              Transaksi Baru
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}

