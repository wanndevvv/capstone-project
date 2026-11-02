import React, { useState, useEffect } from 'react';
import { MOCK_PRODUCTS, CATEGORIES as DEFAULT_CATEGORIES } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { exportToCsv } from '../utils/csvExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import {
  Search,
  Plus,
  RefreshCw,
  AlertTriangle,
  History,
  Tag,
  Package,
  Download,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';

const PRODUCTS_STORAGE_KEY = 'frozen_food_azizah_products';
const MOVEMENTS_STORAGE_KEY = 'frozen_food_azizah_stock_movements';
const CATEGORIES_STORAGE_KEY = 'frozen_food_azizah_categories';

const INITIAL_MOVEMENTS = [
  {
    id: 'mov-01',
    date: '2026-11-01T08:30:00.000Z',
    type: 'IN',
    typeName: 'Restok Masuk',
    productName: 'Kanzler Crispy Chicken Nugget',
    sku: 'NGT-CRISP-500',
    quantity: 20,
    actor: 'Ibu Ratna Wati (Owner)',
    note: 'Pasokan mingguan distributor Banjarmasin',
  },
  {
    id: 'mov-02',
    date: '2026-11-01T11:45:00.000Z',
    type: 'OUT',
    typeName: 'Penjualan POS',
    productName: 'Kanzler Beef Wiener Sausage',
    sku: 'SSS-SAPI-500',
    quantity: -3,
    actor: 'Ahmad Hidayat (Kasir)',
    note: 'Transaksi kasir otomatis',
  },
  {
    id: 'mov-03',
    date: '2026-10-31T15:10:00.000Z',
    type: 'ADJUST',
    typeName: 'Koreksi Stok',
    productName: 'Bakso Sapi Urat Super Azizah (Isi 25)',
    sku: 'BKS-SAPI-URAT',
    quantity: -1,
    actor: 'Ibu Ratna Wati (Owner)',
    note: 'Kemasan sobek saat sortir freezer',
  },
];

/**
 * Halaman Manajemen Produk & Stok Lengkap Frozen Food Azizah.
 * Fitur:
 * - Tab 1: Katalog & Restok Cepat Produk
 * - Tab 2: Riwayat Pergerakan Stok / Stock Movement Log (FR-PRD-06)
 * - Tab 3: Kelola Kategori Makanan Beku (FR-PRD-10)
 * - Modal Tambah Produk Baru Lengkap (FR-PRD-01)
 * - Ekspor Riwayat Stok ke CSV
 */
