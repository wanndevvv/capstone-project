import React, { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Komponen Infinite Slider vertikal atau horizontal untuk marquee dan testimoni.
 * Menggunakan animasi CSS murni untuk performa 60fps tanpa lagging.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Elemen anak yang akan di-looping
 * @param {'vertical' | 'horizontal'} [props.direction='vertical'] - Arah geser
 * @param {number} [props.speed=30] - Durasi animasi dalam detik
 * @param {number} [props.speedOnHover=15] - Kecepatan saat hover (atau melambat)
 * @param {boolean} [props.reverse=false] - Arah balik animasi
 * @param {string} [props.className] - Kelas CSS tambahan
 */
export function InfiniteSlider({
  children,
  direction = 'vertical',
  speed = 30,
  speedOnHover,
  reverse = false,
  className,
}) {
  const [isHovered, setIsHovered] = useState(false);

  const isVertical = direction === 'vertical';

  // Durasi efektif: melambat saat di-hover
  const duration = isHovered && speedOnHover ? speedOnHover * 2 : speed;

  return (
    <div
      className={cn(
        'relative overflow-hidden',
        isVertical ? 'flex-col h-full' : 'flex-row w-full',
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={cn(
          'flex shrink-0 gap-4',
          isVertical ? 'flex-col' : 'flex-row items-center'
        )}
        style={{
          animation: `${isVertical ? 'infiniteSliderVertical' : 'infiniteSliderHorizontal'} ${duration}s linear infinite ${reverse ? 'reverse' : 'normal'}`,
        }}
      >
        {children}
        {children}
      </div>

      <style>{`
        @keyframes infiniteSliderVertical {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(-50%);
          }
        }
        @keyframes infiniteSliderHorizontal {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}

export default InfiniteSlider;

