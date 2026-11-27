import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/useAuth';
import { Calendar, Store } from 'lucide-react';

/**
 * Hook kustom untuk efek animasi mesin tik (Typewriter Effect) yang berulang (looping).
 * Mengetik per karakter -> jeda sejenak saat selesai -> mengulang dari awal secara halus.
 * @param {string} text - Teks lengkap yang akan diketik.
 * @param {number} speedMs - Kecepatan ketikan per karakter (milidetik).
 * @param {number} pauseMs - Waktu jeda setelah selesai sebelum mengulang kembali (milidetik).
 * @returns {{ displayedText: string, isComplete: boolean }}
 */
function useTypewriter(text, speedMs = 45, pauseMs = 2500) {
  const [charCount, setCharCount] = useState(0);

  useEffect(() => {
    if (!text) return;

    let index = 0;
    let timer = null;
    let isCancelled = false;

    function runTypingLoop() {
      if (isCancelled) return;
      index = 0;
      setCharCount(0);

      const typeInterval = setInterval(() => {
        if (isCancelled) {
          clearInterval(typeInterval);
          return;
        }

        index += 1;
        setCharCount(index);

        if (index >= text.length) {
          clearInterval(typeInterval);
          // Beri jeda sejenak agar teks terbaca utuh, lalu ulang kembali dari awal
          timer = setTimeout(() => {
            if (!isCancelled) {
              runTypingLoop();
            }
          }, pauseMs);
        }
      }, speedMs);
    }

    runTypingLoop();

    return () => {
      isCancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [text, speedMs, pauseMs]);

  const displayedText = text.slice(0, charCount);
  const isComplete = Boolean(text && charCount >= text.length);

  return { displayedText, isComplete };
}

/**
 * Format tanggal hari ini dalam format Bahasa Indonesia resmi.
 * Contoh: "Senin, 23 November 2026"
 */
function getFormattedCurrentDate() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

/**
 * Komponen Banner Ucapan Selamat Datang di bagian atas halaman Dashboard.
 * Sesuai instruksi:
 * 1. Tampil di bagian atas (bukan modal di tengah layar).
 * 2. Menggunakan animasi Typewriting yang halus dan profesional.
 * 3. Menyebutkan nama asli petugas kasir (misal: "Ahmad Hidayat") atau nama owner ("Ibu Ratna Wati")
 *    tanpa ada kata "Owner" dan bukan sekadar kata "Kasir".
 * 4. Desain anti-AI slop (bersih, monokrom slate, kontras tinggi).
 */
export function DashboardGreeting() {
  const { activeUser, isOwner } = useAuth();

  // Bersihkan sebutan peran seperti "(Owner)" atau "(Kasir)" dari nama pengguna
  const rawName = activeUser?.name || (isOwner ? 'Ibu Ratna Wati' : 'Ahmad Hidayat');
  const cleanName = rawName
    .replace(/\s*\((Owner|Kasir|Staff|Pegawai|Admin)\)/gi, '')
    .replace(/\bOwner\b/gi, '')
    .trim();

  const greetingHeadline = `Selamat datang, ${cleanName}`;
  const { displayedText, isComplete } = useTypewriter(greetingHeadline, 40);

  const subline = isOwner
    ? 'Panel kendali operasional dan pemantauan performa bisnis Toko Frozen Food Azizah'
    : 'Terminal kasir POS Toko Frozen Food Azizah siap melayani transaksi pelanggan';

  return (
    <div className="w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm mb-6 transition-all duration-200 lg:sticky lg:top-4 lg:z-30">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Sisi Kiri: Ucapan Typewriter & Subteks */}
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-800 dark:text-slate-200 shrink-0 border border-slate-200/80 dark:border-slate-700">
              <Store className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center">
              <span>{displayedText}</span>
              {/* Kursor berkedip lembut saat mengetik */}
              <span
                className={`inline-block w-0.5 h-4 ml-1 bg-slate-900 dark:bg-white transition-opacity ${
                  isComplete ? 'opacity-0' : 'animate-pulse'
                }`}
                aria-hidden="true"
              />
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 pl-9 sm:pl-9 line-clamp-1">
            {subline}
          </p>
        </div>

        {/* Sisi Kanan: Tanggal Hari Ini */}
        <div className="flex items-center gap-2.5 sm:self-center shrink-0 pl-9 sm:pl-0 text-xs">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 px-3 py-1.5 rounded-xl font-medium">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{getFormattedCurrentDate()}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
