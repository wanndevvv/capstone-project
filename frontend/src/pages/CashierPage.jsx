import React, { useState } from 'react';
import { CATEGORIES, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  CreditCard,
  Banknote,
  Receipt,
} from 'lucide-react';

/**
 * Halaman Kasir (POS) versi UI/UX Pro Max dengan tata letak desktop lebar
 * dan panel pembayaran terintegrasi yang ergonomis.
 */
export function CashierPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('TUNAI');
  const [cashGiven, setCashGiven] = useState('');
  const [cart, setCart] = useState([
    { ...MOCK_PRODUCTS[0], qty: 2 },
    { ...MOCK_PRODUCTS[1], qty: 1 },
  ]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  // Filter produk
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

  const clearCart = () => {
    setCart([]);
    setCashGiven('');
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const numericCashGiven = Number(cashGiven) || 0;
  const change = Math.max(0, numericCashGiven - totalAmount);

  const handleQuickCash = (amount) => {
    setCashGiven(String(amount));
  };

  return (
    <div className="space-y-6">
      {/* Header Kasir Desktop */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Sistem Kasir Digital (POS)
            </h1>
            <Badge variant="info">Operasional Toko</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Pencatatan transaksi kasir, kalkulasi instan, dan integrasi stok otomatis
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[11px] text-slate-400 font-medium block">Lokasi Kasir</span>
            <span className="text-xs font-semibold text-slate-800">
              Frozen Food Azizah (Bontang)
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <Badge variant="success" showDot>
            Kasir Online
          </Badge>
        </div>
      </div>

      {/* Grid Utama POS: Katalog Kiri + Panel Pesanan Kanan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Kolom Kiri: Katalog Produk (8 Kolom di Layar Lebar) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Bar Kontrol Pencarian & Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Cari nama makanan beku, nugget, sosis, bakso, atau SKU..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4" />}
              />
            </div>
          </div>

          {/* Tab Kategori */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Grid Produk Responsif (4 Kolom di Layar Lebar) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, product.minStock);
              const isOutOfStock = product.stock <= 0;

              return (
                <Card
                  key={product.id}
                  className="flex flex-col justify-between group hover:border-blue-300 hover:shadow-md transition-all duration-200 bg-white"
                >
                  <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <div className="absolute top-2.5 right-2.5">
                      <Badge variant={status.variant} showDot>
                        {status.label}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                    <div>
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">
                        {product.unit}
                      </span>
                      <h3 className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug mt-0.5">
                        {product.name}
                      </h3>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-1">
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          {formatRupiah(product.price)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Sisa: <span className="font-semibold text-slate-700">{product.stock}</span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        disabled={isOutOfStock}
                        onClick={() => addToCart(product)}
                        className="h-9 w-9 p-0 rounded-xl"
                        title={isOutOfStock ? 'Stok habis' : 'Tambah ke keranjang'}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Panel Kasir & Tagihan (4 Kolom di Layar Lebar) */}
        <div className="lg:col-span-4">
          <Card className="p-5 sticky top-20 border-slate-200 bg-white shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Pesanan Aktif</h2>
                  <span className="text-[11px] text-slate-500">{totalItems} item dipilih</span>
                </div>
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

            {/* Daftar Produk di Keranjang */}
            <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  Keranjang kosong. Klik (+) pada produk untuk menambahkan.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-slate-900 truncate">
                        {item.name}
                      </h4>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {formatRupiah(item.price)} × {item.qty} ={' '}
                        <span className="font-bold text-slate-900">
                          {formatRupiah(item.price * item.qty)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-slate-900">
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

            {/* Metode Pembayaran */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <span className="text-xs font-bold text-slate-700 block">Metode Pembayaran</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('TUNAI')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                    paymentMethod === 'TUNAI'
                      ? 'border-blue-600 bg-blue-50/60 text-blue-700 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  Tunai (Cash)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                    paymentMethod === 'QRIS'
                      ? 'border-blue-600 bg-blue-50/60 text-blue-700 shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  QRIS / Transfer
                </button>
              </div>

              {/* Opsi Uang Tunai Cepat */}
              {paymentMethod === 'TUNAI' && (
                <div className="space-y-2 pt-1">
                  <Input
                    label="Uang Diterima dari Pembeli"
                    type="number"
                    placeholder="Contoh: 100000"
                    value={cashGiven}
                    onChange={(e) => setCashGiven(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleQuickCash(totalAmount)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      Uang Pas
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickCash(50000)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      Rp 50.000
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickCash(100000)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      Rp 100.000
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickCash(200000)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700"
                    >
                      Rp 200.000
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Rincian Total & Kembalian */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal ({totalItems} item)</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
              {paymentMethod === 'TUNAI' && numericCashGiven > 0 && (
                <div className="flex justify-between font-medium text-emerald-700">
                  <span>Kembalian</span>
                  <span>{formatRupiah(change)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Akhir</span>
                <span className="text-blue-600 text-lg">{formatRupiah(totalAmount)}</span>
              </div>

              <div className="pt-2">
                <Button
                  isFullWidth
                  size="lg"
                  disabled={cart.length === 0}
                  onClick={() => setIsSuccessModalOpen(true)}
                  icon={<Receipt className="w-5 h-5" />}
                >
                  Selesaikan Transaksi ({formatRupiah(totalAmount)})
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Modal Simulasi Transaksi Sukses */}
      {isSuccessModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <Card className="max-w-md w-full p-6 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Transaksi Kasir Berhasil!</h3>
              <p className="text-xs text-slate-500 mt-1">
                Struk transaksi kasir telah tercatat dan stok produk otomatis terpotong.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-left space-y-2 text-slate-700">
              <div className="flex justify-between">
                <span>No. Struk Transaksi:</span>
                <span className="font-mono font-bold text-slate-900">TRX-20261031-099</span>
              </div>
              <div className="flex justify-between">
                <span>Total Belanja:</span>
                <span className="font-bold text-slate-900">{formatRupiah(totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Metode:</span>
                <span className="font-semibold text-slate-800">{paymentMethod}</span>
              </div>
              {paymentMethod === 'TUNAI' && (
                <div className="flex justify-between">
                  <span>Kembalian:</span>
                  <span className="font-bold text-emerald-600">{formatRupiah(change)}</span>
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                isFullWidth
                onClick={() => alert('Mencetak struk kasir Bluetooth...')}
              >
                Cetak Struk
              </Button>
              <Button
                isFullWidth
                onClick={() => {
                  setIsSuccessModalOpen(false);
                  clearCart();
                }}
              >
                Transaksi Baru
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
