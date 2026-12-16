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
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { TestimonialsSection, TESTIMONIAL_STATS } from '../components/ui/testimonials-6';
import { SushiConveyorMenu } from '../components/ui/sushi-conveyor-menu';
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
  Plus,
  Minus,
  Trash2,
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

  // State Keranjang Belanja Publik Multi-Item WhatsApp
  const [publicCart, setPublicCart] = useState([]);
  const [isPublicCartOpen, setIsPublicCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerNote, setCustomerNote] = useState('');
  const [deliveryCoords, setDeliveryCoords] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const handlePinCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Peramban Anda tidak mendukung fitur lokasi GPS.');
      return;
    }
    setLocationError('');
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDeliveryCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setIsLocating(false);
      },
      () => {
        setLocationError('Izin lokasi ditolak atau GPS tidak aktif. Anda tetap dapat mengetik alamat secara manual.');
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const addToPublicCart = (product) => {
    if (product.stock <= 0) return;
    setPublicCart((prev) => {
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

  const updatePublicCartQty = (id, delta) => {
    setPublicCart((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.qty + delta;
            return nextQty > 0 ? { ...item, qty: Math.min(nextQty, item.stock || 99) } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromPublicCart = (id) => {
    setPublicCart((prev) => prev.filter((item) => item.id !== id));
  };

  const publicCartTotalItems = publicCart.reduce((sum, item) => sum + item.qty, 0);
  const publicCartTotalAmount = publicCart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const buildMultiOrderWhatsappUrl = () => {
    const rawWa = (storeProfile.phone || '6285251791031').replace(/\D/g, '');
    const waNumber = rawWa.startsWith('0') ? `62${rawWa.slice(1)}` : rawWa || '6285251791031';
    const itemLines = publicCart
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} (${item.qty}x) = ${formatRupiah(item.price * item.qty)}`
      )
      .join('\n');

    const parts = [
      `Halo ${storeProfile.name || 'Frozen Food Azizah'}, saya ingin memesan produk berikut:`,
      '',
      itemLines,
      '',
      `Estimasi Total (${publicCartTotalItems} item): ${formatRupiah(publicCartTotalAmount)}`,
    ];

    if (customerName.trim()) {
      parts.push(`Nama Pemesan: ${customerName.trim()}`);
    }
    if (customerNote.trim()) {
      parts.push(`Catatan/Alamat: ${customerNote.trim()}`);
    }
    if (deliveryCoords) {
      parts.push(
        `Titik Lokasi Antar (Google Maps): https://www.google.com/maps/search/?api=1&query=${deliveryCoords.lat},${deliveryCoords.lng}`
      );
    } else if (customerNote.trim()) {
      parts.push(
        `Cari Alamat di Maps: https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(customerNote.trim())}`
      );
    }
    parts.push('', 'Mohon konfirmasi ketersediaan stok ya. Terima kasih!');

    return `https://wa.me/${waNumber}?text=${encodeURIComponent(parts.join('\n'))}`;
  };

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

  const [isLoadingProducts, setIsLoadingProducts] = useState(() => products.length === 0);
  const [isHeroVideoPlaying, setIsHeroVideoPlaying] = useState(false);
  const heroVideoRef = React.useRef(null);

  // Pastikan video latar hero memutar otomatis di iOS & Android tanpa menampilkan ikon play overlay
  useEffect(() => {
    const videoEl = heroVideoRef.current;
    if (!videoEl) return;

    videoEl.setAttribute('muted', '');
    videoEl.setAttribute('playsinline', '');
    videoEl.setAttribute('webkit-playsinline', '');
    videoEl.setAttribute('autoplay', '');
    videoEl.setAttribute('x-webkit-airplay', 'deny');

    const tryPlay = () => {
      videoEl.muted = true;
      videoEl.defaultMuted = true;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            setIsHeroVideoPlaying(true);
          })
          .catch(() => {});
      }
    };

    tryPlay();
    const handleFirstInteract = () => {
      if (videoEl.paused) tryPlay();
    };
    window.addEventListener('touchstart', handleFirstInteract, { passive: true, once: true });
    window.addEventListener('pointerdown', handleFirstInteract, { passive: true, once: true });
    window.addEventListener('scroll', handleFirstInteract, { passive: true, once: true });
    window.addEventListener('click', handleFirstInteract, { passive: true, once: true });
    return () => {
      window.removeEventListener('touchstart', handleFirstInteract);
      window.removeEventListener('pointerdown', handleFirstInteract);
      window.removeEventListener('scroll', handleFirstInteract);
      window.removeEventListener('click', handleFirstInteract);
    };
  }, []);

  // Pilih maksimal 8 produk perwakilan dari seluruh kategori berbeda untuk Etalase Freezer Berjalan (#tentang)
  const conveyorDishes = React.useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    const realCats = categoriesList.filter((c) => c.id !== 'all');
    const picked = [];
    const pickedIds = new Set();

    // Ambil secara merata per kategori hingga terkumpul 8 produk
    let round = 0;
    while (picked.length < 8 && round < 5) {
      let addedInRound = false;
      for (const cat of realCats) {
        if (picked.length >= 8) break;
        const catMatches = products.filter(
          (p) =>
            !pickedIds.has(p.id) &&
            (p.category === cat.id ||
              p.categoryId === cat.id ||
              (p.categoryName || '').toLowerCase() === (cat.name || '').toLowerCase())
        );
        if (catMatches.length > 0) {
          const item = catMatches[0];
          pickedIds.add(item.id);
          picked.push(item);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      round += 1;
    }

    // Lengkapi jika masih kurang dari 8 produk
    for (const p of products) {
      if (picked.length >= 8) break;
      if (!pickedIds.has(p.id)) {
        pickedIds.add(p.id);
        picked.push(p);
      }
    }

    return picked.map((p, idx) => ({
      id: p.id,
      name: p.name,
      price: formatRupiah(p.price),
      rawPrice: p.price,
      tier: (idx % 5) + 1,
      description: p.description || 'Olahan makanan beku higienis & halal siap masak untuk keluarga.',
      image: p.image || p.imageUrl || '/logo-azizah.png',
      details: [
        p.categoryName || 'Frozen Food',
        p.unit || 'pack',
        p.stock > 0 ? `Tersedia (${p.stock})` : 'Stok Habis',
      ],
    }));
  }, [products, categoriesList]);

  const handleConveyorOrderWa = (dish) => {
    const rawWa = (storeProfile.phone || '6285251791031').replace(/\D/g, '');
    const waNumber = rawWa.startsWith('0') ? `62${rawWa.slice(1)}` : rawWa || '6285251791031';
    const msg = `Halo ${storeProfile.name || 'Frozen Food Azizah'}, saya tertarik memesan: ${dish.name} (${dish.price}). Apakah stoknya tersedia?`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  useEffect(() => {
    // Ambil data produk murni dari REST API backend melalui endpoint katalog publik
    getPublicProductsApi()
      .then((data) => {
        if (Array.isArray(data)) {
          setProducts(data);
        }
      })
      .finally(() => {
        setIsLoadingProducts(false);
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
    // 1. Jika pelanggan sedang mengetik pencarian, memilih kategori spesifik, atau mode View All aktif, tampilkan seluruh hasil
    if (searchQuery.trim() || isViewAll || selectedCategory !== 'all') {
      return filteredProducts;
    }

    // 2. Jika kategori 'Semua Kategori' (all): ambil 2 hingga 3 menu unggulan dari masing-masing kategori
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
        {/* Latar cadangan gelap halus saat video iOS Low Power Mode belum mulai agar ikon play tidak terlihat */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 pointer-events-none select-none" />

        {/* Video Latar Full Penuh di SEMUA Ukuran Layar (HP, Tablet, dan Desktop) */}
        <video
          ref={heroVideoRef}
          src="/toko_azizah_hero.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          controls={false}
          disablePictureInPicture
          disableRemotePlayback
          controlsList="nodownload nofullscreen noremoteplayback"
          aria-hidden="true"
          onPlaying={() => setIsHeroVideoPlaying(true)}
          onPlay={() => setIsHeroVideoPlaying(true)}
          className={`hero-bg-video absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none transition-opacity duration-500 ${
            isHeroVideoPlaying ? 'opacity-100' : 'opacity-0'
          }`}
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

          {/* Grid Kartu Produk (Render Instan Tanpa Delay Animasi Saat Filter Kategori) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {isLoadingProducts && displayedProducts.length === 0 ? (
              <div className="col-span-full py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                Memuat daftar produk toko...
              </div>
            ) : displayedProducts.length === 0 ? (
              <div className="col-span-full py-6">
                <EmptyState
                  title={searchQuery.trim() ? 'Produk Tidak Ditemukan' : 'Belum Ada Menu di Kategori Ini'}
                  description={
                    searchQuery.trim()
                      ? `Tidak ada produk yang cocok dengan kata kunci "${searchQuery}". Silakan coba kata kunci lain atau pilih semua kategori.`
                      : 'Menu untuk kategori ini sedang diperbarui. Silakan pilih "Semua Kategori" untuk melihat menu tersedia lainnya.'
                  }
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
              displayedProducts.map((product) => {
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
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    whileHover={{ y: -4 }}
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

                          <div className="flex items-center gap-1.5 shrink-0">
                            {(() => {
                              const cartItem = publicCart.find((c) => c.id === product.id);
                              if (cartItem) {
                                return (
                                  <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-0.5">
                                    <button
                                      type="button"
                                      onClick={() => updatePublicCartQty(product.id, -1)}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 transition-colors"
                                      aria-label="Kurangi jumlah"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="w-5 text-center text-xs font-bold text-slate-900 dark:text-white">
                                      {cartItem.qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updatePublicCartQty(product.id, 1)}
                                      disabled={cartItem.qty >= product.stock}
                                      className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 disabled:opacity-40 transition-colors"
                                      aria-label="Tambah jumlah"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>
                                );
                              }

                              return (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={isOutOfStock}
                                  onClick={() => addToPublicCart(product)}
                                  className="rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700"
                                  icon={<Plus className="w-3.5 h-3.5" />}
                                >
                                  Pilih
                                </Button>
                              );
                            })()}

                            <a
                              href={orderUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={
                                isOutOfStock ? 'pointer-events-none opacity-40' : ''
                              }
                              title="Pesan langsung 1 produk ini via WhatsApp"
                            >
                              <Button
                                size="sm"
                                disabled={isOutOfStock}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-xs px-2.5"
                                icon={<MessageCircle className="w-4 h-4" />}
                              >
                                Pesan
                              </Button>
                            </a>
                          </div>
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start lg:items-stretch">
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

                {/* Etalase Freezer Berjalan (8 Produk Database Lintas Kategori, Tanpa Legend Harga) */}
                {conveyorDishes.length > 0 && (
                  <div className="pt-2">
                    <SushiConveyorMenu
                      items={conveyorDishes}
                      eyebrow="Etalase Freezer Berjalan"
                      heading="Pilih menu dari belt freezer"
                      caption="Sentuh atau geser belt untuk melihat menu pilihan toko"
                      autoplay
                      onAdd={handleConveyorOrderWa}
                      labels={{
                        add: 'Pesan via WhatsApp',
                        close: 'Tutup',
                        previous: 'Menu sebelumnya',
                        next: 'Menu berikutnya',
                        pause: 'Jeda belt',
                      }}
                    />
                  </div>
                )}
              </motion.div>

              {/* Kolom Kanan: Testimoni Pelanggan Setia dengan Infinite Slider (testimonials-6) */}
              <motion.div
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="lg:col-span-6 flex flex-col gap-4 lg:h-full"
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
                      <span>★ {TESTIMONIAL_STATS.averageRating}</span>
                      <span className="text-xs text-slate-400 font-normal">/ 5.0</span>
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {TESTIMONIAL_STATS.totalReviews} Ulasan Pelanggan Puas
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Pengalaman nyata dari para ibu rumah tangga, pengusaha katering, dan warga sekitar Kapuas Kuala yang mempercayakan hidangan beku sehari-hari kepada Toko Frozen Food Azizah.
                </p>

                {/* Slider Vertikal Testimoni mengisi penuh sisa tinggi kolom desktop tanpa space kosong */}
                <div className="relative pt-2 lg:flex-1 lg:min-h-0">
                  <TestimonialsSection className="lg:absolute lg:inset-x-0 lg:top-2 lg:bottom-0 lg:h-auto" />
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
                  src={
                    storeProfile.googleMapsEmbedUrl &&
                    storeProfile.googleMapsEmbedUrl.includes('www.google.com/maps') &&
                    (storeProfile.googleMapsEmbedUrl.includes('output=embed') ||
                      storeProfile.googleMapsEmbedUrl.includes('/maps/embed'))
                      ? storeProfile.googleMapsEmbedUrl
                      : STORE_PROFILE.googleMapsEmbedUrl
                  }
                  className="w-full h-full border-0"
                  referrerPolicy="no-referrer-when-downgrade"
                  allow="geolocation"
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

      {/* BAR KERANJANG PUBLIK MULTI-ITEM WHATSAPP (MUNCUL SAAT ADA PRODUK DIPILIH) */}
      {publicCart.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md">
          <button
            type="button"
            onClick={() => setIsPublicCartOpen(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white shadow-xl border border-slate-700/60 dark:border-emerald-500/40 transition-transform active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5 text-left">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold">
                  Daftar Pesanan ({publicCartTotalItems} item)
                </div>
                <div className="text-[11px] text-slate-300 dark:text-emerald-100">
                  Estimasi: {formatRupiah(publicCartTotalAmount)}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 dark:bg-white dark:text-emerald-700 text-white text-xs font-bold shrink-0">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Kirim WA</span>
            </span>
          </button>
        </div>
      )}

      {/* MODAL DAFTAR PESANAN MULTI-ITEM WHATSAPP */}
      <Modal
        isOpen={isPublicCartOpen}
        onClose={() => setIsPublicCartOpen(false)}
        title="Daftar Pesanan WhatsApp"
      >
        <div className="space-y-4 text-xs">
          {publicCart.length === 0 ? (
            <div className="py-8 text-center text-slate-500">
              Belum ada produk dipilih. Klik tombol <strong>+ Pilih</strong> pada produk di katalog.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto pr-1">
                {publicCart.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatRupiah(item.price)} × {item.qty} ={' '}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {formatRupiah(item.price * item.qty)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePublicCartQty(item.id, -1)}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-5 text-center font-bold">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updatePublicCartQty(item.id, 1)}
                        disabled={item.qty >= item.stock}
                        className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromPublicCart(item.id)}
                        className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center"
                        title="Hapus dari daftar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Input
                  label="Nama Pemesan (Opsional)"
                  placeholder="Contoh: Ibu Siti"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
                <Input
                  label="Catatan / Alamat Pengiriman (Opsional)"
                  placeholder="Contoh: Antar ke Jl. Keramat RT 05"
                  value={customerNote}
                  onChange={(e) => setCustomerNote(e.target.value)}
                />

                {/* Fitur Titik Lokasi Pengiriman Google Maps (Opsional) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Titik Lokasi Antar (Opsional)
                    </span>
                    {deliveryCoords ? (
                      <button
                        type="button"
                        onClick={() => setDeliveryCoords(null)}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Hapus Titik
                      </button>
                    ) : null}
                  </div>

                  {deliveryCoords ? (
                    <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                            Titik Lokasi Tersemat
                          </div>
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 font-mono truncate">
                            {deliveryCoords.lat}, {deliveryCoords.lng}
                          </div>
                        </div>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${deliveryCoords.lat},${deliveryCoords.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 shrink-0"
                      >
                        <span>Lihat Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isFullWidth
                      disabled={isLocating}
                      onClick={handlePinCurrentLocation}
                      icon={<Navigation className="w-3.5 h-3.5 text-blue-600" />}
                      className="rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-700"
                    >
                      {isLocating ? 'Mengambil Titik Lokasi...' : 'Sematkan Titik Lokasi Saat Ini (Maps)'}
                    </Button>
                  )}

                  {locationError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">{locationError}</p>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Estimasi Total ({publicCartTotalItems} item)
                </span>
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  {formatRupiah(publicCartTotalAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPublicCart([])}
                  className="rounded-xl text-rose-600 border-rose-200 hover:bg-rose-50"
                >
                  Kosongkan
                </Button>
                <a
                  href={buildMultiOrderWhatsappUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button
                    type="button"
                    size="sm"
                    isFullWidth
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl"
                    icon={<MessageCircle className="w-4 h-4" />}
                  >
                    Kirim Daftar Pesanan ke WhatsApp
                  </Button>
                </a>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
