import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { formatRupiah } from '../../utils/formatters';
import { generateCaptionApi } from '../../services/aiService';
import {
  Copy,
  Check,
  RefreshCw,
  Hash,
  AlertCircle,
  Share2,
  MessageCircle,
} from 'lucide-react';

/**
 * Menyalin teks ke clipboard secara andal di seluruh perangkat:
 * Laptop (Windows, macOS, Linux), HP (Android, iPhone/iPad Safari), dan desktop.
 * Menggunakan kombinasi navigator.clipboard dan textarea fallback agar tidak perlu memblok manual.
 *
 * @param {string} text - Teks lengkap yang akan disalin.
 * @returns {Promise<boolean>} Status keberhasilan penyalinan.
 */
async function copyToClipboardUniversal(text) {
  if (!text) return false;

  // 1. Coba gunakan Clipboard API modern (didukung mayoritas browser laptop & HP modern)
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Lanjut ke fallback jika ditolak permission atau konteks HTTP
    }
  }

  // 2. Fallback textarea universal (bekerja di HP Android lama, iOS Safari, dan laptop)
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.width = '2em';
    textArea.style.height = '2em';
    textArea.style.padding = '0';
    textArea.style.border = 'none';
    textArea.style.outline = 'none';
    textArea.style.boxShadow = 'none';
    textArea.style.background = 'transparent';
    textArea.style.opacity = '0';
    textArea.setAttribute('readonly', '');

    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    textArea.setSelectionRange(0, text.length);

    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  } catch {
    return false;
  }
}

/**
 * Menyusun draf kalimat promosi alami khas pedagang ramah di Indonesia.
 * @param {object} params
 * @param {string} params.productName
 * @param {number} params.price
 * @param {string} params.tone - 'antusias' | 'santai' | 'profesional'
 * @param {string} [params.promoDetail]
 * @returns {string}
 */
function composeHumanCaption({ productName, price, tone, promoDetail }) {
  const priceFormatted = formatRupiah(price);
  const detailSentence = promoDetail && promoDetail.trim() ? `${promoDetail.trim()}. ` : '';

  if (tone === 'santai') {
    return `Lagi bingung mau siapin camilan apa buat keluarga di rumah? Cobain ${productName} dari Toko Frozen Food Azizah yuk.\n\nPraktis tinggal goreng atau hangatkan sebentar, rasanya enak dan cocok buat teman santai sore. Harganya terjangkau, cuma ${priceFormatted} per kemasan.\n\n${detailSentence}Yang mau pesan atau tanya stok, langsung hubungi WhatsApp toko kami ya!`;
  }

  if (tone === 'profesional') {
    return `Toko Frozen Food Azizah menyediakan ${productName} dengan standar higienis, halal, dan kesegaran produk yang terjaga rapi dalam suhu optimal.\n\nTersedia dengan harga ${priceFormatted}. Sangat cocok untuk kebutuhan konsumsi harian keluarga maupun persediaan usaha kuliner Anda.\n\n${detailSentence}Untuk informasi ketersediaan stok dan pemesanan, silakan menghubungi kontak resmi kami di Lupak Dalam.`;
  }

  // Default: 'antusias' (Ramah & Hangat)
  return `Kabar gembira buat pelanggan setia Toko Azizah! ${productName} sekarang sudah siap di freezer toko kami.\n\nKualitasnya terjamin segar, rasanya lezat, dan harganya hemat hanya ${priceFormatted}.\n\n${detailSentence}Yuk lengkapi stok camilan favorit keluarga sebelum kehabisan. Bisa mampir langsung ke gerai kami di Lupak Dalam atau pesan via WhatsApp ya!`;
}

/**
 * Menghapus simbol robotik, tanda bintang tebal berlebih, atau emoji yang tidak wajar.
 * @param {string} text
 * @returns {string}
 */
function cleanHumanText(text) {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_{1,2}(.*?)_{1,2}/g, '$1')
    .replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Modal Generator Caption Promosi Medsos (Dengan Fitur Copy Universal Semua Device).
 *
 * @param {object} props
 * @param {boolean} props.isOpen - Status buka/tutup modal.
 * @param {Function} props.onClose - Callback saat modal ditutup.
 * @param {object} props.product - Data produk yang akan dibuatkan tulisan promosi.
 */
