import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utilitas untuk menggabungkan class Tailwind secara kondisional dan aman dari konflik.
 * Mengikuti konvensi shadcn/ui.
 * @param {...any} inputs - Daftar nama class atau ekspresi kondisional.
 * @returns {string} String class Tailwind yang telah digabung.
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

