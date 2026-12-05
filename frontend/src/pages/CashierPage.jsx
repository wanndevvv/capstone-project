import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIES } from '../data/mockData';
import { getProductsApi, getCategoriesApi } from '../services/productService';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/useAuth';
import { useTransactions } from '../context/useTransactions';
import { getReceiptSettings } from '../utils/receiptSettings';
import { ReceiptModal } from '../components/layout/ReceiptModal';
import { ActiveRoleBadge } from '../components/ui/ActiveRoleBadge';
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
  AlertCircle,
  Printer,
  ArrowUp,
  ArrowDown,
  PauseCircle,
  PlayCircle,
  X,
} from 'lucide-react';

const PRODUCTS_STORAGE_KEY = 'frozen_food_azizah_products';
const CART_STORAGE_KEY = 'frozen_food_azizah_pos_cart';
const HELD_CARTS_STORAGE_KEY = 'frozen_food_azizah_held_carts';

function generateTransactionId() {
  return `TRX-${Date.now().toString().slice(-8)}`;
}

function getCurrentTimestamp() {
  return new Date().toISOString();
}

function createHoldEntry(items, labelIndex) {
  const totalItemsCount = items.reduce((sum, item) => sum + item.qty, 0);
  const totalAmt = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return {
    id: `hold-${Date.now()}`,
    label: `Antrean #${labelIndex}`,
    createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    items,
    totalItems: totalItemsCount,
    totalAmount: totalAmt,
  };
}

/**
 * Memutar nada konfirmasi audio sintetis (Web Audio API)
 * untuk memberi umpan balik auditif saat transaksi kasir berhasil diselesaikan.
 */
function playSuccessChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Abaikan jika browser membatasi audio sebelum interaksi
  }
}

/**
 * Halaman Kasir (POS) versi UI/UX Pro Max dengan tata letak desktop lebar
 * dan panel pembayaran terintegrasi yang ergonomis.
 * Kolom uang diterima wajib diisi oleh kasir maupun owner sebelum transaksi diselesaikan.
 */
