import React from 'react';
import { cn } from '@/lib/utils';
import { InfiniteSlider } from './infinite-slider';
import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Star } from 'lucide-react';

/**
 * Data testimoni pelanggan autentik Frozen Food Azizah di Kapuas Kuala.
 */
const TESTIMONIALS = [
  {
    quote:
      'Anak-anak suka sekali nugget Kanzler dan dimsum ayamnya. Praktis banget buat sarapan dan bekal sekolah tiap pagi!',
    image: '',
    name: 'Ibu Siti Rahmah',
    role: 'Ibu Rumah Tangga',
    company: 'Lupak Dalam RT.05',
    rating: 4,
  },
  {
    quote:
      'Pasokan sosis dan bakso untuk usaha katering saya selalu segar. Kualitas rantai beku -18°C benar-benar terjaga terpercaya.',
    image: '',
    name: 'Pak Hendra Wijaya',
    role: 'Pengusaha Katering',
    company: 'Kapuas Kuala',
    rating: 5,
  },
  {
    quote:
      'Pelayanannya ramah sekali, Bu Ratna selalu kasih rekomendasi menu baru. Pesan lewat WhatsApp langsung disiapkan rapi.',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
    name: 'Ibu Nurul Aisyah',
    role: 'Pelanggan Setia',
    company: 'Tamban Catur',
    rating: 5,
  },
  {
    quote:
      'Kualitas kentang dan sosisnya juara, sertifikat halal MUI bikin tenang belanja untuk sajian keluarga besar pas akhir pekan.',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80',
    name: 'Ibu Linda Mariana',
    role: 'Pengelola Kantin',
    company: 'Kec. Kapuas Kuala',
    rating: 5,
  },
  {
    quote:
      'Dimsum ayam udangnya gurih dan saus cocolannya mantap. Gak perlu repot ke kota lagi kalau mau camilan beku berkualitas.',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    name: 'Mas Dimas Pratama',
    role: 'Pelanggan Kuliner',
    company: 'Lupak Luar',
    rating: 5,
  },
  {
    quote:
      'Toko andalan warga sekitar. Harganya jujur, barangnya selalu baru dan bersih, gak pernah kecewa belanja di Toko Azizah.',
    image: '',
    name: 'Hj. Masniah',
    role: 'Tokoh Masyarakat',
    company: 'Jl. Keramat RT.05',
    rating: 4,
  },
];

const firstColumn = TESTIMONIALS.slice(0, 3);
const secondColumn = TESTIMONIALS.slice(3, 6);

const totalRating = TESTIMONIALS.reduce((sum, item) => sum + (item.rating ?? 5), 0);

/**
 * Statistik rating rata-rata dan jumlah ulasan yang dihitung langsung dari data testimoni real.
 */
export const TESTIMONIAL_STATS = {
  averageRating: TESTIMONIALS.length > 0 ? (totalRating / TESTIMONIALS.length).toFixed(1) : '0.0',
  totalReviews: TESTIMONIALS.length,
};

/**
 * Kartu testimoni individual dengan avatar, kutipan, dan identitas pemberi ulasan.
 * Mendukung Mode Gelap (Dark Mode).
 */
export function TestimonialsCard({ testimonial, className, ...props }) {
  const { quote, image, name, role, company, rating = 5 } = testimonial;
  return (
    <figure
      className={cn(
        'w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/95 p-5 shadow-xs transition-all hover:border-blue-300 dark:hover:border-blue-500 hover:shadow-md text-left',
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-1 mb-2 text-amber-500">
        {Array.from({ length: rating }).map((_, i) => (
          <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
        ))}
      </div>
      <blockquote className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed font-normal">
        "{quote}"
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <Avatar className="size-9 rounded-full ring-2 ring-slate-100 dark:ring-slate-800">
          <AvatarImage alt={`${name}'s photo`} src={image} />
          <AvatarFallback className="dark:bg-slate-800 dark:text-slate-200">{name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col">
          <cite className="font-bold not-italic text-xs text-slate-900 dark:text-slate-100">
            {name}
          </cite>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {role} {company && `• ${company}`}
          </span>
        </div>
      </figcaption>
    </figure>
  );
}

/**
 * Komponen Slider Testimoni Vertikal Otomatis (TestimonialsSection).
 * Dirancang untuk muat di kolom samping Tentang Kami atau berdiri sendiri.
 */
export function TestimonialsSection({ className }) {
  // Gandakan item per kolom agar tinggi tiap blok slider selalu melebihi tinggi kolom desktop tanpa celah kosong.
  const firstColumnLoop = [...firstColumn, ...firstColumn];
  const secondColumnLoop = [...secondColumn, ...secondColumn];

  return (
    <div
      className={cn(
        'relative flex h-[480px] sm:h-[540px] lg:h-full gap-3 sm:gap-4 overflow-hidden',
        className
      )}
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent, black 8%, black 92%, transparent)',
      }}
    >
      <div className="flex-1 h-full">
        <InfiniteSlider direction="vertical" speed={52} speedOnHover={26}>
          {firstColumnLoop.map((testimonial, index) => (
            <TestimonialsCard
              key={`${testimonial.name}-${index}`}
              testimonial={testimonial}
            />
          ))}
        </InfiniteSlider>
      </div>

      <div className="flex-1 h-full hidden sm:block">
        <InfiniteSlider direction="vertical" speed={64} speedOnHover={32} reverse>
          {secondColumnLoop.map((testimonial, index) => (
            <TestimonialsCard
              key={`${testimonial.name}-${index}`}
              testimonial={testimonial}
            />
          ))}
        </InfiniteSlider>
      </div>
    </div>
  );
}

export default TestimonialsSection;