export function ProductsPage() {
  const { isOwner, activeUser } = useAuth();
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'movements' | 'categories'

  // State Produk dengan persistensi localStorage
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return MOCK_PRODUCTS;
  });

  // State Kategori
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return DEFAULT_CATEGORIES;
  });

  // State Riwayat Pergerakan Stok (FR-PRD-06)
  const [movements, setMovements] = useState(() => {
    try {
      const saved = localStorage.getItem(MOVEMENTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback
    }
    return INITIAL_MOVEMENTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
      localStorage.setItem(MOVEMENTS_STORAGE_KEY, JSON.stringify(movements));
      localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
    } catch {
      // Fallback
    }
  }, [products, movements, categories]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Modal Restok
  const [restockProduct, setRestockProduct] = useState(null);
  const [restockAmount, setRestockAmount] = useState('10');
  const [restockNote, setRestockNote] = useState('');

  // Modal Tambah Produk Baru
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    sku: '',
    category: 'nugget-sosis',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '5',
    unit: 'pack 500gr',
    description: '',
    image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&auto=format&fit=crop&q=80',
  });

  // Modal Tambah Kategori
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const filteredProducts = products.filter((p) => {
    const matchCategory =
      selectedCategory === 'all' || p.category === selectedCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  // Konfirmasi Restok Produk
  const handleRestockSubmit = (e) => {
    e.preventDefault();
    if (!restockProduct) return;

    const added = parseInt(restockAmount, 10) || 0;
    if (added <= 0) return;

    // Update stok produk
    setProducts((prev) =>
      prev.map((item) =>
        item.id === restockProduct.id
          ? { ...item, stock: item.stock + added, isAvailable: true }
          : item
      )
    );

    // Catat log pergerakan stok (FR-PRD-06)
    const newLog = {
      id: `mov-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString(),
      type: 'IN',
      typeName: 'Restok Masuk',
      productName: restockProduct.name,
      sku: restockProduct.sku,
      quantity: added,
      actor: `${activeUser?.name || 'Kasir'} (${activeUser?.badge || 'Staff'})`,
      note: restockNote || 'Penambahan stok manual',
    };
    setMovements((prev) => [newLog, ...prev]);

    setRestockProduct(null);
    setRestockAmount('10');
    setRestockNote('');
  };

  // Konfirmasi Tambah Produk Baru (FR-PRD-01)
  const handleAddProductSubmit = (e) => {
    e.preventDefault();
    if (!newProductForm.name || !newProductForm.price) return;

    const matchedCat = categories.find((c) => c.id === newProductForm.category);
    const initialStock = parseInt(newProductForm.stock, 10) || 0;

    const newProd = {
      id: `prod-${Date.now().toString().slice(-4)}`,
      sku: newProductForm.sku || `SKU-${Date.now().toString().slice(-4)}`,
      name: newProductForm.name,
      category: newProductForm.category,
      categoryName: matchedCat ? matchedCat.name : 'Frozen Food',
      price: Number(newProductForm.price) || 0,
      costPrice: Number(newProductForm.costPrice) || Math.round((Number(newProductForm.price) || 0) * 0.8),
      stock: initialStock,
      minStock: parseInt(newProductForm.minStock, 10) || 5,
      unit: newProductForm.unit || 'pack',
      isAvailable: initialStock > 0,
      description: newProductForm.description || 'Pilihan olahan beku higienis Toko Azizah.',
      image: newProductForm.image,
    };

    setProducts((prev) => [newProd, ...prev]);

    // Catat ke movement log
    if (initialStock > 0) {
      setMovements((prev) => [
        {
          id: `mov-${Date.now().toString().slice(-4)}`,
          date: new Date().toISOString(),
          type: 'IN',
          typeName: 'Produk Baru',
          productName: newProd.name,
          sku: newProd.sku,
          quantity: initialStock,
          actor: `${activeUser?.name || 'Owner'} (${activeUser?.badge || 'Owner'})`,
          note: 'Input produk perdana ke katalog',
        },
        ...prev,
      ]);
    }

    setIsAddProductOpen(false);
    setNewProductForm({
      name: '',
      sku: '',
      category: 'nugget-sosis',
      price: '',
      costPrice: '',
      stock: '',
      minStock: '5',
      unit: 'pack 500gr',
      description: '',
      image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&auto=format&fit=crop&q=80',
    });
  };

  // Tambah Kategori Baru (FR-PRD-10)
  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    const id = newCategoryName.toLowerCase().replace(/\s+/g, '-');
    setCategories((prev) => [...prev, { id, name: newCategoryName.trim() }]);
    setNewCategoryName('');
    setIsAddCategoryOpen(false);
  };

  // Ekspor Log Stok ke CSV
  const handleExportMovementsCsv = () => {
    const columns = [
      { key: 'id', label: 'ID Log' },
      { key: 'date', label: 'Waktu' },
      { key: 'typeName', label: 'Jenis Mutasi' },
      { key: 'productName', label: 'Nama Produk' },
      { key: 'sku', label: 'SKU' },
      { key: 'quantity', label: 'Jumlah Unit' },
      { key: 'actor', label: 'Petugas / PIC' },
      { key: 'note', label: 'Catatan' },
    ];
    exportToCsv(
      `riwayat-stok-azizah-${new Date().toISOString().slice(0, 10)}.csv`,
      movements,
      columns
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Katalog Produk & Stok</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola persediaan frozen food, mutasi log stok, dan kategori etalase
          </p>
        </div>

        {/* Tombol Aksi Tambah Produk */}
        <div className="flex items-center gap-2 flex-wrap">
          {isOwner && (
            <Button
              size="sm"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setIsAddProductOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl"
            >
              Tambah Produk Baru
            </Button>
          )}
        </div>
      </div>

      {/* Tab Navigasi Sub-Modul */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/80 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'products'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Package className="w-4 h-4 text-blue-600" />
          <span>Katalog Produk ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'movements'
              ? 'bg-white text-slate-900 shadow-2xs font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4 text-emerald-600" />
          <span>Riwayat Pergerakan Stok ({movements.length})</span>
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'categories'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Tag className="w-4 h-4 text-purple-600" />
            <span>Kategori ({categories.length - 1})</span>
          </button>
        )}
      </div>

      {/* KONTEN TAB 1: KATALOG PRODUK */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          {/* Kartu Ringkasan Stok */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-3.5 border-slate-200 bg-white">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Total Produk
              </div>
              <div className="text-xl font-bold text-slate-900 mt-1">{products.length} SKU</div>
            </Card>

            <Card className="p-3.5 border-slate-200 bg-white">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Stok Aman
              </div>
              <div className="text-xl font-bold text-emerald-600 mt-1">
                {products.filter((p) => p.stock > p.minStock).length} SKU
              </div>
            </Card>

            <Card className="p-3.5 border-slate-200 bg-white">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Stok Menipis
              </div>
              <div className="text-xl font-bold text-amber-600 mt-1">
                {products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length} SKU
              </div>
            </Card>

            <Card className="p-3.5 border-slate-200 bg-white">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Stok Habis
              </div>
              <div className="text-xl font-bold text-rose-600 mt-1">
                {products.filter((p) => p.stock <= 0).length} SKU
              </div>
            </Card>
          </div>

          {/* Peringatan Stok Menipis */}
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
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white shadow-xs'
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
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition-colors bg-white"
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
                      className="rounded-xl font-semibold text-xs"
                    >
                      Restok
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* KONTEN TAB 2: RIWAYAT PERGERAKAN STOK (FR-PRD-06) */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Log Mutasi & Pergerakan Stok</h2>
              <p className="text-xs text-slate-500">Catatan masuk, keluar, dan koreksi stok tersimpan transparan</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportMovementsCsv}
              icon={<Download className="w-4 h-4" />}
              className="text-xs font-semibold rounded-xl"
            >
              Ekspor Log (CSV)
            </Button>
          </div>

          <div className="space-y-2">
            {movements.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      log.type === 'IN'
                        ? 'bg-emerald-50 text-emerald-600'
                        : log.type === 'OUT'
                        ? 'bg-blue-50 text-blue-600'
                        : 'bg-amber-50 text-amber-600'
                    }`}
                  >
                    {log.type === 'IN' ? (
                      <ArrowUpRight className="w-5 h-5" />
                    ) : (
                      <ArrowDownRight className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{log.productName}</span>
                      <Badge
                        variant={
                          log.type === 'IN'
                            ? 'success'
                            : log.type === 'OUT'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {log.typeName}
                      </Badge>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-0.5">
                      PIC: {log.actor} • Catatan: {log.note}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div
                    className={`text-sm font-black ${
                      log.quantity > 0 ? 'text-emerald-600' : 'text-slate-800'
                    }`}
                  >
                    {log.quantity > 0 ? `+${log.quantity}` : log.quantity} unit
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {new Date(log.date).toLocaleString('id-ID')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KONTEN TAB 3: KELOLA KATEGORI (FR-PRD-10) */}
      {activeTab === 'categories' && isOwner && (
        <div className="space-y-4 max-w-2xl">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Kategori Frozen Food</h2>
              <p className="text-xs text-slate-500">Kelola kelompok menu makanan beku di etalase dan POS</p>
            </div>
            <Button
              size="sm"
              onClick={() => setIsAddCategoryOpen(true)}
              icon={<Plus className="w-4 h-4" />}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs"
            >
              Tambah Kategori
            </Button>
          </div>

          <div className="space-y-2">
            {categories
              .filter((c) => c.id !== 'all')
              .map((cat, idx) => (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200/90 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-xs">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="font-bold text-slate-900">{cat.name}</div>
                      <div className="text-slate-400 text-[11px] font-mono">slug: {cat.id}</div>
                    </div>
                  </div>
                  <Badge variant="secondary">
                    {products.filter((p) => p.category === cat.id).length} Produk
                  </Badge>
                </div>
              ))}
          </div>
        </div>
      )}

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

            <Input
              label="Catatan Restok (Opsional)"
              placeholder="Contoh: Pasokan distributor, invoice No. 9102"
              value={restockNote}
              onChange={(e) => setRestockNote(e.target.value)}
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

      {/* Modal Tambah Produk Baru (FR-PRD-01) */}
      <Modal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        title="Tambah Produk Frozen Food Baru"
      >
        <form onSubmit={handleAddProductSubmit} className="space-y-4">
          <Input
            label="Nama Produk"
            placeholder="Contoh: Fiesta Spicy Wing 500gr"
            value={newProductForm.name}
            onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Kode SKU (Opsional)"
              placeholder="Contoh: FST-SPCY-500"
              value={newProductForm.sku}
              onChange={(e) => setNewProductForm({ ...newProductForm, sku: e.target.value })}
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kategori
              </label>
              <select
                value={newProductForm.category}
                onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories
                  .filter((c) => c.id !== 'all')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Harga Jual Konsumen (Rp)"
              type="number"
              placeholder="Contoh: 45000"
              value={newProductForm.price}
              onChange={(e) => setNewProductForm({ ...newProductForm, price: e.target.value })}
              required
            />

            <Input
              label="Harga Modal Beli (Rp)"
              type="number"
              placeholder="Contoh: 38000"
              value={newProductForm.costPrice}
              onChange={(e) => setNewProductForm({ ...newProductForm, costPrice: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Stok Masuk Perdana"
              type="number"
              placeholder="Contoh: 20"
              value={newProductForm.stock}
              onChange={(e) => setNewProductForm({ ...newProductForm, stock: e.target.value })}
              required
            />

            <Input
              label="Satuan Unit"
              placeholder="Contoh: pack 500gr, pcs, dus"
              value={newProductForm.unit}
              onChange={(e) => setNewProductForm({ ...newProductForm, unit: e.target.value })}
            />
          </div>

          <Input
            label="Deskripsi Ringkas"
            placeholder="Kelezatan, saran saji, atau keunggulan produk..."
            value={newProductForm.description}
            onChange={(e) => setNewProductForm({ ...newProductForm, description: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="secondary" type="button" onClick={() => setIsAddProductOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Produk Baru</Button>
          </div>
        </form>
      </Modal>

      {/* Modal Tambah Kategori Baru (FR-PRD-10) */}
      <Modal
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        title="Tambah Kategori Menu Baru"
      >
        <form onSubmit={handleAddCategorySubmit} className="space-y-4">
          <Input
            label="Nama Kategori"
            placeholder="Contoh: Camilan & Siap Goreng"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsAddCategoryOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Tambah Kategori</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
