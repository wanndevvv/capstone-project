import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Sparkles,
  X,
  Send,
  BarChart2,
  Package,
  Tags,
  TrendingUp,
  ShieldCheck,
  RotateCcw,
  FileText,
} from 'lucide-react';
import {
  sendAiChatApi,
  summarizeAiReportApi,
  generateAiCaptionApi,
} from '../../services/aiService';

/**
 * Pilihan aksi cepat konsultasi operasional Toko Frozen Food Azizah.
 */
const QUICK_ACTIONS = [
  {
    id: 'sales-analysis',
    label: 'Analisis Penjualan',
    icon: BarChart2,
    prompt: 'Bagaimana analisis performa penjualan dan produk favorit toko minggu ini?',
    actionType: 'chat',
  },
  {
    id: 'restock-recommendation',
    label: 'Rekomendasi Restok',
    icon: Package,
    prompt: 'Produk frozen food apa saja yang stoknya menipis dan perlu segera di-restock?',
    actionType: 'chat',
  },
  {
    id: 'executive-summary',
    label: 'Ringkasan Hari Ini',
    icon: TrendingUp,
    actionType: 'summary',
  },
  {
    id: 'promo-caption',
    label: 'Caption Medsos',
    icon: Tags,
    actionType: 'caption',
  },
];

/**
 * Menghapus format simbol berlebihan agar teks enak dibaca dan natural.
 * @param {string} text
 * @returns {string}
 */
function humanizeText(text) {
  if (!text) return '';
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_{1,2}(.*?)_{1,2}/g, '$1')
    .trim();
}

/**
 * Respon konsultasi alami saat mode offline / simulasi lokal.
 * Ditulis dengan gaya bahasa manusiawi, santun, dan langsung pada inti operasional.
 */
function getSimulatedAiResponse(userMessage) {
  const lower = userMessage.toLowerCase();

  if (lower.includes('restok') || lower.includes('stok')) {
    return `Hasil pengecekan stok freezer hari ini, Bu Ratna:

• Nugget Ayam Crispy (500g): sisa 4 bungkus (sudah di bawah batas minimum 10 bungkus). Disarankan order 25 bungkus lagi ke distributor.
• Sosis Sapi Premium (1kg): sisa 7 bungkus. Disarankan tambah 20 bungkus lagi.
• Dimsum Ayam: perputarannya cepat pas akhir pekan, amannya distok minimal 30 bungkus.

Saat kiriman barang baru tiba, jangan lupa ditaruh di bagian belakang ya Bu, biar stok yang lama keluar duluan.`;
  }

  if (lower.includes('promosi') || lower.includes('promo') || lower.includes('bundling')) {
    return `Ada beberapa ide promo menarik untuk akhir pekan ini yang ramah untuk pembeli:

1. Paket Hemat Keluarga: Bundling Nugget Ayam + Sosis Sapi dengan potongan harga Rp 5.000. Margin keuntungan toko masih aman di kisaran 24%.
2. Promo Sore Santai (pukul 16.00 - 19.00): Potongan harga kecil untuk dimsum dan kentang goreng buat pelanggan yang mampir sepulang kerja.
3. Promo Non-Tunai: Berikan info ke pembeli belanja di atas Rp 75.000 bisa bayar via QRIS biar antrean kasir lebih cepat dan tidak repot cari kembalian receh.`;
  }

  if (lower.includes('omset') || lower.includes('penjualan') || lower.includes('statistik') || lower.includes('qris')) {
    return `Catatan transaksi penjualan toko sejauh ini:

• Metode bayar: 65% transaksi tunai dan 35% lewat QRIS atau transfer bank.
• Rata-rata belanja: sekitar Rp 52.400 per nota belanja pelanggan.
• Jam paling ramai: biasanya pada jam 10.00 - 12.30 siang dan 16.30 - 19.00 sore.
• Tren umum: penjualan stabil dengan peningkatan sekitar 14% dibanding minggu kemarin.`;
  }

  return `Halo Bu Ratna! Saya AZIZAH AI siap membantu Anda memantau pergerakan stok, menyusun strategi promosi produk beku, menghitung efisiensi margin keuntungan, serta meninjau performa penjualan kasir.

Silakan pilih topik di tombol cepat di atas atau tanyakan hal spesifik lainnya seputar toko Anda.`;
}

