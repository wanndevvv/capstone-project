import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { STORE_PROFILE, CATEGORIES } from '../data/mockData';
import { getPublicProductsApi, getPublicCategoriesApi } from '../services/productService';
import { getStoreProfileApi } from '../services/storeProfileService';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';
import { TestimonialsSection } from '../components/ui/testimonials-6';
import {
  MessageCircle,
  Search,
  ShieldCheck,
  Truck,
  ShoppingBag,
  Snowflake,
  Clock,
  MapPin,
  UtensilsCrossed,
  PhoneCall,
  ExternalLink,
  Navigation,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

/**
 * Halaman Beranda & Katalog Publik Frozen Food Azizah.
 * Struktur Section:
 * 1. Beranda (#beranda) - Hero full-bleed video tanpa card berlebihan
 * 2. Katalog (#katalog) - Kategori dan galeri produk siap masak
 * 3. Keunggulan (#keunggulan) - 4 standar mutu dan jaminan halal
 * 4. Tentang Kami (#tentang) - Profil resmi UMKM & Ibu Ratna Wati
 * 5. Cara Pesan - 3 langkah mudah belanja
 * 6. Kontak & Lokasi (#kontak) - Alamat gerai & peta Google Maps
 */
export function CatalogPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isViewAll, setIsViewAll] = useState(false);
  const [categoriesList, setCategoriesList] = useState(CATEGORIES);
  const [storeProfile, setStoreProfile] = useState(STORE_PROFILE);

  const PRODUCTS_STORAGE_KEY = 'frozen_food_azizah_products';

  // Sinkronkan data profil toko resmi dari database backend
  useEffect(() => {
    getStoreProfileApi().then((profile) => {
      if (profile && profile.name) {
        setStoreProfile(profile);
      }
    });
  }, []);

  // Sinkronkan daftar produk dari backend atau penyimpanan lokal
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

  useEffect(() => {
    // Ambil data produk murni dari REST API backend melalui endpoint katalog publik
    getPublicProductsApi().then((data) => {
      if (Array.isArray(data)) {
        setProducts(data);
      }
    });

    // Ambil daftar kategori produk dari backend Express
    getPublicCategoriesApi().then((cats) => {
      if (Array.isArray(cats) && cats.length > 0) {
        const hasAll = cats.some((c) => c.id === 'all');
        const finalCats = hasAll ? cats : [{ id: 'all', name: 'Semua Kategori' }, ...cats];
        setCategoriesList(finalCats);
      }
    });

    const syncProducts = () => {
      try {
        const saved = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setProducts(parsed);
          }
        }
      } catch {
        // Fallback
      }
    };

    window.addEventListener('storage', syncProducts);
    window.addEventListener('focus', syncProducts);
    window.addEventListener('products_updated', syncProducts);
    return () => {
      window.removeEventListener('storage', syncProducts);
      window.removeEventListener('focus', syncProducts);
      window.removeEventListener('products_updated', syncProducts);
    };
  }, []);

  const filteredProducts = products.filter((product) => {
    // Pencocokan kategori yang fleksibel terhadap UUID, nama, dan slug kategori
    const matchCategory = (() => {
      if (selectedCategory === 'all') return true;

      // 1. Cocokkan ID atau Category ID (UUID dari DB atau slug)
      if (product.category === selectedCategory || product.categoryId === selectedCategory) {
        return true;
      }

      // 2. Cocokkan nama kategori berdasarkan objek terpilih di categoriesList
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

      // 3. Normalisasi karakter alfanumerik (misal 'daging-aneka' vs 'Daging & Aneka Olahan')
      const cleanTarget = targetName.replace(/[^a-z0-9]/g, '');
      const cleanProdCat = prodCatName.replace(/[^a-z0-9]/g, '');
      if (
        cleanTarget &&
        cleanProdCat &&
        (cleanProdCat.includes(cleanTarget) || cleanTarget.includes(cleanProdCat))
      ) {
        return true;
      }

      // 4. Periksa jika product.category menyimpan string slug atau nama langsung
      const prodCatRaw = String(product.category || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanTarget && prodCatRaw && (prodCatRaw.includes(cleanTarget) || cleanTarget.includes(prodCatRaw))) {
        return true;
      }

      return false;
    })();

    const matchSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.description ? product.description.toLowerCase().includes(searchQuery.toLowerCase()) : false);
    return matchCategory && matchSearch;
  });

  // Hitung daftar produk yang ditampilkan ke pelanggan (mode Unggulan hemat scroll vs View All)
  const displayedProducts = (() => {
    // 1. Jika pelanggan sedang mengetik pencarian atau mode View All aktif, tampilkan seluruh hasil
    if (searchQuery.trim() || isViewAll) {
      return filteredProducts;
    }

    // 2. Jika pelanggan memilih salah satu kategori spesifik (bukan 'all')
    if (selectedCategory !== 'all') {
      // Tampilkan 3 menu unggulan teratas dari kategori tersebut
      return filteredProducts.slice(0, 3);
    }

    // 3. Jika kategori 'Semua Kategori' (all): ambil 2 hingga 3 menu unggulan dari masing-masing kategori
    const realCategories = categoriesList.filter((c) => c.id !== 'all');
    const selectedIds = new Set();
    const featured = [];

    // Ambil maksimal 3 produk unggulan dari masing-masing kategori (misal: 3 Cidea, 3 Indomina, dll)
    realCategories.forEach((cat) => {
      const targetName = (cat.name || '').toLowerCase().trim();
      const cleanTarget = targetName.replace(/[^a-z0-9]/g, '');

      const catProducts = filteredProducts.filter((p) => {
        if (selectedIds.has(p.id)) return false;
        if (p.category === cat.id || p.categoryId === cat.id) return true;

        const pName = (p.categoryName || '').toLowerCase().trim();
        if (pName && (pName === targetName || pName.includes(targetName) || targetName.includes(pName))) {
          return true;
        }

        const cleanProdCat = pName.replace(/[^a-z0-9]/g, '');
        if (cleanTarget && cleanProdCat && (cleanProdCat.includes(cleanTarget) || cleanTarget.includes(cleanProdCat))) {
          return true;
        }

        return false;
      });

      // Ambil hingga 3 produk unggulan dari kategori ini
      catProducts.slice(0, 3).forEach((p) => {
        selectedIds.add(p.id);
        featured.push(p);
      });
    });

    // Jika produk belum terpetakan ke kategori atau list unggulan terlalu sedikit, lengkapi dari filteredProducts
    if (featured.length < 6 && filteredProducts.length > 0) {
      filteredProducts.forEach((p) => {
        if (!selectedIds.has(p.id) && featured.length < 15) {
          selectedIds.add(p.id);
          featured.push(p);
        }
      });
    }

    return featured;
  })();

  const isLimitingView =
    !isViewAll && !searchQuery.trim() && filteredProducts.length > displayedProducts.length;

  return (
    <div className="w-full">
      {/* 1. SECTION BERANDA — HERO VIDEO FULL-BLEED ALAMI */}
      <section
        id="beranda"
        className="relative w-full -mt-16 sm:-mt-20 pt-24 sm:pt-32 pb-14 sm:pb-20 px-4 sm:px-8 lg:px-14 min-h-[480px] sm:min-h-[560px] lg:min-h-[660px] xl:min-h-[720px] rounded-b-[2.5rem] sm:rounded-b-[4rem] overflow-hidden shadow-2xl flex flex-col justify-center text-center bg-slate-950 border-b border-slate-200/80 dark:border-slate-700 select-none"
      >
        {/* Video Latar Full Penuh di SEMUA Ukuran Layar (HP, Tablet, dan Desktop) */}
        <video
          src="/toko_azizah_hero.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />

        {/* Ambient Scrim Halus agar Video Tetap Cerah dan Teks Terbaca Kontras */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/45 pointer-events-none select-none" />

        {/* Konten Utama Hero di Tengah dengan Animasi Framer Motion (Teks Dibuat Unselectable / Tidak Bisa di-Copy) */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 max-w-4xl mx-auto space-y-4 sm:space-y-6 my-auto py-6 sm:py-10 select-none"
        >
          {/* Badge Top Pill */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/85 backdrop-blur-md border border-white/90 text-slate-800 text-xs sm:text-sm font-semibold tracking-wide shadow-xs mx-auto hover:bg-white/95 transition-colors select-none"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>100% Halal Resmi MUI & Kualitas Higienis</span>
          </motion.div>

          {/* Judul Besar Utama */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-3xl sm:text-5xl lg:text-7xl xl:text-8xl font-black text-white tracking-tight sm:tracking-widest uppercase leading-none drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] select-none"
          >
            FROZEN FOOD AZIZAH
          </motion.h1>

          {/* Tagline Bersih */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="text-base sm:text-xl lg:text-2xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] select-none"
          >
            Solusi Praktis & Lezat Sajian Keluarga di Kapuas
          </motion.p>

          {/* Deskripsi Singkat Mudah Dibaca */}
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-xs sm:text-sm lg:text-base text-white max-w-2xl mx-auto leading-relaxed drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] font-normal select-none"
          >
            Pilihan aneka makanan beku terpercaya untuk keluarga tercinta di Kapuas Kuala. Tersedia nugget krispi, sosis premium, dimsum gurih, dan bakso sapi segar dengan kualitas beku terstandarisasi -18°C langsung dari gerai resmi Lupak Dalam.
          </motion.p>

          {/* Tombol CTA Ganda */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="pt-2 flex flex-wrap items-center justify-center gap-3.5"
          >
            <a href="#katalog">
              <Button
                size="lg"
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl font-semibold text-sm sm:text-base px-7 py-3 rounded-2xl active:scale-95 transition-all"
                icon={<UtensilsCrossed className="w-5 h-5" />}
              >
                Jelajahi Menu Katalog
              </Button>
            </a>

            <a
              href={storeProfile.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                size="lg"
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm sm:text-base px-7 py-3 rounded-2xl shadow-lg hover:shadow-xl active:scale-95 transition-all border border-emerald-500"
                icon={<MessageCircle className="w-5 h-5" />}
              >
                Pesan Cepat via WhatsApp
              </Button>
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* Konten Halaman Terbungkus Container Widescreen */}
      <div className="max-w-[1536px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-12 space-y-16 py-8">
        {/* 2. SECTION KATALOG PRODUK (#katalog) */}
        <section id="katalog" className="space-y-8 scroll-mt-24">
          {/* Bar Pencarian Menu di Bagian Atas Sebelah Kiri */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/90 dark:border-slate-700 shadow-xs"
          >
            <div className="w-full sm:max-w-md text-left">
              <label
                htmlFor="katalog-search-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider"
              >
                Cari Produk & Varian Olahan
              </label>
              <Input
                id="katalog-search-input"
                placeholder="Cari nugget, cidea, sosis, bakso, dimsum..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={<Search className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
                className="w-full bg-white dark:bg-slate-950 shadow-2xs text-sm"
              />
            </div>

            <div className="flex items-center gap-2 self-start sm:self-end text-xs">
              <span className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700 shadow-2xs">
                {filteredProducts.length} Menu Siap Masak
              </span>
            </div>
          </motion.div>

          {/* Bar Filter Kategori */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-left">
              <div>
                <span className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest block">
                  Varian Olahan
                </span>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">
                  Kategori Frozen Food Favorit
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih kategori untuk memfilter menu cepat
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-2.5">
              {categoriesList.map((cat, idx) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setIsViewAll(false);
                    }}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: idx * 0.04 }}
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`p-3.5 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="font-bold text-xs leading-snug">{cat.name}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-white shrink-0" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>

          {/* Header Koleksi Menu Siap Masak */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-700"
          >
            <div className="text-left">
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Koleksi Menu Siap Masak
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Klik tombol 'Pesan' untuk memesan langsung ke toko Frozen Food Azizah via WhatsApp.
              </p>
            </div>

            {/* Tombol Toggle View All di Header */}
            {!searchQuery.trim() && filteredProducts.length > 3 && (
              <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/90 rounded-2xl border border-slate-200 dark:border-slate-700 self-start sm:self-auto shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => setIsViewAll(false)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                    !isViewAll
                      ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs border border-slate-200/60 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Menu Pilihan
                </button>

                <button
                  type="button"
                  onClick={() => setIsViewAll(true)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold transition-all flex items-center gap-1.5 ${
                    isViewAll
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Semua ({filteredProducts.length})</span>
                </button>
              </div>
            )}
          </motion.div>

          {/* Grid Kartu Produk dengan Animasi Framer Motion */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {displayedProducts.length === 0 ? (
              <div className="col-span-full py-6">
                <EmptyState
                  title="Produk Tidak Ditemukan"
                  description={`Tidak ada produk yang cocok dengan kata kunci "${searchQuery}". Silakan coba kata kunci lain atau pilih semua kategori.`}
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCategory('all');
                        setSearchQuery('');
                        setIsViewAll(false);
                      }}
                      className="mt-2 text-xs font-semibold"
                    >
                      Tampilkan Semua Produk
                    </Button>
                  }
                />
              </div>
            ) : (
              displayedProducts.map((product, index) => {
                const status = getStockStatus(product.stock, product.minStock);
                const isOutOfStock = product.stock <= 0;

                const orderUrl = `https://wa.me/6285251791031?text=${encodeURIComponent(
                  `Halo Frozen Food Azizah, saya ingin memesan: ${product.name} (${formatRupiah(
                    product.price
                  )}). Apakah stok masih tersedia?`
                )}`;

                return (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.4, delay: (index % 4) * 0.08 }}
                    whileHover={{ y: -6 }}
                    className="flex"
                  >
                    <Card className="flex flex-col justify-between w-full group hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-lg transition-all duration-300 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 rounded-3xl overflow-hidden">
                      <div>
                        {/* Foto Produk */}
                        <div className="relative aspect-4/3 overflow-hidden bg-slate-100 dark:bg-slate-800">
                          <img
                            src={product.image || product.imageUrl || '/logo-azizah.png'}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                            loading="lazy"
                            decoding="async"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = '/logo-azizah.png';
                            }}
                          />
                          <div className="absolute top-3 right-3">
                            <Badge variant={status.variant} showDot>
                              {status.label}
                            </Badge>
                          </div>
                        </div>

                        <div className="p-4 space-y-2 text-left">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-blue-600 dark:text-blue-400 font-extrabold uppercase tracking-wider">
                              {product.categoryName || 'Olahan Beku'}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">•</span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                              {product.unit}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                            {product.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                            {product.description}
                          </p>
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                          <div className="text-left">
                            <div className="text-base font-black text-slate-900 dark:text-white">
                              {formatRupiah(product.price)}
                            </div>
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                              {isOutOfStock
                                ? 'Segera Restok'
                                : `Tersedia: ${product.stock} pack`}
                            </span>
                          </div>

                          <a
                            href={orderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={
                              isOutOfStock ? 'pointer-events-none opacity-40' : ''
                            }
                          >
                            <Button
                              size="sm"
                              disabled={isOutOfStock}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs"
                              icon={<MessageCircle className="w-4 h-4" />}
                            >
                              Pesan
                            </Button>
                          </a>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })
            )}

            {/* Card Ajakan View All di Bagian Bawah Grid (Khusus Pelanggan Mobile / Tablet) */}
            {isLimitingView && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="col-span-full pt-4 pb-2"
              >
                <div className="p-6 sm:p-8 rounded-3xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center space-y-3.5 max-w-xl mx-auto shadow-xs">
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                    Lihat Seluruh Pilihan Menu
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                    Tersedia {filteredProducts.length} pilihan olahan beku lezat dan higienis siap masak untuk keluarga Anda.
                  </p>
                  <div className="pt-2">
                    <Button
                      size="lg"
                      onClick={() => setIsViewAll(true)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-md hover:shadow-lg px-7 py-3.5 w-full sm:w-auto mx-auto flex items-center justify-center gap-2 active:scale-95 transition-all"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Lihat Semua Produk ({filteredProducts.length} Menu)</span>
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Tombol Ciutkan Kembali Jika Sudah Melihat Semua */}
            {isViewAll && !searchQuery.trim() && filteredProducts.length > 6 && (
              <div className="col-span-full pt-6 flex justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsViewAll(false);
                    const el = document.getElementById('katalog');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="rounded-2xl text-xs font-bold flex items-center gap-1.5 px-5 py-2.5 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  <ChevronUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Kembali ke Menu Pilihan</span>
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* 3. SECTION KEUNGGULAN (#keunggulan) — Sesuai Urutan Menu Navbar */}
        <section id="keunggulan" className="space-y-6 pt-4 scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center max-w-2xl mx-auto space-y-2"
          >
            <Badge variant="info">Standar Kualitas</Badge>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Kenapa Memilih Frozen Food Azizah?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Komitmen kami menyajikan kualitas makanan beku terbaik untuk konsumsi sehari-hari keluarga Anda di Kapuas Kuala dan sekitarnya.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
            {[
              {
                icon: Snowflake,
                color: 'blue',
                title: 'Rantai Dingin Terjaga',
                desc: 'Disimpan di suhu beku optimal (-18°C) sehingga tekstur, kelezatan, dan kandungan nutrisi tetap terjaga prima.',
              },
              {
                icon: ShieldCheck,
                color: 'emerald',
                title: '100% Halal & Bersih',
                desc: 'Semua produk memiliki sertifikasi halal resmi dari MUI/Kemenag, terjamin kebersihan kemasan dan bahan bakunya.',
              },
              {
                icon: Truck,
                color: 'amber',
                title: 'Pengantaran Cepat',
                desc: 'Siap antar langsung ke rumah Anda di wilayah Kapuas Kuala & sekitarnya. Dikemas rapi agar tidak lumer saat di perjalanan.',
              },
              {
                icon: ShoppingBag,
                color: 'rose',
                title: 'Harga UMKM Bersahabat',
                desc: 'Harga hemat bersaing, sangat cocok untuk kebutuhan lauk sehari-hari, bekal anak, maupun pasokan usaha kuliner.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              const colorMap = {
                blue: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400',
                emerald: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400',
                amber: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400',
                rose: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400',
              };
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.1 }}
                  whileHover={{ y: -6 }}
                >
                  <Card className="p-5 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-3 h-full hover:border-blue-200 dark:hover:border-blue-700/80 hover:shadow-md transition-all">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold ${
                        colorMap[item.color]
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.desc}
                    </p>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* 4. SECTION TENTANG KAMI (#tentang) — Tata Letak 2 Kolom (Kiri: Tentang Kami, Kanan: Testimoni) */}
        <section id="tentang" className="space-y-6 pt-4 text-left scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white dark:bg-slate-900/95 rounded-3xl p-6 sm:p-10 border border-slate-200/90 dark:border-slate-700 shadow-xs"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Kolom Kiri: Profil & Komitmen Mutu UMKM */}
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="lg:col-span-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="info">Profil Resmi UMKM</Badge>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                    Kapuas Kuala, Kalteng
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Tentang Frozen Food Azizah
                </h2>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Toko Frozen Food Azizah adalah usaha mikro kuliner keluarga yang berpusat di{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Jl. Keramat No.RT.05, Lupak Dalam, Kec. Kapuas Kuala, Kabupaten Kapuas, Kalimantan Tengah
                  </span>
                  . Didirikan dan dikelola langsung oleh{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">Ibu Ratna Wati</span>.
                </p>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  Berawal dari kepedulian untuk membantu para ibu dan keluarga di wilayah Kapuas dalam menyajikan hidangan lezat, higienis, dan bersertifikasi halal secara praktis tanpa repot. Kami menghadirkan aneka pilihan nugget krispi, sosis premium, bakso sapi segar, serta olahan dimsum berkualitas dari produsen ternama dengan rantai dingin -18°C yang terjaga sempurna.
                </p>

                {/* 3 Komitmen Nilai Utama dengan Animasi Hover */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {[
                    {
                      title: '100% Halal Resmi',
                      desc: 'Olahan higienis terjamin sertifikasi halal MUI.',
                    },
                    {
                      title: 'Rantai Dingin -18°C',
                      desc: 'Freezer optimal menjaga kesegaran rasa.',
                    },
                    {
                      title: 'Harga Bersahabat',
                      desc: 'Pilihan hemat untuk keluarga & katering.',
                    },
                  ].map((val, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: 0.2 + i * 0.1 }}
                      whileHover={{ y: -4 }}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/80 space-y-1 hover:border-slate-200 dark:hover:border-slate-700 transition-all text-left"
                    >
                      <div className="font-bold text-xs text-slate-900 dark:text-white">
                        {val.title}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        {val.desc}
                      </p>
                    </motion.div>
                  ))}
                </div>

                {/* Banner Gerai Fisik Toko Azizah (Video Fasad Toko Asli) */}
                <div className="pt-2">
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-xs aspect-21/9 bg-slate-900 group">
                    <video
                      src="/toko_azizah_hero.mp4"
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute bottom-2 left-2 right-2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 shadow-xs text-left flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Gerai Fisik Toko Azizah
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                        Jl. Keramat RT.05, Lupak Dalam
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Kolom Kanan: Testimoni Pelanggan Setia dengan Infinite Slider (testimonials-6) */}
              <motion.div
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="lg:col-span-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <Badge variant="success" showDot>
                      Testimoni Pelanggan
                    </Badge>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-1">
                      Apa Kata Keluarga di Kapuas?
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-amber-500 flex items-center gap-1 justify-end">
                      <span>★ 5.0</span>
                      <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      Ulasan Pelanggan Puas
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Pengalaman nyata dari para ibu rumah tangga, pengusaha katering, dan warga sekitar Kapuas Kuala yang mempercayakan hidangan beku sehari-hari kepada Toko Frozen Food Azizah.
                </p>

                {/* Slider Vertikal Testimoni */}
                <div className="pt-2">
                  <TestimonialsSection />
                </div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* 5. CARA MUDAH PEMESANAN — Tata Letak Proporsional Seimbang Kiri-Kanan & Atas-Bawah */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="bg-white dark:bg-slate-900/95 rounded-3xl py-10 sm:py-14 px-6 sm:px-10 lg:px-14 border border-slate-200/90 dark:border-slate-700 text-left shadow-xs space-y-8"
        >
          {/* Header Seksi Terpusat & Rapi */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <Badge variant="info">Panduan Praktis</Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              3 Langkah Mudah Memesan
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-normal">
              Belanja frozen food praktis dan higienis dari kenyamanan rumah Anda, siap diantar dalam suhu beku terjaga.
            </p>
          </div>

          {/* Grid 3 Kartu Langkah Pemesanan Proporsional Penuh */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8 pt-2">
            {[
              {
                num: '1',
                icon: <Search className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
                title: 'Pilih Menu Favorit',
                desc: 'Jelajahi pilihan nugget krispi, sosis lezat, dimsum gurih, dan bakso di katalog. Cek harga dan ketersediaan stok terupdate.',
                badge: 'Tersedia 10+ Menu',
              },
              {
                num: '2',
                icon: <MessageCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />,
                title: 'Kirim Pesan WhatsApp',
                desc: "Klik tombol 'Pesan via WhatsApp', format pesanan otomatis terisi rapi. Konfirmasikan jumlah pesanan dan alamat pengantaran Anda.",
                badge: 'Format Otomatis',
              },
              {
                num: '3',
                icon: <Truck className="w-5 h-5 text-blue-600 dark:text-blue-400" />,
                title: 'Diantar & Bayar Mudah',
                desc: 'Pesanan dikemas higienis dengan standar -18°C dan diantar ke alamat Anda. Bayar aman via QRIS, Transfer Bank BRI, atau Tunai di tempat.',
                badge: 'Suhu Terjaga -18°C',
              },
            ].map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.12 }}
                whileHover={{ y: -5 }}
                className="bg-slate-50/70 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 p-6 sm:p-7 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 hover:border-blue-300 dark:hover:border-blue-500/50 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-sm shadow-xs group-hover:scale-110 transition-transform">
                      {step.num}
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-200/80 dark:border-slate-600 shadow-2xs">
                      {step.icon}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                      {step.desc}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  <span>Tahap {step.num}</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">{step.badge}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* 6. SECTION KONTAK & LOKASI TOKO KAMI (#kontak) */}
        <section id="kontak" className="space-y-6 pt-4 text-left scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-2"
          >
            <div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block">
                Hubungi & Kunjungi
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                Kontak & Lokasi Toko Kami
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Kunjungi gerai fisik kami atau pesan via WhatsApp untuk pengiriman cepat
            </p>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Sisi Kiri: Kartu Informasi Kontak Lengkap Toko (5 Kolom) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              whileHover={{ y: -4 }}
              className="lg:col-span-5 flex flex-col justify-between bg-white dark:bg-slate-900/95 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-700 shadow-sm space-y-6"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant="success" showDot>
                    Toko Buka Setiap Hari
                  </Badge>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {storeProfile.operatingHours}
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {storeProfile.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {storeProfile.tagline || storeProfile.description}. Melayani pembelian langsung di toko maupun pemesanan antar di wilayah Kapuas Kuala dan sekitarnya.
                  </p>
                </div>

                <div className="space-y-3 pt-3 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-700">
                  <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/80 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                      <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white">Alamat Resmi Toko:</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {storeProfile.address}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/80 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                      <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white">Jam Operasional:</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {storeProfile.operatingHours} (Buka Setiap Hari)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-800/70 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/80 transition-colors">
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs mt-0.5">
                      <PhoneCall className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white">Kontak Telepon / WhatsApp:</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        {storeProfile.phone} (a.n {storeProfile.owner || 'Ibu Ratna Wati'})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Rincian Pembayaran */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/80 space-y-1">
                  <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                    Metode Pembayaran Resmi:
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Tunai (Cash), QRIS All Payment, serta Transfer Bank BRI.
                  </p>
                </div>
              </div>

              {/* Tombol Aksi Kontak WhatsApp */}
              <div className="pt-2">
                <a
                  href={storeProfile.whatsappUrl || STORE_PROFILE.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full block"
                >
                  <Button
                    size="lg"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md hover:shadow-lg transition-all"
                    icon={<MessageCircle className="w-5 h-5" />}
                  >
                    Hubungi via WhatsApp Sekarang
                  </Button>
                </a>
              </div>
            </motion.div>

            {/* Sisi Kanan: Kartu Peta Google Maps Detail (7 Kolom) */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.15 }}
              whileHover={{ y: -4 }}
              className="lg:col-span-7 rounded-3xl bg-slate-900 border border-slate-700 p-5 sm:p-7 text-white shadow-xl flex flex-col justify-between space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center shrink-0 shadow-2xs">
                    <MapPin className="w-5 h-5 text-slate-200" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                      Peta Lokasi Toko Kami
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {storeProfile.address || 'Lupak Dalam, Kec. Kapuas Kuala, Kab. Kapuas, Kalimantan Tengah'}
                    </p>
                  </div>
                </div>

                <a
                  href={storeProfile.googleMapsUrl || STORE_PROFILE.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-blue-300 hover:text-white transition-colors shrink-0 self-start sm:self-auto"
                >
                  <span>Buka di Peta</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Container Iframe Google Maps Interaktif */}
              <div className="relative w-full h-72 sm:h-84 rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-800">
                <iframe
                  title="Peta Lokasi Toko Frozen Food Azizah Lupak Dalam"
                  src={storeProfile.googleMapsEmbedUrl || STORE_PROFILE.googleMapsEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>

              {/* Keterangan & Navigasi Arah */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-slate-300 font-medium">
                    {storeProfile.address || 'Jl. Keramat No.RT.05, Lupak Dalam 73583'}
                  </span>
                </div>

                <a
                  href={storeProfile.googleMapsUrl || STORE_PROFILE.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors underline underline-offset-4"
                >
                  <span>Petunjuk Arah Google Maps</span>
                  <Navigation className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>
          </div>
        </section>
      </div>
    </div>
  );
}
