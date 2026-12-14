import { apiClient } from './api';

/**
 * 1. Mengirim pesan percakapan ke endpoint AI Business Assistant.
 * @param {object} payload - Objek parameter chat.
 * @param {string} payload.message - Pesan pertanyaan dari Owner.
 * @param {Array<{role: string, content: string}>} [payload.history=[]] - Riwayat pesan sebelumnya.
 * @param {string} [payload.model_key='gemini-main'] - Identitas model AI.
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function sendAiChatApi({ message, history = [], model_key = 'gemini-main' }) {
  try {
    // Beri timeout 45 detik agar multi-step SQL tool calling pada service AE tidak terputus timeout default 10 detik
    const response = await apiClient.post(
      '/ai/chat',
      {
        message,
        history,
        model_key,
      },
      { timeout: 45000 }
    );

    if (response.data && response.data.success) {
      return {
        success: true,
        data: response.data.data,
      };
    }

    return {
      success: false,
      error: response.data?.message || 'Gagal memproses pesan AI',
    };
  } catch (error) {
    const errorMsg =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Koneksi ke asisten AI terganggu';

    return {
      success: false,
      error: errorMsg,
    };
  }
}

/**
 * 2. Menghasilkan caption promosi media sosial untuk produk tertentu.
 * @param {object} payload - Objek parameter materi promosi.
 * @param {string} payload.productId - ID produk (UUID).
 * @param {'santai'|'profesional'|'antusias'} [payload.tone='antusias'] - Gaya bahasa promosi.
 * @param {string} [payload.promoDetail] - Keterangan promo opsional.
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function generateAiCaptionApi({ productId, tone = 'antusias', promoDetail = '' }) {
  try {
    const response = await apiClient.post('/ai/generate-caption', {
      productId,
      tone,
      promoDetail,
    });

    if (response.data && response.data.success) {
      return {
        success: true,
        data: response.data.data,
      };
    }

    return {
      success: false,
      error: response.data?.message || 'Gagal membuat caption promosi',
    };
  } catch (error) {
    const errorMsg =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Gagal menghasilkan materi promosi produk';

    return {
      success: false,
      error: errorMsg,
    };
  }
}


/**
 * 3. Menghasilkan ringkasan eksekutif laporan penjualan toko.
 * @param {object} payload - Rentang tanggal periode.
 * @param {string} payload.startDate - Tanggal mulai (YYYY-MM-DD).
 * @param {string} payload.endDate - Tanggal akhir (YYYY-MM-DD).
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function summarizeAiReportApi({ startDate, endDate }) {
  try {
    const response = await apiClient.post('/ai/summarize-report', {
      startDate,
      endDate,
    });

    if (response.data && response.data.success) {
      return {
        success: true,
        data: response.data.data,
      };
    }

    return {
      success: false,
      error: response.data?.message || 'Gagal menyusun ringkasan laporan',
    };
  } catch (error) {
    const errorMsg =
      error.response?.data?.error?.message ||
      error.response?.data?.message ||
      error.message ||
      'Gagal menganalisis ringkasan laporan penjualan';

    return {
      success: false,
      error: errorMsg,
    };
  }
}

// Alias fungsi untuk kompatibilitas lintas komponen
export const generateCaptionApi = generateAiCaptionApi;
export const summarizeReportApi = summarizeAiReportApi;
export const chatAiApi = sendAiChatApi;

