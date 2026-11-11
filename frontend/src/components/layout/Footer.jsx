import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { STORE_PROFILE } from '../../data/mockData';
import { MapPin, Clock, Phone, MessageCircle, ShieldCheck } from 'lucide-react';

/**
 * Komponen Footer resmi Frozen Food Azizah bergaya profesional khas industri F&B modern.
 * Mendukung navigasi interaktif dengan perutean mulus (smooth scroll) ke seluruh section,
 * serta dukungan penuh Mode Gelap (Dark Mode).
 */
export function Footer() {
  const navigate = useNavigate();
  const location = useLocation();
  const isPublicPage = location.pathname === '/' || location.pathname === '/katalog';

  // Handler navigasi footer: smooth-scroll jika di halaman utama, redirect jika di rute lain
  const handleFooterNav = (e, targetId) => {
    e.preventDefault();
    if (isPublicPage) {
      if (targetId === 'beranda') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.history.pushState(null, '', '/');
      } else {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          window.history.pushState(null, '', `#${targetId}`);
        }
      }
    } else {
      navigate(targetId === 'beranda' ? '/' : `/#${targetId}`);
    }
  };

  return (
    <footer className="bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 mt-16 text-slate-600 dark:text-slate-400 text-xs transition-colors">
      <div className="max-w-[1536px] 2xl:max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200 dark:border-slate-800">
          {/* Kolom 1: Profil Brand */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="bg-white dark:bg-slate-800 rounded-2xl p-2 border border-slate-200/90 dark:border-slate-700 shadow-2xs">
                <img
                  src="/logo-azizah.png"
                  alt="Toko Azizah Frozen Food"
                  className="h-9 w-auto object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <span className="font-extrabold text-slate-900 dark:text-white text-lg tracking-tight">
                {STORE_PROFILE.name}
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm">
              Menyediakan aneka frozen food lezat, praktis, dan 100% halal pilihan keluarga di Kapuas Kuala, Kalimantan Tengah. Kualitas terjamin dengan standar rantai pendingin optimal.
            </p>
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 w-fit">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="font-semibold text-[11px]">100% Halal & Kualitas Beku Terjaga</span>
            </div>
          </div>

          {/* Kolom 2: Tautan Menu Cepat */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Navigasi Halaman</h4>
            <ul className="space-y-2">
              <li>
                <a
                  href="#beranda"
                  onClick={(e) => handleFooterNav(e, 'beranda')}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Beranda Utama
                </a>
              </li>
              <li>
                <a
                  href="#katalog"
                  onClick={(e) => handleFooterNav(e, 'katalog')}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Katalog Frozen Food
                </a>
              </li>
              <li>
                <a
                  href="#keunggulan"
                  onClick={(e) => handleFooterNav(e, 'keunggulan')}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Keunggulan Belanja
                </a>
              </li>
              <li>
                <a
                  href="#tentang"
                  onClick={(e) => handleFooterNav(e, 'tentang')}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Tentang Toko Azizah
                </a>
              </li>
              <li>
                <a
                  href="#kontak"
                  onClick={(e) => handleFooterNav(e, 'kontak')}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                >
                  Kontak & Lokasi Toko
                </a>
              </li>
              <li>
                <Link to="/masuk" className="text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Masuk Kasir / Staf
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Kontak & Operasional Toko */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-bold text-slate-900 dark:text-white text-sm">Hubungi Toko Kami</h4>
            <div className="space-y-2.5 text-slate-500 dark:text-slate-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
                <span>{STORE_PROFILE.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                <span>{STORE_PROFILE.operatingHours}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                <span>{STORE_PROFILE.phone}</span>
              </div>
            </div>

            <div className="pt-2">
              <a
                href={STORE_PROFILE.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-2xs"
              >
                <MessageCircle className="w-4 h-4" />
                Order via WhatsApp Sekarang
              </a>
            </div>
          </div>
        </div>

        {/* Baris Bawah Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-400 dark:text-slate-500 text-[11px]">
          <div>
            © 2026 {STORE_PROFILE.name}. Hak Cipta Dilindungi Undang-Undang.
          </div>
          <div className="flex items-center gap-1">
            <span>Dibuat untuk UMKM Frozen Food Azizah, Kapuas Kuala, Kalteng</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