export function PromoCaptionModal({ isOpen, onClose, product }) {
  const [tone, setTone] = useState('antusias');
  const [promoDetail, setPromoDetail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generatedCaption, setGeneratedCaption] = useState('');
  const [hashtags, setHashtags] = useState([]);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!product) return null;

  const handleGenerate = async () => {
    setIsLoading(true);
    setErrorMsg('');
    setCopied(false);

    try {
      const res = await generateCaptionApi({
        productId: product.id,
        tone,
        promoDetail: promoDetail.trim() || undefined,
      });

      let finalCaption = '';
      let finalTags = [];

      if (res && res.data && res.data.caption) {
        finalCaption = cleanHumanText(res.data.caption);
        finalTags = Array.isArray(res.data.hashtags)
          ? res.data.hashtags.map((t) => t.replace(/[^a-zA-Z0-9#]/g, ''))
          : [];
      } else {
        finalCaption = composeHumanCaption({
          productName: product.name,
          price: product.price,
          tone,
          promoDetail,
        });
      }

      if (finalTags.length === 0) {
        const catTag = product.category ? `#${product.category.replace(/[^a-zA-Z0-9]/g, '')}` : '#FrozenFood';
        finalTags = ['#FrozenFoodAzizah', '#KulinerKapuas', '#CamilanPraktis', '#LupakDalam', catTag].filter(Boolean);
      }

      setGeneratedCaption(finalCaption);
      setHashtags(finalTags);
    } catch {
      const fallbackCaption = composeHumanCaption({
        productName: product.name,
        price: product.price,
        tone,
        promoDetail,
      });
      const catTag = product.category ? `#${product.category.replace(/[^a-zA-Z0-9]/g, '')}` : '#FrozenFood';

      setGeneratedCaption(fallbackCaption);
      setHashtags(['#FrozenFoodAzizah', '#KulinerKapuas', '#CamilanPraktis', '#LupakDalam', catTag].filter(Boolean));
    } finally {
      setIsLoading(false);
    }
  };

  // Salin teks langsung tanpa perlu blok manual (Didukung di Laptop, Tablet, & HP)
  const handleCopy = async () => {
    if (!generatedCaption) return;
    const fullText = `${generatedCaption}\n\n${hashtags.join(' ')}`;
    const success = await copyToClipboardUniversal(fullText);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // Buka langsung aplikasi WhatsApp dengan draf teks terisi otomatis (Sangat memudahkan pengguna HP)
  const handleShareToWhatsApp = () => {
    if (!generatedCaption) return;
    const fullText = `${generatedCaption}\n\n${hashtags.join(' ')}`;
    const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(fullText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleReset = () => {
    setGeneratedCaption('');
    setHashtags([]);
    setPromoDetail('');
    setErrorMsg('');
    setCopied(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        handleReset();
        onClose();
      }}
      title="Generator Caption Promosi Medsos"
      size="md"
    >
      <div className="space-y-4 text-xs">
        {/* Ringkasan Master Produk Target */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              Produk Pilihan
            </span>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              {product.name}
            </h4>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {product.category || 'Makanan Beku'} • Sisa Stok:{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {product.stock} unit
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white block">
              {formatRupiah(product.price)}
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
              SKU: {product.sku || product.id?.slice(0, 8)}
            </span>
          </div>
        </div>

        {/* Pilihan Gaya Bahasa */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Gaya Bahasa / Nada Tulisan:
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'antusias', label: 'Ramah & Hangat' },
              { id: 'santai', label: 'Santai & Akrab' },
              { id: 'profesional', label: 'Rapi & Sopan' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTone(t.id)}
                className={`py-2 px-2.5 rounded-xl border text-center transition-all ${
                  tone === t.id
                    ? 'border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold shadow-2xs'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/80 font-medium'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Opsional Detail Penawaran / Promo Khusus */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
            Catatan Promo Tambahan (Opsional):
          </label>
          <Input
            placeholder="Contoh: Beli 2 gratis 1 saus sambal, promo akhir pekan ini saja"
            value={promoDetail}
            onChange={(e) => setPromoDetail(e.target.value)}
          />
        </div>

        {/* Pesan Error jika Ada */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tombol Buat Draf */}
        {!generatedCaption && (
          <Button
            isFullWidth
            size="md"
            onClick={handleGenerate}
            disabled={isLoading}
            icon={isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
            className="bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold rounded-xl shadow-xs"
          >
            {isLoading ? 'Menyusun Kalimat...' : 'Hasilkan Draf Caption AI'}
          </Button>
        )}

        {/* Area Tampilan Hasil Caption dengan Tombol Salin Cepat Multi-Device */}
        {generatedCaption && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-slate-500" />
                Draf Siap Kirim
              </span>

              {/* Tombol Salin Cepat di Sudut Atas (Praktis untuk Pengguna Laptop & PC) */}
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700"
                title="Salin langsung seluruh teks tanpa perlu memblok manual"
              >
                {copied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Salin Cepat</span>
                  </>
                )}
              </button>
            </div>

            {/* Kotak Teks Hasil Caption */}
            <div className="relative p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap font-sans text-xs max-h-52 overflow-y-auto select-all">
              {generatedCaption}
            </div>

            {/* Tagar (Hashtags) */}
            {hashtags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Hash className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                {hashtags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-mono border border-slate-200/80 dark:border-slate-700/80"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Petunjuk Salin Semua Device */}
            <p className="text-[10.5px] text-slate-400 dark:text-slate-500">
              💡 Klik tombol <strong>Salin Caption</strong> di bawah untuk menyalin seluruh teks dan tagar ke papan klip tanpa repot memblok manual.
            </p>

            {/* Aksi Multi-Device: Tulis Ulang, Kirim WhatsApp, dan Salin Lengkap */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerate}
                disabled={isLoading}
                icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
                className="border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold rounded-xl"
              >
                Tulis Ulang
              </Button>

              {/* Tombol Bagikan Langsung ke WhatsApp (Sangat nyaman di HP) */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleShareToWhatsApp}
                icon={<MessageCircle className="w-4 h-4 text-emerald-600" />}
                className="border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300 font-semibold rounded-xl"
                title="Buka langsung WhatsApp dengan teks caption otomatis terisi"
              >
                Buka WhatsApp
              </Button>

              {/* Tombol Salin Utama (Bekerja di Laptop & HP) */}
              <Button
                size="sm"
                onClick={handleCopy}
                icon={copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                className={`flex-1 font-bold rounded-xl transition-all ${
                  copied
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900'
                }`}
              >
                {copied ? 'Tersalin ke Clipboard!' : 'Salin Caption'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
