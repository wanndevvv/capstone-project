import React, { useState, useEffect, useRef } from 'react';
import { CATEGORIES as DEFAULT_CATEGORIES } from '../data/mockData';
import {
  getProductsApi,
  getCategoriesApi,
  createCategoryApi,
  deleteCategoryApi,
  createProductApi,
  updateProductApi,
  deleteProductApi,
  restockProductApi,
  adjustStockApi,
  getStockMovementsApi,
} from '../services/productService';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { compressImageToWebP } from '../utils/imageCompressor';
import { exportToCsv } from '../utils/csvExport';
import { exportToExcelTable } from '../utils/excelExport';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { ImageCropperModal } from '../components/ui/ImageCropperModal';
import { ActiveRoleBadge } from '../components/ui/ActiveRoleBadge';
import {
  Search,
  Plus,
  RefreshCw,
  AlertTriangle,
  History,
  Tag,
  Package,
  ArrowDownRight,
  ArrowUpRight,
  Edit3,
  Trash2,
  Upload,
  SlidersHorizontal,
  AlertCircle,
  FileSpreadsheet,
  PlusCircle,
  MinusCircle,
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
 * - CRUD Produk Penuh: Tambah Produk, Edit Produk, Hapus Produk
 * - Upload & Crop Gambar Produk interaktif (ImageCropperModal rasio 4:3)
 * - CRUD Stok: Restok Masuk (IN), Buang / Kurangi Stok Rusak (OUT), Opname Fisik (ADJUST)
 * - Riwayat Log Mutasi Stok Transparan (Stock Movement Ledger)
 * - Kelola Kategori Makanan Beku
 * - Ekspor Log Stok ke CSV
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
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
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

  // State Riwayat Pergerakan Stok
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
      window.dispatchEvent(new Event('products_updated'));
    } catch {
      // Fallback
    }
  }, [products, movements, categories]);

  // Sinkronisasi data katalog produk & kategori dari REST API backend
  useEffect(() => {
    let isMounted = true;
    async function loadCatalogFromBackend() {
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
            setCategories(apiCats.value);
          }
        }
      } catch (err) {
        console.info('Katalog produk backend offline, menggunakan data lokal:', err.message);
      }
    }
    loadCatalogFromBackend();
    return () => {
      isMounted = false;
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Sinkronkan riwayat mutasi stok dari database backend saat tab mutasi aktif
  useEffect(() => {
    let isMounted = true;
    if (activeTab === 'movements') {
      getStockMovementsApi({ limit: 100 }).then((data) => {
        if (isMounted && Array.isArray(data)) {
          setMovements(data);
        }
      }).catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [activeTab]);

  // ==========================================
  // STATE MODAL RESTOK & KELOLA STOK
  // ==========================================
  const [stockProduct, setStockProduct] = useState(null);
  const [stockMode, setStockMode] = useState('IN'); // 'IN' | 'OUT' | 'ADJUST'
  const [stockAmount, setStockAmount] = useState('10');
  const [stockNote, setStockNote] = useState('');
  const [stockError, setStockError] = useState('');
  const [isStockSubmitting, setIsStockSubmitting] = useState(false);

  // ==========================================
  // STATE MODAL TAMBAH PRODUK BARU
  // ==========================================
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

  // ==========================================
  // STATE MODAL EDIT PRODUK
  // ==========================================
  const [editingProduct, setEditingProduct] = useState(null);
  const [editProductForm, setEditProductForm] = useState({
    name: '',
    sku: '',
    category: 'nugget-sosis',
    price: '',
    costPrice: '',
    stock: '',
    minStock: '5',
    unit: 'pack 500gr',
    description: '',
    image: '',
  });

  // ==========================================
  // STATE MODAL HAPUS PRODUK
  // ==========================================
  const [deletingProduct, setDeletingProduct] = useState(null);

  // ==========================================
  // STATE UPLOAD & CROP GAMBAR
  // ==========================================
  const [isCropperOpen, setIsCropperOpen] = useState(false);
  const [cropImageRawSrc, setCropImageRawSrc] = useState(null);
  const [cropTargetForm, setCropTargetForm] = useState('add'); // 'add' | 'edit'
  const fileInputRef = useRef(null);

  // ==========================================
  // STATE MODAL KATEGORI
  // ==========================================
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [deletingCategory, setDeletingCategory] = useState(null);

  // Filter Produk berdasarkan kategori dan query pencarian
  const filteredProducts = products.filter((p) => {
    const matchCategory =
      selectedCategory === 'all' ||
      p.category === selectedCategory ||
      p.categoryId === selectedCategory;
    const matchSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  // ==========================================
  // HANDLER UPLOAD & CROP FOTO PRODUK
  // ==========================================
  const handleTriggerImageUpload = (target) => {
    setCropTargetForm(target);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setCropImageRawSrc(reader.result);
      setIsCropperOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCroppedImage = async (croppedDataUrl) => {
    try {
      // Pastikan gambar dikonversi ke format WebP terkompresi sebelum dikirim ke database
      const optimizedWebP = await compressImageToWebP(croppedDataUrl, 600, 0.82);
      if (cropTargetForm === 'add') {
        setNewProductForm((prev) => ({ ...prev, image: optimizedWebP }));
      } else if (cropTargetForm === 'edit') {
        setEditProductForm((prev) => ({ ...prev, image: optimizedWebP }));
      }
    } catch {
      // Fallback data URL asli jika kompresi gagal
      if (cropTargetForm === 'add') {
        setNewProductForm((prev) => ({ ...prev, image: croppedDataUrl }));
      } else if (cropTargetForm === 'edit') {
        setEditProductForm((prev) => ({ ...prev, image: croppedDataUrl }));
      }
    }
    setIsCropperOpen(false);
    setCropImageRawSrc(null);
  };

  // ==========================================
  // HANDLER SUBMIT RESTOK & ATUR STOK (CRUD STOK)
  // ==========================================
  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!stockProduct) return;

    const val = parseInt(stockAmount, 10);
    // Pada mode opname fisik, angka 0 diperbolehkan jika stok fisik memang habis
    if (isNaN(val) || (stockMode === 'ADJUST' ? val < 0 : val <= 0)) return;

    let newStock = stockProduct.stock;
    let quantityDelta = 0;
    let type = 'IN';
    let typeName = 'Restok Masuk';

    if (stockMode === 'IN') {
      quantityDelta = val;
      newStock = stockProduct.stock + val;
      type = 'IN';
      typeName = 'Restok Masuk';
    } else if (stockMode === 'OUT') {
      quantityDelta = -Math.min(stockProduct.stock, val);
      newStock = Math.max(0, stockProduct.stock - val);
      type = 'OUT';
      typeName = 'Koreksi/Buang Rusak';
    } else if (stockMode === 'ADJUST') {
      quantityDelta = val - stockProduct.stock;
      newStock = Math.max(0, val);
      type = 'ADJUST';
      typeName = 'Penyesuaian Fisik (Opname)';
    }

    setStockError('');
    setIsStockSubmitting(true);

    // Kirim langsung ke endpoint resmi restock atau adjust backend agar tercatat di tabel stock_movements
    try {
      const cleanNote = stockNote && stockNote.trim().length >= 3 ? stockNote.trim() : '';
      if (stockMode === 'IN') {
        await restockProductApi({
          productId: stockProduct.id,
          quantity: val,
          purchasePrice: stockProduct.costPrice || undefined,
          note: cleanNote || 'Restok masuk distributor',
        });
      } else {
        await adjustStockApi({
          productId: stockProduct.id,
          actualStock: newStock,
          reason:
            cleanNote ||
            (stockMode === 'OUT'
              ? 'Pemusnahan stok rusak/kedaluwarsa'
              : 'Penyesuaian stok opname fisik'),
        });
      }

      // Update produk di state lokal setelah backend berhasil menyimpan
      setProducts((prev) =>
        prev.map((item) =>
          item.id === stockProduct.id
            ? { ...item, stock: newStock, isAvailable: newStock > 0 }
            : item
        )
      );

      // Sinkronkan riwayat mutasi dari database PostgreSQL
      const refreshedMovements = await getStockMovementsApi({ limit: 100 });
      if (Array.isArray(refreshedMovements)) {
        setMovements(refreshedMovements);
      }

      setStockProduct(null);
      setStockAmount('10');
      setStockNote('');
    } catch (err) {
      // Jika ditolak backend (misal 401/403/400), tampilkan pesan error tanpa memalsukan log
      if (err.status) {
        setStockError(err.message || 'Gagal mencatat perubahan stok ke database.');
        setIsStockSubmitting(false);
        return;
      }

      // Fallback offline hanya jika server benar-benar tidak dapat dihubungi
      setProducts((prev) =>
        prev.map((item) =>
          item.id === stockProduct.id
            ? { ...item, stock: newStock, isAvailable: newStock > 0 }
            : item
        )
      );
      const newLog = {
        id: `mov-${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString(),
        type,
        typeName,
        productName: stockProduct.name,
        sku: stockProduct.sku,
        quantity: quantityDelta,
        actor: `${activeUser?.name || 'Staf'} (${activeUser?.badge || 'Kasir'})`,
        note: stockNote || (stockMode === 'OUT' ? 'Pemusnahan stok rusak/kedaluwarsa' : 'Penyesuaian stok'),
      };
      setMovements((prev) => [newLog, ...prev]);
      setStockProduct(null);
      setStockAmount('10');
      setStockNote('');
    } finally {
      setIsStockSubmitting(false);
    }
  };

  // ==========================================
  // HANDLER TAMBAH PRODUK BARU (CREATE)
  // ==========================================
  const handleOpenAddProduct = () => {
    const firstValidCatId = categories.find((c) => c.id !== 'all')?.id || '';
    const isCurrentValid = categories.some(
      (c) => c.id !== 'all' && (c.id === newProductForm.category || c.name === newProductForm.category)
    );
    if (!isCurrentValid && firstValidCatId) {
      setNewProductForm((prev) => ({ ...prev, category: firstValidCatId }));
    }
    setIsAddProductOpen(true);
  };

  const handleAddProductSubmit = async (e) => {
    e.preventDefault();
    if (!newProductForm.name || !newProductForm.price) return;

    const firstValidCat = categories.find((c) => c.id !== 'all');
    const matchedCat =
      categories.find(
        (c) => c.id !== 'all' && (c.id === newProductForm.category || c.name === newProductForm.category)
      ) || firstValidCat;
    const resolvedCategoryId = matchedCat ? matchedCat.id : newProductForm.category;
    const initialStock = parseInt(newProductForm.stock, 10) || 0;

    const newProd = {
      name: newProductForm.name,
      sku: newProductForm.sku || `SKU-${Date.now().toString().slice(-4)}`,
      categoryId: resolvedCategoryId,
      category: resolvedCategoryId,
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

    // 1. Simpan ke database via REST API backend
    const saved = await createProductApi(newProd);

    // 2. Perbarui state lokal langsung dengan hasil resmi dari database (tanpa fetch ulang ganda)
    setProducts((prev) => [saved, ...prev.filter((item) => item.id !== saved.id)]);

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
          note: 'Pendaftaran produk perdana ke katalog dan database',
        },
        ...prev,
      ]);
    }

    setIsAddProductOpen(false);
    const defaultCatId = categories.find((c) => c.id !== 'all')?.id || 'Indomina';
    setNewProductForm({
      name: '',
      sku: '',
      category: defaultCatId,
      price: '',
      costPrice: '',
      stock: '',
      minStock: '5',
      unit: 'pack 500gr',
      description: '',
      image: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&auto=format&fit=crop&q=80',
    });
  };

  // ==========================================
  // HANDLER EDIT PRODUK (UPDATE)
  // ==========================================
  const handleOpenEditProduct = (product) => {
    setEditingProduct(product);
    setEditProductForm({
      name: product.name,
      sku: product.sku,
      category: product.category,
      price: product.price.toString(),
      costPrice: (product.costPrice || Math.round(product.price * 0.8)).toString(),
      stock: product.stock.toString(),
      minStock: (product.minStock || 5).toString(),
      unit: product.unit,
      description: product.description || '',
      image: product.image,
    });
  };

  const handleEditProductSubmit = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;

    const matchedCat = categories.find(
      (c) => c.id === editProductForm.category || c.name === editProductForm.category
    );
    const newStockVal = parseInt(editProductForm.stock, 10) || 0;
    const oldStockVal = editingProduct.stock;

    const updatedProduct = {
      ...editingProduct,
      name: editProductForm.name,
      sku: editProductForm.sku,
      categoryId: editProductForm.category,
      category: editProductForm.category,
      categoryName: matchedCat ? matchedCat.name : editingProduct.categoryName,
      price: Number(editProductForm.price) || 0,
      costPrice: Number(editProductForm.costPrice) || Math.round((Number(editProductForm.price) || 0) * 0.8),
      stock: newStockVal,
      minStock: parseInt(editProductForm.minStock, 10) || 5,
      unit: editProductForm.unit,
      description: editProductForm.description,
      image: editProductForm.image,
      isAvailable: newStockVal > 0,
    };

    setProducts((prev) =>
      prev.map((item) => (item.id === editingProduct.id ? updatedProduct : item))
    );

    // Kirim pembaruan data produk ke database backend dan perbarui state dengan hasil resmi
    const savedUpdate = await updateProductApi(editingProduct.id, updatedProduct);
    if (savedUpdate) {
      setProducts((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? savedUpdate : item))
      );
    }

    // Jika terjadi perubahan nilai stok langsung saat edit produk, catat ke log
    if (newStockVal !== oldStockVal) {
      const diff = newStockVal - oldStockVal;
      setMovements((prev) => [
        {
          id: `mov-${Date.now().toString().slice(-4)}`,
          date: new Date().toISOString(),
          type: diff > 0 ? 'IN' : 'ADJUST',
          typeName: 'Edit Produk (Koreksi Stok)',
          productName: updatedProduct.name,
          sku: updatedProduct.sku,
          quantity: diff,
          actor: `${activeUser?.name || 'Admin'} (${activeUser?.badge || 'Staff'})`,
          note: `Koreksi stok saat edit data produk dari ${oldStockVal} ke ${newStockVal}`,
        },
        ...prev,
      ]);
    }

    setEditingProduct(null);
  };

  // ==========================================
  // HANDLER HAPUS PRODUK (DELETE)
  // ==========================================
  const handleConfirmDeleteProduct = async () => {
    if (!deletingProduct) return;

    // Hapus dari state produk
    setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));

    // Sinkronkan penghapusan produk ke backend database
    await deleteProductApi(deletingProduct.id);

    // Catat mutasi penghapusan stok keluar
    if (deletingProduct.stock > 0) {
      setMovements((prev) => [
        {
          id: `mov-${Date.now().toString().slice(-4)}`,
          date: new Date().toISOString(),
          type: 'OUT',
          typeName: 'Hapus Produk',
          productName: deletingProduct.name,
          sku: deletingProduct.sku,
          quantity: -deletingProduct.stock,
          actor: `${activeUser?.name || 'Owner'} (${activeUser?.badge || 'Owner'})`,
          note: `Produk dihapus permanen dari sistem toko (${deletingProduct.stock} unit dikeluarkan)`,
        },
        ...prev,
      ]);
    }

    setDeletingProduct(null);
  };

  // ==========================================
  // HANDLER KATEGORI & EKSPOR CSV
  // ==========================================
  const handleAddCategorySubmit = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    const savedCat = await createCategoryApi(newCategoryName.trim());
    setCategories((prev) => [...prev, savedCat]);
    setNewCategoryName('');
    setIsAddCategoryOpen(false);

    // Refresh kategori dari backend
    getCategoriesApi().then((cats) => {
      if (Array.isArray(cats) && cats.length > 0) setCategories(cats);
    });
  };

  const handleConfirmDeleteCategory = async () => {
    if (!deletingCategory) return;
    const catId = deletingCategory.id;

    await deleteCategoryApi(catId);
    setCategories((prev) => prev.filter((c) => c.id !== catId));
    setDeletingCategory(null);
  };

  // Ekspor Log Mutasi Stok ke Excel Berwarna (.xls)
  const handleExportMovementsExcel = () => {
    const summaryCards = [
      { label: 'Total Log Pergerakan', value: `${movements.length} Catatan` },
      { label: 'Mutasi Masuk (IN)', value: `${movements.filter((m) => m.type === 'IN').length} Log` },
      { label: 'Mutasi Keluar (OUT)', value: `${movements.filter((m) => m.type === 'OUT').length} Log` },
    ];

    const columns = [
      { key: 'id', label: 'ID Log', align: 'left', width: 120 },
      { key: 'date', label: 'Waktu Mutasi', align: 'left', width: 160 },
      { key: 'typeName', label: 'Jenis Mutasi', align: 'center', isBadge: true, width: 130 },
      { key: 'productName', label: 'Nama Produk Makanan Beku', align: 'left', width: 220 },
      { key: 'sku', label: 'Kode SKU', align: 'center', width: 120 },
      { key: 'quantity', label: 'Perubahan Unit', align: 'right', width: 120 },
      { key: 'actor', label: 'Petugas / PIC', align: 'left', width: 160 },
      { key: 'note', label: 'Catatan Mutasi', align: 'left', width: 220 },
    ];

    const rows = movements.map((m) => ({
      id: m.id,
      date: new Date(m.date).toLocaleString('id-ID'),
      typeName: m.typeName,
      productName: m.productName,
      sku: m.sku,
      quantity: m.quantity > 0 ? `+${m.quantity} unit` : `${m.quantity} unit`,
      actor: m.actor,
      note: m.note,
    }));

    exportToExcelTable({
      filename: `riwayat-pergerakan-stok-azizah-${new Date().toISOString().slice(0, 10)}`,
      title: 'LAPORAN LOG PERGERAKAN & MUTASI STOK',
      subtitle: 'Toko Frozen Food Azizah Lupak Dalam, Kapuas Kuala',
      summaryCards,
      columns,
      rows,
    });
  };

  const _handleExportMovementsCsv = () => {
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
      {/* Input File Tersembunyi untuk Upload Foto Produk */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageFileChange}
        accept="image/*"
        className="hidden"
      />

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Katalog Produk & Persediaan Stok
            </h1>
            <Badge variant="info">Inventaris Toko</Badge>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Kelola master data produk makanan beku, pantau batas stok minimum freezer, dan lakukan penyesuaian mutasi fisik
          </p>
        </div>

        {/* Tombol Aksi Header & Status Pengguna Aktif */}
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <ActiveRoleBadge />
          <Button
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={handleOpenAddProduct}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-xs"
          >
            Tambah Produk Baru
          </Button>
        </div>
      </div>

      {/* Tab Navigasi Sub-Modul (Sejajar Rapi di Semua Ukuran Layar) */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200/80 dark:border-slate-700 overflow-x-auto max-w-full">
        <button
          type="button"
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'products'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Package className="w-4 h-4 text-blue-600 shrink-0" />
          <span>Katalog Produk ({products.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'movements'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Riwayat Pergerakan Stok ({movements.length})</span>
        </button>

        {isOwner && (
          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'categories'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Tag className="w-4 h-4 text-purple-600 shrink-0" />
            <span>Kategori ({categories.filter((c) => c.id !== 'all').length})</span>
          </button>
        )}
      </div>

      {/* KONTEN TAB 1: KATALOG PRODUK */}
      {activeTab === 'products' && (
        <div className="space-y-5">
          {/* Kartu Ringkasan Stok */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Card className="p-3.5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Total Produk
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">{products.length} SKU</div>
            </Card>

            <Card className="p-3.5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Stok Aman
              </div>
              <div className="text-xl font-bold text-emerald-600 mt-1">
                {products.filter((p) => p.stock > p.minStock).length} SKU
              </div>
            </Card>

            <Card className="p-3.5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
              <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Stok Menipis
              </div>
              <div className="text-xl font-bold text-amber-600 mt-1">
                {products.filter((p) => p.stock > 0 && p.stock <= p.minStock).length} SKU
              </div>
            </Card>

            <Card className="p-3.5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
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
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 dark:text-amber-200">
                <span className="font-bold">Perhatian Stok:</span> Terdapat{' '}
                {lowStockProducts.length} produk dengan stok kritis atau habis. Segera lakukan restok ke distributor.
              </div>
            </div>
          )}

          {/* Filter Pencarian dan Kategori */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Cari nama produk atau kode SKU..."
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
                  className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${selectedCategory === cat.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Daftar Produk Card dengan Aksi CRUD Lengkap */}
          <div className="space-y-3">
            {filteredProducts.map((p) => {
              const status = getStockStatus(p.stock, p.minStock);

              return (
                <Card key={p.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-600 transition-colors bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 shadow-2xs rounded-2xl"
                >
                  {/* Bagian Kiri: Thumbnail & Metadata Produk */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={p.image || p.imageUrl || '/logo-azizah.png'}
                      alt={p.name}
                      className="w-16 h-16 rounded-xl object-cover bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/logo-azizah.png';
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {p.sku}
                        </span>
                        <Badge variant={status.variant} showDot>
                          {status.label}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">
                        {p.name}
                      </h3>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Kategori: <span className="text-slate-700 dark:text-slate-300 font-medium">{p.categoryName}</span> • Unit: {p.unit}
                      </div>
                    </div>
                  </div>

                  {/* Bagian Kanan: Harga, Stok, dan Tombol CRUD */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div className="sm:text-right shrink-0">
                      <div className="text-sm font-bold text-slate-900">
                        {formatRupiah(p.price)}
                      </div>
                      <div className="text-xs text-slate-500">
                        Sisa Stok: <span className="font-bold text-slate-800 dark:text-slate-200">{p.stock} unit</span>
                      </div>
                    </div>

                    {/* Tombol Aksi: Atur Stok, Edit, Hapus */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<RefreshCw className="w-3.5 h-3.5 text-blue-600" />}
                        onClick={() => {
                          setStockProduct(p);
                          setStockMode('IN');
                          setStockAmount('10');
                          setStockNote('');
                        }}
                        className="rounded-xl font-semibold text-xs border-blue-200 dark:border-blue-900/60 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-blue-700 dark:text-blue-300"
                        title="Atur, tambah, atau buang stok rusak"
                      >
                        Atur Stok
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Edit3 className="w-3.5 h-3.5 text-slate-600" />}
                        onClick={() => handleOpenEditProduct(p)}
                        className="rounded-xl font-semibold text-xs border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        title="Ubah detail harga, deskripsi, atau foto produk"
                      >
                        Edit
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        icon={<Trash2 className="w-3.5 h-3.5 text-rose-500" />}
                        onClick={() => setDeletingProduct(p)}
                        className="rounded-xl font-semibold text-xs border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400"
                        title="Hapus produk dari etalase"
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* KONTEN TAB 2: RIWAYAT PERGERAKAN STOK */}
      {activeTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Log Mutasi & Pergerakan Stok</h2>
              <p className="text-xs text-slate-500">Catatan masuk, keluar, koreksi, dan pemusnahan stok tersimpan transparan</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportMovementsExcel}
              icon={<FileSpreadsheet className="w-4 h-4 text-emerald-600" />}
              className="text-xs font-semibold rounded-xl border-emerald-200 bg-emerald-50/50 text-emerald-800 hover:bg-emerald-100/70 shadow-2xs"
            >
              Ekspor Excel (.xls)
            </Button>
          </div>

          <div className="space-y-2">
            {movements.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${log.type === 'IN'
                        ? 'bg-emerald-50 text-emerald-600'
                        : log.type === 'OUT'
                          ? 'bg-rose-50 text-rose-600'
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
                      <span className="font-bold text-slate-900 dark:text-white">{log.productName}</span>
                      <Badge
                        variant={
                          log.type === 'IN'
                            ? 'success'
                            : log.type === 'OUT'
                              ? 'danger'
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
                    className={`text-sm font-black ${log.quantity > 0
                        ? 'text-emerald-600'
                        : log.quantity < 0
                          ? 'text-rose-600'
                          : 'text-slate-800'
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

      {/* KONTEN TAB 3: KELOLA KATEGORI */}
      {activeTab === 'categories' && isOwner && (
        <div className="space-y-4 max-w-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-700">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Kategori Frozen Food</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Kelola kelompok menu makanan beku di etalase dan POS</p>
            </div>
            <Button
              size="sm"
              onClick={() => setIsAddCategoryOpen(true)}
              icon={<Plus className="w-4 h-4" />}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-xs self-start sm:self-auto shrink-0 shadow-xs"
            >
              Tambah Kategori
            </Button>
          </div>

          <div className="space-y-2.5">
            {categories
              .filter((c) => c.id !== 'all')
              .map((cat, idx) => {
                const count = products.filter(
                  (p) =>
                    p.category === cat.id ||
                    p.categoryId === cat.id ||
                    p.categoryName?.toLowerCase() === cat.name?.toLowerCase()
                ).length;

                return (
                  <div
                    key={cat.id}
                    className="p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 shadow-2xs flex items-center justify-between gap-3 text-xs transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 border border-slate-200/60 dark:border-slate-700">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white text-sm truncate">{cat.name}</div>
                        <div className="text-slate-400 dark:text-slate-500 text-[11px] truncate">
                          Varian Menu Makanan Beku UMKM
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 whitespace-nowrap shadow-2xs">
                        {count} Produk
                      </span>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => setDeletingCategory(cat)}
                          className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 dark:hover:border-rose-900 flex items-center justify-center transition-colors shrink-0"
                          title="Hapus Kategori"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MODAL 1: ATUR STOK (RESTOK MASUK / BUANG RUSAK / OPNAME)  */}
      {/* ========================================================= */}
      <Modal
        isOpen={Boolean(stockProduct)}
        onClose={() => {
          setStockError('');
          setStockProduct(null);
        }}
        title="Kelola & Penyesuaian Stok"
      >
        {stockProduct && (
          <form onSubmit={handleStockSubmit} className="space-y-4">
            {stockError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-semibold">
                {stockError}
              </div>
            )}
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs flex items-center justify-between">
              <div>
                <div className="font-bold text-slate-900">{stockProduct.name}</div>
                <div className="text-slate-500 text-[11px]">SKU: {stockProduct.sku}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-semibold block">STOK SAAT INI</span>
                <span className="text-base font-black text-slate-900">{stockProduct.stock} unit</span>
              </div>
            </div>

            {/* Pilihan Mode Stok: IN (Restok), OUT (Buang Rusak), ADJUST (Opname Fisik) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Jenis Mutasi Stok
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setStockMode('IN')}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${stockMode === 'IN'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Restok Masuk</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStockMode('OUT')}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${stockMode === 'OUT'
                      ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <MinusCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>Buang / Rusak</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStockMode('ADJUST')}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${stockMode === 'ADJUST'
                      ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
                  <span>Opname Fisik</span>
                </button>
              </div>
            </div>

            <Input
              label={
                stockMode === 'IN'
                  ? 'Jumlah Tambahan Unit Masuk'
                  : stockMode === 'OUT'
                    ? 'Jumlah Unit yang Dibuang / Rusak'
                    : 'Total Stok Fisik Hasil Opname'
              }
              type="number"
              min={stockMode === 'ADJUST' ? '0' : '1'}
              value={stockAmount}
              onChange={(e) => setStockAmount(e.target.value)}
              helperText={
                stockMode === 'IN'
                  ? 'Stok produk akan bertambah sejumlah unit ini.'
                  : stockMode === 'OUT'
                    ? `Maksimal unit yang bisa dikurangi: ${stockProduct.stock} unit.`
                    : 'Stok produk akan disetel langsung ke angka ini.'
              }
              required
            />

            <Input
              label="Alasan / Catatan Mutasi"
              placeholder={
                stockMode === 'IN'
                  ? 'Contoh: Pasokan distributor Banjarmasin faktur #8812'
                  : stockMode === 'OUT'
                    ? 'Contoh: Kemasan sobek / kedaluwarsa saat sortir freezer'
                    : 'Contoh: Koreksi perhitungan fisik bulanan toko'
              }
              value={stockNote}
              onChange={(e) => setStockNote(e.target.value)}
              required={stockMode === 'OUT'}
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                variant="secondary"
                type="button"
                disabled={isStockSubmitting}
                onClick={() => {
                  setStockError('');
                  setStockProduct(null);
                }}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isStockSubmitting}
                className={
                  stockMode === 'OUT'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }
              >
                {isStockSubmitting ? 'Menyimpan...' : 'Simpan Mutasi Stok'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 2: TAMBAH PRODUK BARU DENGAN UPLOAD & CROP GAMBAR   */}
      {/* ========================================================= */}
      <Modal
        isOpen={isAddProductOpen}
        onClose={() => setIsAddProductOpen(false)}
        title="Tambah Produk Frozen Food Baru"
      >
        <form onSubmit={handleAddProductSubmit} className="space-y-4">
          {/* Pratinjau & Tombol Upload Crop Foto */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Foto Produk (Rasio 4:3 Rapi)
            </label>
            <div className="flex items-center gap-3.5 p-3 rounded-2xl border border-slate-200 bg-slate-50">
              <img
                src={newProductForm.image}
                alt="Pratinjau Baru"
                className="w-20 h-15 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                loading="lazy"
                decoding="async"
              />
              <div className="flex-1">
                <p className="text-xs text-slate-600">
                  Unggah foto dari perangkat dan sesuaikan letak posisi crop secara presisi.
                </p>
                <button
                  type="button"
                  onClick={() => handleTriggerImageUpload('add')}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-600" />
                  <span>Upload & Crop Foto...</span>
                </button>
              </div>
            </div>
          </div>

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
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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

      {/* ========================================================= */}
      {/* MODAL 3: EDIT PRODUK DENGAN CROP GAMBAR                   */}
      {/* ========================================================= */}
      <Modal
        isOpen={Boolean(editingProduct)}
        onClose={() => setEditingProduct(null)}
        title="Edit Data Produk Frozen Food"
      >
        {editingProduct && (
          <form onSubmit={handleEditProductSubmit} className="space-y-4">
            {/* Foto Produk dengan Tombol Ganti & Crop */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Foto Produk (Rasio 4:3 Rapi)
              </label>
              <div className="flex items-center gap-3.5 p-3 rounded-2xl border border-slate-200 bg-slate-50">
                <img
                  src={editProductForm.image}
                  alt={editProductForm.name}
                  className="w-20 h-15 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                  loading="lazy"
                  decoding="async"
                />
                <div className="flex-1">
                  <p className="text-xs text-slate-600">
                    Ganti atau atur ulang crop foto agar tampilan katalog menarik dan konsisten.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleTriggerImageUpload('edit')}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ganti & Crop Foto...</span>
                  </button>
                </div>
              </div>
            </div>

            <Input
              label="Nama Produk"
              value={editProductForm.name}
              onChange={(e) => setEditProductForm({ ...editProductForm, name: e.target.value })}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Kode SKU"
                value={editProductForm.sku}
                onChange={(e) => setEditProductForm({ ...editProductForm, sku: e.target.value })}
                required
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kategori
                </label>
                <select
                  value={editProductForm.category}
                  onChange={(e) => setEditProductForm({ ...editProductForm, category: e.target.value })}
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
                value={editProductForm.price}
                onChange={(e) => setEditProductForm({ ...editProductForm, price: e.target.value })}
                required
              />

              <Input
                label="Harga Modal Beli (Rp)"
                type="number"
                value={editProductForm.costPrice}
                onChange={(e) => setEditProductForm({ ...editProductForm, costPrice: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Stok Tersedia (Unit)"
                type="number"
                value={editProductForm.stock}
                onChange={(e) => setEditProductForm({ ...editProductForm, stock: e.target.value })}
                required
              />

              <Input
                label="Batas Minimum Stok"
                type="number"
                value={editProductForm.minStock}
                onChange={(e) => setEditProductForm({ ...editProductForm, minStock: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Satuan Kemasan"
                value={editProductForm.unit}
                onChange={(e) => setEditProductForm({ ...editProductForm, unit: e.target.value })}
              />
              <Input
                label="Deskripsi Ringkas"
                value={editProductForm.description}
                onChange={(e) => setEditProductForm({ ...editProductForm, description: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" type="button" onClick={() => setEditingProduct(null)}>
                Batal
              </Button>
              <Button type="submit">Simpan Perubahan</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 4: KONFIRMASI HAPUS PRODUK                          */}
      {/* ========================================================= */}
      <Modal
        isOpen={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        title="Hapus Produk Dari Sistem"
      >
        {deletingProduct && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Apakah Anda yakin ingin menghapus produk ini?</p>
                <p className="mt-1 text-rose-800">
                  Produk <span className="font-semibold underline">{deletingProduct.name}</span> akan dihapus dari etalase POS kasir dan mutasi keluar akan dicatat di log stok.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
              <img
                src={deletingProduct.image || deletingProduct.imageUrl || '/logo-azizah.png'}
                alt={deletingProduct.name}
                className="w-14 h-14 rounded-xl object-cover bg-white border border-slate-200 shrink-0"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo-azizah.png';
                }}
              />
              <div className="text-xs">
                <div className="font-bold text-slate-900">{deletingProduct.name}</div>
                <div className="text-slate-500 text-[11px]">SKU: {deletingProduct.sku}</div>
                <div className="text-slate-500 text-[11px]">Sisa Stok: {deletingProduct.stock} unit</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setDeletingProduct(null)}>
                Batal
              </Button>
              <Button
                onClick={handleConfirmDeleteProduct}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                Ya, Hapus Produk
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 4B: KONFIRMASI HAPUS KATEGORI (CARD UI MODERN)      */}
      {/* ========================================================= */}
      <Modal
        isOpen={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        title="Hapus Kategori Frozen Food"
      >
        {deletingCategory && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-900 dark:text-rose-200 text-xs flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Apakah Anda yakin ingin menghapus kategori ini?</p>
                <p className="mt-1 text-rose-800 dark:text-rose-300">
                  Kategori <span className="font-semibold underline">"{deletingCategory.name}"</span> akan dihapus dari daftar. Produk yang masuk ke kategori ini tidak akan dihapus dari sistem toko.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
              <Button variant="secondary" onClick={() => setDeletingCategory(null)} className="rounded-xl text-xs">
                Batal
              </Button>
              <Button
                onClick={handleConfirmDeleteCategory}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs"
              >
                Ya, Hapus Kategori
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* MODAL 5: IMAGE CROPPER MODAL INTERAKTIF (RASIO 4:3)       */}
      {/* ========================================================= */}
      <ImageCropperModal
        isOpen={isCropperOpen}
        imageSrc={cropImageRawSrc}
        aspectRatio={4 / 3}
        onCrop={handleApplyCroppedImage}
        onClose={() => {
          setIsCropperOpen(false);
          setCropImageRawSrc(null);
        }}
      />

      {/* ========================================================= */}
      {/* MODAL 6: TAMBAH KATEGORI BARU                            */}
      {/* ========================================================= */}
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
