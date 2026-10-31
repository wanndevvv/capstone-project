import React, { useState } from 'react';
import { STORE_PROFILE, CATEGORIES, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';
import {
  MessageCircle,
  Search,
  ShieldCheck,
  Truck,
  Sparkles,
  Snowflake,
  Flame,
  Clock,
  MapPin,
  UtensilsCrossed,
  PhoneCall,
  ExternalLink,
  Navigation,
} from 'lucide-react';

/**
 * Halaman Beranda & Katalog Publik Frozen Food Azizah.
 * Terinspirasi dari tata letak modern dan selera visual brand Belfoods (belfoods.com/id):
 * - Hero banner produk menggugah selera
 * - Sorotan kategori varian makanan beku
 * - Galeri produk dengan animasi interaktif
 * - Nilai keunggulan mutu dan jaminan halal
 */
export function CatalogPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProducts = MOCK_PRODUCTS.filter((product) => {
    const matchCategory =
      selectedCategory === 'all' || product.category === selectedCategory;
    const matchSearch =
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* 1. HERO SECTION MEWAH (Showcase Video Toko UMKM Azizah & Inspirasi Belfoods) */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white/80 backdrop-blur-md p-6 sm:p-10 lg:p-14 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* Teks & CTA Hero */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="flex flex-wrap items-center gap-3">
              <div className="bg-white rounded-2xl p-2.5 border border-slate-200/90 shadow-2xs">
                <img
                  src="/logo-azizah.png"
                  alt="Toko Azizah Frozen Food"
                  className="h-10 sm:h-12 w-auto object-contain"
                />
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-xs font-bold tracking-tight">
                <Flame className="w-4 h-4 text-orange-500 fill-orange-500 animate-bounce" />
                <span>Makanan Beku Pilihan Keluarga di Kapuas</span>
              </div>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl xl:text-6xl font-black text-slate-900 tracking-tight leading-[1.12]">
                Sajian Lezat, Praktis &{' '}
                <span className="text-blue-600 underline decoration-blue-300 decoration-wavy decoration-2">
                  100% Halal
                </span>{' '}
                Setiap Saat
              </h1>
              <p className="text-sm sm:text-base lg:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Nikmati aneka nugget krispi, sosis premium, dimsum gurih, dan bakso sapi segar. Dipilih dari merek ternama dan olahan higienis dengan suhu beku terjamin hingga ke meja makan Anda.
              </p>
            </div>

            {/* Tombol CTA Ganda */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a href="#katalog">
                <Button
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg font-bold text-sm sm:text-base px-6 py-3"
                  icon={<UtensilsCrossed className="w-5 h-5" />}
                >
                  Jelajahi Menu Katalog
                </Button>
              </a>

              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:border-emerald-700 font-bold text-sm sm:text-base px-6 py-3"
                  icon={<MessageCircle className="w-5 h-5 text-emerald-600" />}
                >
                  Pesan Cepat via WhatsApp
                </Button>
              </a>
            </div>

            {/* Poin Kepercayaan (Trust Proof) */}
            <div className="pt-4 border-t border-slate-200/80 grid grid-cols-3 gap-4 text-xs sm:text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[11px] shrink-0">
                  ✓
                </div>
                <span className="font-semibold text-slate-800">100% Halal Resmi</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[11px] shrink-0">
                  ✓
                </div>
                <span className="font-semibold text-slate-800">Suhu -18°C Terjaga</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-[11px] shrink-0">
                  ✓
                </div>
                <span className="font-semibold text-slate-800">Area Kapuas Kuala</span>
              </div>
            </div>
          </div>

          {/* Banner Video Toko UMKM Menggugah Selera (Looping Video Sesuai Request Pengguna) */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl border-4 border-white bg-slate-950 aspect-4/3 group">
              <video
                src="/toko_azizah_hero.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent pointer-events-none" />

              <div className="absolute bottom-4 left-4 right-4 text-white pointer-events-none">
                <div className="flex items-center gap-1.5 mb-1">
                  <Badge variant="success" showDot>
                    Toko Buka
                  </Badge>
                  <span className="text-[11px] font-semibold text-slate-200">
                    Gerai Resmi Toko Azizah
                  </span>
                </div>
                <div className="text-base sm:text-lg font-black tracking-tight drop-shadow-sm">
                  Lupak Dalam, Kapuas Kuala
                </div>
              </div>
            </div>

            {/* Kartu Mengambang Kiri (Floating Badge) */}
            <div className="hidden sm:flex absolute -bottom-4 -left-4 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 shadow-lg items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-50 text-blue-600">
                <Snowflake className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-bold text-slate-900">Rantai Dingin Optimal</div>
                <div className="text-[10px] text-slate-500">Kualitas & Kesegaran Terjaga</div>
              </div>
            </div>

            {/* Kartu Mengambang Kanan (Floating Badge) */}
            <div className="hidden sm:flex absolute -top-4 -right-4 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 shadow-lg items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-bold text-slate-900">Sertifikasi Halal</div>
                <div className="text-[10px] text-slate-500">100% Halal & Bersih</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PILIHAN KATEGORI POPULER (Inspirasi Menu Varian Belfoods) */}
      <section id="kategori" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-left">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block">
              Varian Olahan
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Kategori Frozen Food Favorit
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Pilih kategori untuk memfilter menu cepat
          </p>
        </div>

        {/* Bar Tombol Kategori Bergaya Card Interaktif */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all duration-200 flex flex-col justify-between ${isSelected
                    ? 'border-blue-600 bg-blue-600 text-white shadow-md transform -translate-y-0.5'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Sparkles
                    className={`w-4 h-4 ${isSelected ? 'text-blue-200' : 'text-slate-400'
                      }`}
                  />
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  )}
                </div>
                <div className="font-bold text-xs leading-snug">{cat.name}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. DAFTAR KATALOG DENGAN ANIMASI INTERAKTIF */}
      <section id="katalog" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
          <div className="text-left">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Koleksi Menu Siap Masak
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik tombol 'Pesan via WA' untuk memesan langsung ke toko Frozen Food Azizah
            </p>
          </div>

          {/* Kolom Pencarian */}
          <div className="w-full sm:w-80">
            <Input
              placeholder="Cari nugget, sosis, bakso, dimsum..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Grid Produk Responsive 4 Kolom di Layar Lebar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.length === 0 ? (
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
                    }}
                    className="mt-2 text-xs font-semibold"
                  >
                    Tampilkan Semua Produk
                  </Button>
                }
              />
            </div>
          ) : (
            filteredProducts.map((product) => {
              const status = getStockStatus(product.stock, product.minStock);
              const isOutOfStock = product.stock <= 0;

              const orderUrl = `https://wa.me/6281234567890?text=${encodeURIComponent(
                `Halo Frozen Food Azizah, saya ingin memesan: ${product.name} (${formatRupiah(
                  product.price
                )}). Apakah stok masih tersedia?`
              )}`;

              return (
                <Card
                  key={product.id}
                  className="flex flex-col justify-between group hover:border-blue-300 hover:shadow-lg transition-all duration-300 bg-white rounded-3xl overflow-hidden hover:-translate-y-1"
                >
                  <div>
                    {/* Foto Produk dengan Hover Zoom Halus */}
                    <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                        loading="lazy"
                      />
                      <div className="absolute top-3 right-3">
                        <Badge variant={status.variant} showDot>
                          {status.label}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-4 space-y-2 text-left">
                      <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider block">
                        {product.unit}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 pt-0">
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="text-left">
                        <div className="text-base font-black text-slate-900">
                          {formatRupiah(product.price)}
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                          {isOutOfStock ? 'Segera Restok' : `Tersedia: ${product.stock} pack`}
                        </span>
                      </div>

                      <a
                        href={orderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={isOutOfStock ? 'pointer-events-none opacity-40' : ''}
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
              );
            })
          )}
        </div>
      </section>

      {/* 4. SECTION KEUNGGULAN (Kenapa Memilih Kami?) */}
      <section id="keunggulan" className="space-y-6 pt-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <Badge variant="info">Standar Kualitas</Badge>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Kenapa Memilih Frozen Food Azizah?
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Komitmen kami menyajikan kualitas makanan beku terbaik untuk konsumsi sehari-hari keluarga Anda di Kapuas Kuala dan sekitarnya.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          <Card className="p-5 border-slate-200 bg-white space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <Snowflake className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Rantai Dingin Terjaga</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Disimpan di suhu beku optimal (-18°C) sehingga tekstur, kelezatan, dan kandungan nutrisi tetap terjaga prima.
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">100% Halal & Bersih</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Semua produk memiliki sertifikasi halal resmi dari MUI/Kemenag, terjamin kebersihan kemasan dan bahan bakunya.
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <Truck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Pengantaran Cepat</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Siap antar langsung ke rumah Anda di wilayah Kapuas Kuala & sekitarnya. Dikemas rapi agar tidak lumer saat di perjalanan.
            </p>
          </Card>

          <Card className="p-5 border-slate-200 bg-white space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Harga UMKM Bersahabat</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Harga hemat bersaing, sangat cocok untuk kebutuhan lauk sehari-hari, bekal anak, maupun pasokan usaha kuliner.
            </p>
          </Card>
        </div>
      </section>

      {/* 5. CARA MUDAH PEMESANAN */}
      <section className="bg-white/80 backdrop-blur-md rounded-3xl p-6 sm:p-10 border border-slate-200 text-left shadow-xs">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              3 Langkah Mudah Memesan
            </h2>
            <p className="text-xs text-slate-500">
              Belanja frozen food praktis dari kenyamanan rumah Anda
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                1
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Pilih Menu Favorit</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Cari makanan beku yang Anda inginkan di katalog atas, cek harga dan ketersediaan stoknya.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                2
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Kirim Pesan WhatsApp</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Klik tombol 'Pesan', format pesanan otomatis terisi. Konfirmasi jumlah dan alamat kirim Anda.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                3
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Diantar & Bayar Mudah</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Pesanan diantar ke alamat Anda dalam kondisi beku. Bayar praktis via QRIS, Transfer BCA, atau Tunai.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. KONTAK & LOKASI TOKO KAMI (Desain Terinspirasi Modern Map Studio) */}
      <section id="kontak" className="space-y-6 pt-4 text-left">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-widest block">
              Hubungi & Kunjungi
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
              Kontak & Lokasi Toko Kami
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            Kunjungi gerai fisik kami atau pesan via WhatsApp untuk pengiriman cepat
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Sisi Kiri: Kartu Informasi Kontak Lengkap Toko (5 Kolom) */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="success" showDot>
                  Toko Buka Setiap Hari
                </Badge>
                <span className="text-xs font-semibold text-slate-500">
                  {STORE_PROFILE.operatingHours}
                </span>
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                  {STORE_PROFILE.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {STORE_PROFILE.tagline}. Melayani pembelian langsung di toko maupun pemesanan antar di wilayah Kapuas Kuala dan sekitarnya.
                </p>
              </div>

              <div className="space-y-3.5 pt-2 text-xs text-slate-600 border-t border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Alamat Resmi:</div>
                    <p className="text-slate-600 leading-relaxed mt-0.5">
                      {STORE_PROFILE.address}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Jam Operasional:</div>
                    <p className="text-slate-600 leading-relaxed mt-0.5">
                      {STORE_PROFILE.operatingHours} (Buka Setiap Hari)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 mt-0.5">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900">Kontak Telepon / WhatsApp:</div>
                    <p className="text-slate-600 leading-relaxed mt-0.5">
                      {STORE_PROFILE.phone} (a.n {STORE_PROFILE.owner})
                    </p>
                  </div>
                </div>
              </div>

              {/* Rincian Pembayaran */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <div className="text-[11px] font-bold text-slate-800">Metode Pembayaran Resmi:</div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tunai (Cash), QRIS All Payment, serta Transfer Bank BCA ({STORE_PROFILE.bankAccount.number} a.n {STORE_PROFILE.bankAccount.holder}).
                </p>
              </div>
            </div>

            {/* Tombol Aksi Kontak WhatsApp */}
            <div className="pt-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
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
          </div>

          {/* Sisi Kanan: Kartu Peta Google Maps Detail (7 Kolom, Inspirasi Dark Card Modern) */}
          <div className="lg:col-span-7 rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-7 text-white shadow-xl flex flex-col justify-between space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600/30 border border-blue-500/40 text-blue-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                    Peta Lokasi Toko Kami
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Lupak Dalam, Kec. Kapuas Kuala, Kab. Kapuas, Kalimantan Tengah
                  </p>
                </div>
              </div>

              <a
                href={STORE_PROFILE.googleMapsUrl}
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
                src={STORE_PROFILE.googleMapsEmbedUrl}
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
                  Jl. Keramat No.RT.05, Lupak Dalam 73583
                </span>
              </div>

              <a
                href={STORE_PROFILE.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors underline underline-offset-4"
              >
                <span>Petunjuk Arah Google Maps</span>
                <Navigation className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