export function CashierPage() {
  const { activeUser } = useAuth();
  const { addTransaction } = useTransactions();

  // Sinkronkan produk dari localStorage dengan fallback data kosong
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });

  const searchSectionRef = useRef(null);
  const cartSectionRef = useRef(null);

  const scrollToCart = () => {
    cartSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToSearch = () => {
    searchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const [categoriesList, setCategoriesList] = useState(CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('TUNAI');
  const [cashGiven, setCashGiven] = useState('');

  // Sinkronisasi data katalog & kategori dari REST API backend
  useEffect(() => {
    let isMounted = true;
    async function fetchCatalogData() {
      try {
        const [apiProds, apiCats] = await Promise.allSettled([
          getProductsApi(),
          getCategoriesApi(),
        ]);
        if (isMounted) {
          if (apiProds.status === 'fulfilled' && Array.isArray(apiProds.value)) {
            setProducts(apiProds.value);
          }
          if (apiCats.status === 'fulfilled' && Array.isArray(apiCats.value) && apiCats.value.length > 0) {
            setCategoriesList(apiCats.value);
          }
        }
      } catch (err) {
        console.info('Katalog produk backend offline, menggunakan data lokal:', err.message);
      }
    }
    fetchCatalogData();

    // Dengarkan event pembaruan produk dari halaman lain
    const handleProductsUpdated = () => {
      try {
        const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setProducts(parsed);
        }
      } catch {
        // Abaikan
      }
    };
    window.addEventListener('products_updated', handleProductsUpdated);

    return () => {
      isMounted = false;
      window.removeEventListener('products_updated', handleProductsUpdated);
    };
  }, []);
  // Keranjang POS selalu diawali KOSONG (murni kosong sampai kasir/owner mengklik produk)
  const [cart, setCart] = useState([]);

  // Antrean pesanan sementara (Hold Cart) — murni sisi frontend & tersimpan di localStorage
  const [heldCarts, setHeldCarts] = useState(() => {
    try {
      const saved = localStorage.getItem(HELD_CARTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Abaikan
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(HELD_CARTS_STORAGE_KEY, JSON.stringify(heldCarts));
    } catch {
      // Abaikan
    }
  }, [heldCarts]);

  const holdCurrentCart = () => {
    if (cart.length === 0) return;
    const newHeld = createHoldEntry(cart, heldCarts.length + 1);
    setHeldCarts((prev) => [newHeld, ...prev]);
    setCart([]);
    setCashGiven('');
  };

  const resumeHeldCart = (heldId) => {
    const target = heldCarts.find((h) => h.id === heldId);
    if (!target) return;

    // Jika keranjang aktif masih berisi barang, tahan otomatis agar tidak hilang
    let updatedHeld = heldCarts.filter((h) => h.id !== heldId);
    if (cart.length > 0) {
      updatedHeld = [createHoldEntry(cart, updatedHeld.length + 1), ...updatedHeld];
    }
    setHeldCarts(updatedHeld);
    setCart(target.items);
    setCashGiven('');
  };

  const discardHeldCart = (heldId) => {
    setHeldCarts((prev) => prev.filter((h) => h.id !== heldId));
  };

  // Bersihkan sisa penyimpanan keranjang lama saat halaman kasir dimuat
  useEffect(() => {
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Abaikan
    }
  }, []);

  // Simpan keranjang ke localStorage saat ada transaksi aktif
  useEffect(() => {
    try {
      if (cart.length > 0) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      } else {
        localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // Fallback
    }
  }, [cart]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [lastCompletedTrx, setLastCompletedTrx] = useState(null);

  // Filter produk dengan pencocokan kategori yang tangguh (UUID, nama, dan slug)
  const filteredProducts = products.filter((product) => {
    const matchCategory = (() => {
      if (selectedCategory === 'all') return true;
      if (product.category === selectedCategory || product.categoryId === selectedCategory) return true;

      const selectedCatObj = categoriesList.find((c) => c.id === selectedCategory);
      const targetName = (selectedCatObj?.name || selectedCategory).toLowerCase().trim();
      const prodCatName = (product.categoryName || '').toLowerCase().trim();

      if (
        prodCatName &&
        (prodCatName === targetName ||
          prodCatName.includes(targetName) ||
          targetName.includes(prodCatName))
      ) {
        return true;
      }

      const cleanTarget = targetName.replace(/[^a-z0-9]/g, '');
      const cleanProdCat = prodCatName.replace(/[^a-z0-9]/g, '');
      if (
        cleanTarget &&
        cleanProdCat &&
        (cleanProdCat.includes(cleanTarget) || cleanTarget.includes(cleanProdCat))
      ) {
        return true;
      }

      const prodCatRaw = String(product.category || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanTarget && prodCatRaw && (prodCatRaw.includes(cleanTarget) || cleanTarget.includes(prodCatRaw))) {
        return true;
      }

      return false;
    })();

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
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // Fallback
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const numericCashGiven = Number(cashGiven) || 0;
  const isCashEntered = String(cashGiven).trim() !== '';
  const isCashSufficient = numericCashGiven >= totalAmount;
  const isPaymentValid = isCashEntered && isCashSufficient;
  const change = Math.max(0, numericCashGiven - totalAmount);

  const handleSelectPaymentMethod = (method) => {
    setPaymentMethod(method);
    if (method === 'QRIS') {
      setCashGiven(String(totalAmount));
    } else {
      setCashGiven('');
    }
  };

  const handleQuickCash = (amount) => {
    setCashGiven(String(amount));
  };

  const handleCompleteTransaction = () => {
    if (cart.length === 0 || !isPaymentValid) return;

    const newTrx = {
      id: generateTransactionId(),
      cashierName: activeUser?.name || 'Kasir',
      date: getCurrentTimestamp(),
      itemsCount: totalItems,
      totalAmount: totalAmount,
      paymentMethod: paymentMethod,
      cashGiven: numericCashGiven,
      change: change,
      status: 'SUKSES',
      items: cart.map((item) => ({
        id: item.id,
        productId: item.id,
        name: item.name,
        qty: item.qty,
        price: item.price,
        subtotal: item.price * item.qty,
      })),
    };

    addTransaction(newTrx);

    // Kurangi sisa stok produk secara persisten di localStorage
    const updatedProducts = products.map((prod) => {
      const cartItem = cart.find((c) => c.id === prod.id);
      if (cartItem) {
        const newStock = Math.max(0, prod.stock - cartItem.qty);
        return { ...prod, stock: newStock, isAvailable: newStock > 0 };
      }
      return prod;
    });
    setProducts(updatedProducts);
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(updatedProducts));
      localStorage.removeItem(CART_STORAGE_KEY);
      window.dispatchEvent(new Event('products_updated'));
    } catch {
      // Fallback
    }

    setLastCompletedTrx(newTrx);
    setIsSuccessModalOpen(true);

    // Ambil preferensi cetak struk kasir
    const cashierSettings = getReceiptSettings();
    if (cashierSettings.soundAlert) {
      playSuccessChime();
    }
    if (cashierSettings.autoPrintReceipt) {
      setIsReceiptModalOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Kasir Desktop */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Terminal Kasir & Penjualan POS
            </h1>
            <Badge variant="neutral">Operasional Toko</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pencatatan pesanan kasir, kalkulasi belanja instan, pembayaran tunai/QRIS, dan cetak struk nota
          </p>
        </div>

        {/* Indikator Status Akun Aktif (Membedakan Owner Aktif & Kasir Aktif) */}
        <ActiveRoleBadge />
      </div>

      {/* Grid Utama POS: Katalog Kiri + Panel Pesanan Kanan (Stretch Layout untuk Sticky Sidebar) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Kolom Kiri: Katalog Produk (8 Kolom di Layar Lebar) */}
        <div className="md:col-span-7 lg:col-span-8 space-y-5">
          {/* Bar Kontrol Pencarian & Filter */}
          <div ref={searchSectionRef} className="flex flex-col sm:flex-row gap-3 scroll-mt-6">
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
            {categoriesList.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Grid Produk POS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, product.minStock);
              const isOutOfStock = product.stock <= 0;
              const cartItem = cart.find((i) => i.id === product.id);

              return (
                <Card
                  key={product.id}
                  className={`p-3 flex flex-col justify-between group transition-all duration-200 relative ${isOutOfStock ? 'opacity-60 bg-slate-50 dark:bg-slate-800/50' : 'hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                    }`}
                >
                  <div>
                    <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-2.5">
                      <img
                        src={product.image || product.imageUrl || '/logo-azizah.png'}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/logo-azizah.png';
                        }}
                      />
                      <div className="absolute top-2 right-2">
                        <Badge variant={status.variant} showDot>
                          {status.label}
                        </Badge>
                      </div>
                      {cartItem && (
                        <div className="absolute top-2 left-2 bg-blue-600 text-white font-bold text-xs w-6 h-6 rounded-lg flex items-center justify-center shadow-xs">
                          {cartItem.qty}
                        </div>
                      )}
                    </div>

                    <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider block">
                      {product.unit}
                    </span>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1 mt-0.5">
                      {product.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                      SKU: {product.sku}
                    </p>
                  </div>

                  <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {formatRupiah(product.price)}
                      </div>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                        Stok: {product.stock}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => addToCart(product)}
                      className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-600 dark:hover:bg-blue-600 text-blue-600 dark:text-blue-400 hover:text-white dark:hover:text-white flex items-center justify-center transition-all disabled:opacity-40 shadow-2xs"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Panel Kasir & Keranjang (Sticky di Bawah Header saat Discroll di Layar Laptop/Desktop) */}
        <div ref={cartSectionRef} className="md:col-span-5 lg:col-span-4 scroll-mt-24">
          <div className="md:sticky md:top-24 lg:top-28 space-y-4">
            <Card className="p-4 sm:p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm space-y-4 md:max-h-[calc(100vh-8rem)] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700 gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">Keranjang Belanja</h3>
                  <span className="text-xs text-slate-400 dark:text-slate-500">{totalItems} item dipilih</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={scrollToSearch}
                  className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  title="Kembali ke kolom cari produk"
                >
                  <ArrowUp className="w-3 h-3" />
                  <span>Cari Produk</span>
                </button>

                {cart.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={holdCurrentCart}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-[11px] font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                      title="Tahan pesanan sementara untuk melayani pembeli berikutnya"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Tahan</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="text-xs text-rose-600 hover:text-rose-700 font-medium"
                    >
                      Kosongkan
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Antrean Pesanan Sementara (Hold Cart) */}
            {heldCarts.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-900 dark:text-amber-300">
                  <span>Antrean Ditahan ({heldCarts.length})</span>
                  <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                    Klik Lanjutkan untuk bayar
                  </span>
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-0.5">
                  {heldCarts.map((held) => (
                    <div
                      key={held.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-slate-700 text-[11px]"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                          {held.label} · {held.createdAt}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {held.totalItems} item · {formatRupiah(held.totalAmount)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => resumeHeldCart(held.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-semibold text-[10px]"
                          title="Lanjutkan pesanan ini"
                        >
                          <PlayCircle className="w-3 h-3" />
                          <span>Lanjutkan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => discardHeldCart(held.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600"
                          title="Hapus antrean ditahan"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Daftar Produk di Keranjang */}
            <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-56 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  Keranjang kosong. Klik (+) pada produk untuk menambahkan.
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </h4>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatRupiah(item.price)} × {item.qty} ={' '}
                        <span className="font-bold text-slate-900 dark:text-slate-200">
                          {formatRupiah(item.price * item.qty)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-slate-900 dark:text-white">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        disabled={item.qty >= item.stock}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="w-7 h-7 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Metode Pembayaran */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2.5">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">Metode Pembayaran</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectPaymentMethod('TUNAI')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${paymentMethod === 'TUNAI'
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                    }`}
                >
                  <Banknote className="w-4 h-4" />
                  Tunai (Cash)
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPaymentMethod('QRIS')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-semibold transition-all ${paymentMethod === 'QRIS'
                      ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 shadow-2xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80'
                    }`}
                >
                  <CreditCard className="w-4 h-4" />
                  QRIS / Transfer
                </button>
              </div>

              {/* Input Uang Diterima (Wajib Diisi oleh Kasir maupun Owner) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Uang Diterima dari Pembeli <span className="text-rose-600 font-bold">*Wajib Diisi</span>
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">Total: {formatRupiah(totalAmount)}</span>
                </div>

                <Input
                  type="number"
                  placeholder="Masukkan nominal uang (cth: 100000)"
                  value={cashGiven}
                  onChange={(e) => setCashGiven(e.target.value)}
                  className={!isCashEntered ? 'border-amber-300 focus:border-amber-500' : (!isCashSufficient ? 'border-rose-400 focus:border-rose-500' : 'border-emerald-400 focus:border-emerald-500')}
                />

                {/* Pesan Validasi Kolom Uang Wajib Diisi */}
                {!isCashEntered && cart.length > 0 && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Kolom uang diterima wajib diisi oleh kasir atau owner.</span>
                  </p>
                )}

                {isCashEntered && !isCashSufficient && cart.length > 0 && (
                  <p className="text-[11px] text-rose-600 font-medium flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Nominal uang kurang {formatRupiah(totalAmount - numericCashGiven)} dari total belanja.</span>
                  </p>
                )}

                {isCashEntered && isCashSufficient && cart.length > 0 && (
                  <p className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Nominal valid. Kembalian: {formatRupiah(change)}</span>
                  </p>
                )}

                {/* Tombol Nominal Cepat */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleQuickCash(totalAmount)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    Uang Pas
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCash(50000)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    Rp 50.000
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCash(100000)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    Rp 100.000
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickCash(200000)}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                  >
                    Rp 200.000
                  </button>
                </div>
              </div>
            </div>

            {/* Rincian Total & Kembalian */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal ({totalItems} item)</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>
              {numericCashGiven > 0 && (
                <div className="flex justify-between font-medium text-emerald-700 dark:text-emerald-400">
                  <span>Kembalian</span>
                  <span>{formatRupiah(change)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-100 dark:border-slate-700">
                <span>Total Akhir</span>
                <span className="text-blue-600 dark:text-blue-400 text-lg">{formatRupiah(totalAmount)}</span>
              </div>

              <div className="pt-2">
                <Button
                  isFullWidth
                  size="lg"
                  disabled={cart.length === 0 || !isPaymentValid}
                  onClick={handleCompleteTransaction}
                  icon={<Receipt className="w-5 h-5" />}
                >
                  Selesaikan Transaksi ({formatRupiah(totalAmount)})
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>

      {/* Modal Simulasi Transaksi Sukses */}
      {isSuccessModalOpen && lastCompletedTrx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <Card className="max-w-md w-full p-6 text-center space-y-4 border-slate-200 dark:border-slate-700">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Transaksi Kasir Berhasil!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Struk transaksi kasir telah tercatat di riwayat penjualan toko.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-xs text-left space-y-2 text-slate-700 dark:text-slate-300">
              <div className="flex justify-between">
                <span>No. Struk Transaksi:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{lastCompletedTrx.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Kasir / Petugas:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{lastCompletedTrx.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Belanja:</span>
                <span className="font-bold text-slate-900 dark:text-white">{formatRupiah(lastCompletedTrx.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Metode:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{lastCompletedTrx.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span>Uang Diterima:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{formatRupiah(lastCompletedTrx.cashGiven)}</span>
              </div>
              <div className="flex justify-between">
                <span>Kembalian:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatRupiah(lastCompletedTrx.change)}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                isFullWidth
                icon={<Printer className="w-4 h-4" />}
                onClick={() => setIsReceiptModalOpen(true)}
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

      {/* Tombol Pintasan Cepat Khusus Layar Mobile / Tablet (Berada di atas tombol AI agar tidak bertumpuk) */}
      <div className="md:hidden fixed bottom-36 right-4 z-40 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={scrollToSearch}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/95 dark:bg-slate-800/95 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-semibold shadow-md backdrop-blur-xs transition-transform active:scale-95"
          title="Kembali ke atas ke kolom pencarian produk"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>Cari Produk</span>
        </button>

        <button
          type="button"
          onClick={scrollToCart}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs font-bold shadow-lg transition-transform active:scale-95"
          title="Lompat langsung ke panel keranjang & pembayaran"
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Keranjang ({totalItems})</span>
          {totalAmount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[11px]">
              {formatRupiah(totalAmount)}
            </span>
          )}
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Modal Cetak Struk Fisik & WhatsApp */}
      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        transaction={lastCompletedTrx}
      />
    </div>
  );
}
