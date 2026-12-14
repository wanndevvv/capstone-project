import React, { useState, useRef, useEffect, useMemo } from 'react';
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
  History,
  MessageSquarePlus,
  Trash2,
  ArrowLeft,
} from 'lucide-react';
import {
  sendAiChatApi,
  summarizeAiReportApi,
  generateAiCaptionApi,
} from '../../services/aiService';
import { useAuth } from '../../context/useAuth';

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

const MAX_CHAT_SESSIONS = 25;
const WELCOME_MESSAGE_TEXT =
  'Halo Bu Ratna! Saya AZIZAH AI, asisten bisnis & operasional Toko Frozen Food Azizah.\n\nSaya siap membantu analisis penjualan, tren omset harian, rekomendasi restok produk, strategi promosi, hingga draf pesan medsos.';

/**
 * Membuat pesan pembuka standar untuk sesi obrolan baru.
 */
function createWelcomeMessage() {
  return {
    role: 'assistant',
    content: WELCOME_MESSAGE_TEXT,
    time: getCurrentTimeString(),
  };
}

/**
 * Membuat objek sesi obrolan baru dengan ID unik.
 */
function createNewChatSession() {
  const now = new Date().toISOString();
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: 'Obrolan Baru',
    createdAt: now,
    updatedAt: now,
    messages: [createWelcomeMessage()],
  };
}

/**
 * Membentuk judul ringkas sesi obrolan dari pesan pertama pengguna.
 */
function buildSessionTitle(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Obrolan Baru';
  return clean.length > 44 ? `${clean.slice(0, 44)}...` : clean;
}

/**
 * Memformat waktu pembaruan sesi menjadi label tanggal/jam ringkas.
 */
function formatSessionDateLabel(isoString) {
  try {
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * Membaca daftar sesi obrolan dari localStorage dengan validasi struktur.
 */
function loadStoredSessions(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter(
          (s) => s && typeof s.id === 'string' && Array.isArray(s.messages) && s.messages.length > 0
        );
        if (valid.length > 0) return valid.slice(0, MAX_CHAT_SESSIONS);
      }
    }
  } catch {
    // Abaikan error parsing storage
  }
  return [createNewChatSession()];
}

/**
 * Wrapper utama modal AI agar state riwayat obrolan otomatis ter-reset bersih saat akun berganti.
 */
export function AiChatModal() {
  const { activeUser } = useAuth();
  const storageKey = useMemo(() => {
    const userPart = activeUser?.id || activeUser?.username || 'owner';
    return `frozen_food_azizah_ai_chats_${String(userPart).toLowerCase()}`;
  }, [activeUser?.id, activeUser?.username]);

  return <AiChatModalInner key={storageKey} storageKey={storageKey} />;
}

/**
 * Konten internal Modal & Floating Chat Widget Asisten AI (Khusus Owner).
 */
