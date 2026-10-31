import React, { useState } from 'react';
import { STORE_PROFILE, CATEGORIES, MOCK_PRODUCTS } from '../data/mockData';
import { formatRupiah, getStockStatus } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import {
  Store,
  MapPin,
  Clock,
  MessageCircle,
  Search,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';

/**
 * Halaman Katalog Publik dan Profil Usaha Frozen Food Azizah.
 * Dapat diakses pelanggan secara bebas tanpa perlu login.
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
    <div className="space-y-6">
      {/* Banner Profil Usaha UMKM */}
      <Card className="p-5 sm:p-6 border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Store className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                  {STORE_PROFILE.name}
                </h1>
                <Badge variant="success" showDot>
                  Buka
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {STORE_PROFILE.tagline}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {STORE_PROFILE.operatingHours}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Bontang Baru, Bontang, Kaltim
                </span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col gap-2 shrink-0">
            <a
              href={STORE_PROFILE.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-none"
            >
              <Button
                variant="primary"
                isFullWidth
                icon={<MessageCircle className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Pesan via WhatsApp
              </Button>
            </a>
          </div>
        </div>

        {/* Informasi Pembayaran & Garansi Halal */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Menerima Pembayaran QRIS & Transfer Bank BCA</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>100% Halal, Bersih, dan Higienis Terjaga Suhu Beku</span>
          </div>
        </div>
      </Card>

      {/* Katalog Produk Publik */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">Katalog Produk</h2>
            <p className="text-xs text-slate-500">
              Daftar menu frozen food siap masak. Stok terupdate secara otomatis.
            </p>
          </div>

          {/* Kolom Pencarian */}
          <div className="w-full sm:w-64">
            <Input
              placeholder="Cari makanan beku..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>
        </div>

        {/* Filter Kategori */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Grid Produk Publik */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredProducts.map((product) => {
            const status = getStockStatus(product.stock, product.minStock);
            const isOutOfStock = product.stock <= 0;

            const orderUrl = `https://wa.me/6281234567890?text=${encodeURIComponent(
              `Halo Frozen Food Azizah, saya ingin memesan: ${product.name} (${formatRupiah(product.price)})`
            )}`;

            return (
              <Card
                key={product.id}
                className="flex flex-col justify-between group hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="relative aspect-4/3 overflow-hidden bg-slate-50">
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

                  <div className="p-4 space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                      {product.unit}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {formatRupiah(product.price)}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {isOutOfStock ? 'Segera Restok' : `Stok: ${product.stock} pack`}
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
                        variant="outline"
                        icon={<MessageCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      >
                        Pesan
                      </Button>
                    </a>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
