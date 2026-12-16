/**
 * Layanan Integrasi Profil Usaha / Toko (storeProfileService).
 * Bertanggung jawab menghubungkan informasi profil gerai Frozen Food Azizah
 * dengan REST API backend Express (/api/v1/profile).
 */

import { apiClient } from './api';
import { STORE_PROFILE } from '../data/mockData';

const STORE_PROFILE_STORAGE_KEY = 'frozen_food_azizah_store_profile';

/**
 * Menormalisasi profil gerai dari Prisma backend ke format frontend UI.
 * @param {object} item - Data profil gerai dari backend.
 * @returns {object}
 */
export function normalizeStoreProfile(item) {
  if (!item) return STORE_PROFILE;
  return {
    ...STORE_PROFILE,
    name: item.name || STORE_PROFILE.name,
    tagline: item.description || STORE_PROFILE.tagline,
    description: item.description || STORE_PROFILE.description,
    address: item.address || STORE_PROFILE.address,
    phone: item.whatsapp || STORE_PROFILE.phone,
    whatsappUrl: item.whatsapp
      ? `https://wa.me/${item.whatsapp.replace(/\D/g, '')}?text=Halo%20Frozen%20Food%20Azizah`
      : STORE_PROFILE.whatsappUrl,
    operatingHours: item.openingHours || STORE_PROFILE.operatingHours,
    instagramUrl: item.instagramUrl || STORE_PROFILE.instagramUrl,
    logoUrl: item.logoUrl || STORE_PROFILE.logoUrl,
  };
}

/**
 * Mengambil profil toko dari backend atau penyimpanan lokal.
 * Mendukung endpoint publik /public/store (tanpa login) dan alias /profile.
 * @returns {Promise<object>}
 */
export async function getStoreProfileApi() {
  try {
    let response;
    try {
      response = await apiClient.get('/public/store');
    } catch {
      response = await apiClient.get('/profile');
    }

    if (response?.data && response.data.success && response.data.data) {
      const normalized = normalizeStoreProfile(response.data.data);
      try {
        localStorage.setItem(STORE_PROFILE_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Abaikan
      }
      return normalized;
    }
  } catch (err) {
    console.info('Profil backend belum aktif, menggunakan profil lokal:', err.message);
  }

  try {
    const saved = localStorage.getItem(STORE_PROFILE_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.name) {
        const hasValidUrl =
          typeof parsed.googleMapsUrl === 'string' &&
          parsed.googleMapsUrl.includes('www.google.com/maps');
        const hasValidEmbed =
          typeof parsed.googleMapsEmbedUrl === 'string' &&
          parsed.googleMapsEmbedUrl.includes('www.google.com/maps') &&
          (parsed.googleMapsEmbedUrl.includes('output=embed') ||
            parsed.googleMapsEmbedUrl.includes('/maps/embed'));
        return {
          ...parsed,
          googleMapsUrl: hasValidUrl ? parsed.googleMapsUrl : STORE_PROFILE.googleMapsUrl,
          googleMapsEmbedUrl: hasValidEmbed
            ? parsed.googleMapsEmbedUrl
            : STORE_PROFILE.googleMapsEmbedUrl,
        };
      }
    }
  } catch {
    // Abaikan
  }

  return STORE_PROFILE;
}

/**
 * Memperbarui profil toko ke backend dan storage lokal.
 * @param {object} updates - Kolom pembaruan profil toko.
 * @returns {Promise<object>}
 */
export async function updateStoreProfileApi(updates) {
  const payload = {
    name: updates.name,
    description: updates.tagline || updates.description,
    address: updates.address,
    whatsapp: updates.phone || updates.whatsapp,
    openingHours: updates.operatingHours,
    instagramUrl: updates.instagramUrl,
    logoUrl: updates.logoUrl,
  };

  let updatedProfile = null;

  try {
    let response;
    try {
      response = await apiClient.put('/public/store', payload);
    } catch {
      response = await apiClient.put('/profile', payload);
    }

    if (response?.data && response.data.success) {
      updatedProfile = normalizeStoreProfile(response.data.data);
    }
  } catch (err) {
    console.info('Update profil backend belum aktif, diperbarui lokal:', err.message);
  }

  const finalProfile = updatedProfile || { ...STORE_PROFILE, ...updates };

  try {
    localStorage.setItem(STORE_PROFILE_STORAGE_KEY, JSON.stringify(finalProfile));
    window.dispatchEvent(new Event('store_profile_updated'));
  } catch {
    // Abaikan
  }

  return finalProfile;
}