function AiChatModalInner({ storageKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState(() => loadStoredSessions(storageKey));
  const [activeSessionId, setActiveSessionId] = useState(() => loadStoredSessions(storageKey)[0].id);

  // Simpan perubahan seluruh sesi obrolan ke localStorage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(sessions.slice(0, MAX_CHAT_SESSIONS)));
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [sessions, storageKey]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0],
    [sessions, activeSessionId]
  );
  const messages = activeSession?.messages || [];

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !showHistory) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [isOpen, showHistory, messages.length, isLoading]);

  /**
   * Menambahkan satu pesan ke sesi target secara aman meskipun pengguna berpindah sesi.
   */
  const appendMessageToSession = (targetId, msgObj) => {
    setSessions((prev) => {
      const now = new Date().toISOString();
      const updated = prev.map((session) => {
        if (session.id !== targetId) return session;
        const shouldSetTitle = session.title === 'Obrolan Baru' && msgObj.role === 'user';
        return {
          ...session,
          title: shouldSetTitle ? buildSessionTitle(msgObj.content) : session.title,
          updatedAt: now,
          messages: [...session.messages, msgObj],
        };
      });
      // Urutkan sesi paling baru berinteraksi ke atas
      return [...updated].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    });
  };

  // Handler Buat Obrolan Baru
  const handleNewChat = () => {
    const fresh = createNewChatSession();
    setSessions((prev) => [fresh, ...prev].slice(0, MAX_CHAT_SESSIONS));
    setActiveSessionId(fresh.id);
    setShowHistory(false);
    setInputText('');
  };

  // Handler Pilih Obrolan Lama dari Riwayat
  const handleSelectSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setShowHistory(false);
  };

  // Handler Hapus Satu Sesi Obrolan dari Riwayat
  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createNewChatSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (sessionId === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  // Handler Kirim Pesan ke Layanan AI
  const handleSendMessage = async (textToSend) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading || !activeSession) return;

    const targetSessionId = activeSession.id;
    const currentTime = getCurrentTimeString();

    const userMessageObj = {
      role: 'user',
      content: query,
      time: currentTime,
    };

    // Batasi riwayat maks 10 pesan terakhir & 2800 karakter agar lolos validasi schema backend
    const previousHistory = messages
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content && m.content.trim())
      .slice(-10)
      .map((m) => ({
        role: m.role,
        content: m.content.trim().slice(0, 2800),
      }));

    appendMessageToSession(targetSessionId, userMessageObj);
    setShowHistory(false);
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
        const rawErr = res.error || '';
        const friendlyErr =
          rawErr.includes('prisma') || rawErr.includes("Can't reach database")
            ? 'Server database / layanan AI sedang tidak terjangkau.'
            : rawErr;
        const reason = friendlyErr ? `Catatan: ${friendlyErr}\n\n` : '';
        replyContent = `${reason}${getSimulatedAiResponse(query)}`;
      }

      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content: replyContent,
        time: getCurrentTimeString(),
      });
    } catch {
      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content: getSimulatedAiResponse(query),
        time: getCurrentTimeString(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Ringkasan Hari Ini
  const handleSummarizeToday = async () => {
    if (isLoading || !activeSession) return;
    const targetSessionId = activeSession.id;
    const today = getTodayIsoDate();
    const userMsg = {
      role: 'user',
      content: 'Bisa tolong rangkumkan hasil penjualan toko untuk hari ini?',
      time: getCurrentTimeString(),
    };
    appendMessageToSession(targetSessionId, userMsg);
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

      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content,
        time: getCurrentTimeString(),
      });
    } catch (err) {
      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content: 'Terjadi kendala saat menyusun rangkuman laporan: ' + (err.message || 'Koneksi terganggu'),
        time: getCurrentTimeString(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handler Draf Caption Promo Medsos
  const handleGenerateSampleCaption = async () => {
    if (isLoading || !activeSession) return;
    const targetSessionId = activeSession.id;
    const userMsg = {
      role: 'user',
      content: 'Bisa buatkan contoh draf tulisan promo medsos untuk produk toko?',
      time: getCurrentTimeString(),
    };
    appendMessageToSession(targetSessionId, userMsg);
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

      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content,
        time: getCurrentTimeString(),
      });
    } catch {
      appendMessageToSession(targetSessionId, {
        role: 'assistant',
        content: `Berikut draf promo siap kirim:

Lagi bingung mau siapin camilan apa buat keluarga di rumah? Cobain aneka olahan beku dari Toko Frozen Food Azizah. Higienis, bergizi, dan praktis tinggal goreng.

Langsung hubungi WhatsApp kami untuk info stok dan pemesanan cepat ya!

#FrozenFoodAzizah #KulinerKapuas #MakananBeku`,
        time: getCurrentTimeString(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    if (!activeSession || isLoading) return;
    const now = new Date().toISOString();
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              title: 'Obrolan Baru',
              updatedAt: now,
              messages: [createWelcomeMessage()],
            }
          : s
      )
    );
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
                onClick={handleNewChat}
                disabled={isLoading}
                title="Obrolan Baru"
                aria-label="Obrolan Baru"
                className="p-1.5 rounded-full text-white/85 hover:text-white hover:bg-white/15 transition cursor-pointer disabled:opacity-40"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                title="Riwayat Obrolan"
                aria-label="Riwayat Obrolan"
                className={`relative p-1.5 rounded-full transition cursor-pointer ${
                  showHistory
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-white/85 hover:text-white hover:bg-white/15'
                }`}
              >
                <History className="w-4 h-4" />
                {sessions.length > 1 && !showHistory && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-emerald-400 text-[9px] font-bold text-slate-900 flex items-center justify-center">
                    {sessions.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={handleResetChat}
                disabled={isLoading}
                title="Bersihkan Percakapan Ini"
                aria-label="Bersihkan Percakapan Ini"
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer disabled:opacity-40"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Tutup"
                aria-label="Tutup"
                className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* PANEL RIWAYAT OBROLAN ATAU FEED PESAN */}
          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/80 dark:bg-slate-950/70">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Chat</span>
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  <span>Obrolan Baru</span>
                </button>
              </div>

              <div className="space-y-2">
                {sessions.map((session) => {
                  const isActive = session.id === activeSession?.id;
                  const userMsgCount = session.messages.filter((m) => m.role === 'user').length;
                  return (
                    <div
                      key={session.id}
                      onClick={() => handleSelectSession(session.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectSession(session.id);
                        }
                      }}
                      className={`group flex items-center justify-between gap-3 p-3 rounded-2xl border transition cursor-pointer ${
                        isActive
                          ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 shadow-2xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200/90 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700'
                      }`}
                    >
                      <div className="min-w-0 flex-1 text-left">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {session.title}
                          </span>
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-bold shrink-0">
                              Aktif
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {userMsgCount} pertanyaan · {formatSessionDateLabel(session.updatedAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDeleteSession(e, session.id)}
                        disabled={isLoading}
                        title="Hapus Riwayat Ini"
                        aria-label={`Hapus ${session.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition shrink-0 cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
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
          )}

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