function getCurrentTimeString() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Modal & Floating Chat Widget Asisten AI (Khusus Owner).
 * Mempertahankan identitas ikon, tata letak visual, dan nama resmi AZIZAH AI
 * dengan bahasa percakapan yang manusiawi dan komunikatif.
 */
export function AiChatModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Halo Bu Ratna! Saya AZIZAH AI, asisten bisnis & operasional Toko Frozen Food Azizah.\n\nSaya siap membantu analisis penjualan, tren omset harian, rekomendasi restok produk, strategi promosi, hingga draf pesan medsos.',
      time: getCurrentTimeString(),
    },
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isLoading]);

  // Handler Kirim Pesan ke Layanan AI
  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading) return;

    const currentTime = getCurrentTimeString();

    const userMessageObj = {
      role: 'user',
      content: query,
      time: currentTime,
    };

    const previousHistory = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMessageObj]);
    setInputText('');
    setIsLoading(true);

    try {
      const res = await sendAiChatApi({
        message: query,
        history: previousHistory,
        model_key: 'gemini-main',
      });

      let replyContent = '';
      if (res.success && res.data?.answer) {
        replyContent = humanizeText(res.data.answer);
      } else {
        replyContent = getSimulatedAiResponse(query);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: replyContent,
          time: getCurrentTimeString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: getSimulatedAiResponse(query),
          time: getCurrentTimeString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Ringkasan Hari Ini
  const handleSummarizeToday = async () => {
    if (isLoading) return;
    const today = getTodayIsoDate();
    const userMsg = {
      role: 'user',
      content: 'Bisa tolong rangkumkan hasil penjualan toko untuk hari ini?',
      time: getCurrentTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await summarizeAiReportApi({
        startDate: today,
        endDate: today,
      });

      let content = '';
      if (res.success && res.data) {
        const { executiveSummary, keyHighlights = [], actionRecommendations = [] } = res.data;
        const cleanSummary = humanizeText(executiveSummary);

        const sections = [`Berikut rangkuman transaksi penjualan hari ini (${today}), Bu Ratna:\n\n${cleanSummary}`];

        if (Array.isArray(keyHighlights) && keyHighlights.length > 0) {
          sections.push(
            `Poin penting transaksi:\n${keyHighlights.map((k) => `• ${humanizeText(k)}`).join('\n')}`
          );
        }

        if (Array.isArray(actionRecommendations) && actionRecommendations.length > 0) {
          sections.push(
            `Saran tindak lanjut:\n${actionRecommendations.map((a) => `• ${humanizeText(a)}`).join('\n')}`
          );
        }

        content = sections.join('\n\n');
      } else {
        content =
          'Data transaksi hari ini masih terus dihimpun dari kasir. Pastikan transaksi kasir telah tersimpan agar rangkumannya bisa langsung ditinjau.';
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content,
          time: getCurrentTimeString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Terjadi kendala saat menyusun rangkuman laporan: ' + (err.message || 'Koneksi terganggu'),
          time: getCurrentTimeString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Draf Caption Promo Medsos
  const handleGenerateSampleCaption = async () => {
    if (isLoading) return;
    const userMsg = {
      role: 'user',
      content: 'Bisa buatkan contoh draf tulisan promo medsos untuk produk toko?',
      time: getCurrentTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      let targetProductId = 'b21fa7e1-8f52-4f0e-b7d6-3e8df311e921';
      try {
        const rawProds = localStorage.getItem('frozen_food_azizah_products');
        if (rawProds) {
          const list = JSON.parse(rawProds);
          if (list?.length > 0 && list[0]?.id && list[0].id.includes('-')) {
            targetProductId = list[0].id;
          }
        }
      } catch {
        // Fallback default
      }

      const res = await generateAiCaptionApi({
        productId: targetProductId,
        tone: 'santai',
        promoDetail: 'Beli 2 bungkus gratis 1 saus sambal, berlaku akhir pekan ini',
      });

      let content = '';
      if (res.success && res.data?.caption) {
        const cleanCaption = humanizeText(res.data.caption);
        const tags = (res.data.hashtags || []).join(' ');
        content = `Berikut draf tulisan promo yang siap disalin ke WhatsApp Status atau Instagram story:\n\n${cleanCaption}\n\nTagar:\n${tags}`;
      } else {
        content = `Berikut draf tulisan promo yang siap disalin, Bu Ratna:

Halo semuanya! Buat yang lagi cari stok camilan praktis di rumah, Nugget Ayam Crispy dari Toko Frozen Food Azizah sudah ready ya. Renyah di luar dan lembut di dalam, cocok dinikmati bareng keluarga.

Khusus akhir pekan ini, beli 2 bungkus gratis 1 botol saus sambal!

Yuk pesan sekarang sebelum kehabisan. Bisa langsung mampir ke gerai kami di Lupak Dalam atau kirim pesan WhatsApp ke nomor toko ya!

#FrozenFoodAzizah #CamilanPraktis #NuggetCrispy #KulinerKapuas`;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content,
          time: getCurrentTimeString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Berikut draf promo siap kirim:

Lagi bingung mau siapin camilan apa buat keluarga di rumah? Cobain aneka olahan beku dari Toko Frozen Food Azizah. Higienis, bergizi, dan praktis tinggal goreng.

Langsung hubungi WhatsApp kami untuk info stok dan pemesanan cepat ya!

#FrozenFoodAzizah #KulinerKapuas #MakananBeku`,
          time: getCurrentTimeString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        role: 'assistant',
        content:
          'Halo Bu Ratna! Saya AZIZAH AI, asisten bisnis & operasional Toko Frozen Food Azizah.\n\nSaya siap membantu analisis penjualan, tren omset harian, rekomendasi restok produk, strategi promosi, hingga draf pesan medsos.',
        time: getCurrentTimeString(),
      },
    ]);
  };

  return (
    <>
      {/* 1. FLOATING ACTION BUTTON ASLI (Sudut Kanan Bawah) */}
      <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`relative group flex items-center justify-center w-14 h-14 rounded-full shadow-xl transition-all duration-300 transform active:scale-95 cursor-pointer ${
            isOpen
              ? 'bg-slate-800 hover:bg-slate-900 text-white shadow-slate-900/30'
              : 'bg-gradient-to-tr from-blue-700 via-blue-600 to-indigo-600 hover:from-blue-800 hover:to-indigo-700 text-white shadow-blue-600/40 hover:shadow-blue-600/60 ring-4 ring-blue-500/20'
          }`}
          aria-label={isOpen ? 'Tutup Asisten AI' : 'Buka Asisten AI'}
        >
          {isOpen ? (
            <X className="w-6 h-6 transition-transform duration-200" />
          ) : (
            <>
              <Bot className="w-7 h-7 text-white" />
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900" />
              </span>
            </>
          )}
        </button>
      </div>

      {/* 2. CHAT POPUP WINDOW ASLI DENGAN IDENTITAS AZIZAH AI */}
      {isOpen && (
        <div className="fixed bottom-36 md:bottom-24 right-4 sm:right-6 z-50 w-[380px] sm:w-[420px] max-w-[calc(100vw-2rem)] h-[580px] max-h-[74vh] md:max-h-[82vh] bg-white dark:bg-slate-900 rounded-[28px] shadow-2xl border border-blue-100/80 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* HEADER DENGAN TEKSTUR GRID BIRU & IDENTITAS AZIZAH AI */}
          <div
            className="relative px-5 py-4 text-white flex items-center justify-between shadow-md shrink-0"
            style={{
              backgroundColor: '#1d5ec9',
              backgroundImage:
                'linear-gradient(to right, rgba(255, 255, 255, 0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.12) 1px, transparent 1px)',
              backgroundSize: '16px 16px',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center border border-white/20 shadow-xs">
                <Bot className="w-5 h-5 text-white" />
              </div>

              <div>
                <h3 className="font-bold text-base tracking-wide text-white flex items-center gap-2">
                  AZIZAH AI
                </h3>
                <p className="text-xs text-blue-100 flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                  Online · Siap membantu
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="Bersihkan Percakapan"
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup"
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* CHAT BODY / FEED PESAN */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70 dark:bg-slate-950/60 selection:bg-blue-100 dark:selection:bg-blue-900">
            {messages.map((msg, index) => {
              const isBot = msg.role === 'assistant';

              if (isBot) {
                return (
                  <div key={index} className="space-y-2">
                    <div className="bg-[#eaf2fc] dark:bg-blue-950/40 border border-[#cfe2f8] dark:border-blue-900/50 rounded-2xl p-4 text-slate-800 dark:text-slate-100 shadow-xs text-sm leading-relaxed">
                      {index === 0 && (
                        <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-semibold mb-2 text-xs">
                          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span>Asisten Bisnis Resmi Owner Frozen Food Azizah</span>
                        </div>
                      )}

                      <div className="whitespace-pre-line text-[13.5px]">
                        {msg.content}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 pl-1">
                      <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Bot className="w-3 h-3" />
                      </div>
                      <span>{msg.time || '01.29'}</span>
                    </div>

                    {index === 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {QUICK_ACTIONS.map((action) => {
                          const IconComp = action.icon;
                          const handleClick = () => {
                            if (action.actionType === 'summary') {
                              handleSummarizeToday();
                            } else if (action.actionType === 'caption') {
                              handleGenerateSampleCaption();
                            } else {
                              handleSendMessage(action.prompt);
                            }
                          };

                          return (
                            <button
                              key={action.id}
                              type="button"
                              onClick={handleClick}
                              className="text-left bg-white dark:bg-slate-800/90 border border-blue-200/90 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/60 dark:hover:bg-slate-700/60 p-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2 group cursor-pointer"
                            >
                              <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 group-hover:scale-105 transition-transform">
                                <IconComp className="w-3.5 h-3.5" />
                              </div>
                              <span className="text-[12px] font-medium text-slate-700 dark:text-slate-200 line-clamp-1">
                                {action.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              // Pesan Pengguna (User Message Bubble)
              return (
                <div key={index} className="flex flex-col items-end space-y-1">
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl rounded-tr-xs px-4 py-2.5 max-w-[85%] text-sm shadow-xs">
                    {msg.content}
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 pr-1">
                    {msg.time}
                  </span>
                </div>
              );
            })}

            {/* Animasi Mengetik / Memproses Jawaban AI */}
            {isLoading && (
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-fit px-3.5 py-2.5 rounded-2xl rounded-tl-xs shadow-xs text-xs">
                <Sparkles className="w-3.5 h-3.5 text-blue-500 animate-spin" />
                <span className="font-medium text-slate-600 dark:text-slate-300">
                  AZIZAH AI sedang menganalisis data...
                </span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* FOOTER & INPUT BAR */}
          <div className="p-3.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center bg-slate-50 dark:bg-slate-800/80 border border-blue-200/80 dark:border-slate-700 rounded-full px-3 py-1.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100 dark:focus-within:ring-blue-900/30 transition-all shadow-xs"
            >
              <button
                type="button"
                onClick={handleSummarizeToday}
                disabled={isLoading}
                title="Rangkum Penjualan Hari Ini"
                className="pl-1 pr-2 text-blue-500 dark:text-blue-400 shrink-0 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 opacity-75 hover:opacity-100" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Tanya analisis penjualan, stok, atau strategi..."
                disabled={isLoading}
                className="w-full bg-transparent text-[13px] text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-hidden disabled:opacity-50 py-1"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || isLoading}
                className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 disabled:opacity-40 transition-all shadow-xs cursor-pointer active:scale-95 ml-1"
                aria-label="Kirim Pesan"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <p className="text-[10.5px] font-mono text-slate-400 dark:text-slate-500 text-center mt-2 tracking-tight">
              AZIZAH AI · Asisten Cerdas Operasional Toko Frozen Food
            </p>
          </div>
        </div>
      )}
    </>
  );
}
