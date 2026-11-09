/**
 * Utilitas Pengoptimalan dan Kompresi Gambar ke Format WebP.
 * Berfungsi mengonversi format file input (PNG, JPG, JPEG, dll) menjadi
 * format WebP terkompresi dengan resolusi ideal untuk katalog makanan beku,
 * sehingga beban penyimpanan database dan transfer jaringan menjadi sangat ringan.
 */

/**
 * Mengonversi data URL atau File gambar menjadi WebP dengan resolusi dan kualitas terkompresi.
 * @param {string | File} imageSource - Data URL (base64) atau objek File gambar input.
 * @param {number} [maxWidth=600] - Lebar maksimal gambar hasil kompresi (dalam piksel).
 * @param {number} [quality=0.82] - Kualitas kompresi WebP (0.1 - 1.0).
 * @returns {Promise<string>} Data URL gambar berformat image/webp.
 */
export function compressImageToWebP(imageSource, maxWidth = 600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    // 1. Dapatkan string URL sumber gambar
    let srcUrl = '';
    let shouldRevoke = false;

    if (typeof imageSource === 'string') {
      srcUrl = imageSource;
    } else if (imageSource instanceof Blob || imageSource instanceof File) {
      srcUrl = URL.createObjectURL(imageSource);
      shouldRevoke = true;
    } else {
      return reject(new Error('Format sumber gambar tidak valid untuk kompresi WebP'));
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        // 2. Hitung dimensi target proporsional
        let targetWidth = img.width;
        let targetHeight = img.height;

        if (targetWidth > maxWidth) {
          targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
          targetWidth = maxWidth;
        }

        // 3. Gambar ulang pada offscreen HTML5 canvas
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Gagal menginisialisasi 2D Canvas context');
        }

        // Gunakan imageSmoothing kualitas tinggi
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // 4. Ekspor ke format image/webp
        let webpDataUrl = canvas.toDataURL('image/webp', quality);

        // Fallback jika browser lawas tidak mendukung image/webp
        if (!webpDataUrl.startsWith('data:image/webp')) {
          webpDataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (shouldRevoke) {
          URL.revokeObjectURL(srcUrl);
        }

        resolve(webpDataUrl);
      } catch (err) {
        if (shouldRevoke) {
          URL.revokeObjectURL(srcUrl);
        }
        reject(err);
      }
    };

    img.onerror = (err) => {
      if (shouldRevoke) {
        URL.revokeObjectURL(srcUrl);
      }
      reject(new Error('Gagal memuat elemen gambar untuk kompresi: ' + err));
    };

    img.src = srcUrl;
  });
}

