import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, generateSafeId, handleFirestoreError, OperationType } from './firebase';
import { FIELD_LIMITS } from '../types/gbkp';

interface CompressedImage {
  dataUrl: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
}

const mediaMemoryCache = new Map<string, string>();

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Berkas gambar tidak valid atau rusak.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDimension: number,
  maxChars: number,
  initialQuality = 0.78
): Promise<CompressedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih berkas gambar (JPG, PNG, atau WebP).');
  }
  const img = await loadImageFromFile(file);
  let targetW = img.naturalWidth || img.width;
  let targetH = img.naturalHeight || img.height;

  if (targetW > maxDimension || targetH > maxDimension) {
    const ratio = Math.min(maxDimension / targetW, maxDimension / targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Perangkat tidak mendukung pemrosesan gambar.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let attempts = 0;

  while (dataUrl.length > maxChars && attempts < 6) {
    attempts += 1;
    quality = Math.max(0.32, quality - 0.1);
    if (attempts >= 3) {
      targetW = Math.max(160, Math.round(targetW * 0.8));
      targetH = Math.max(160, Math.round(targetH * 0.8));
      canvas.width = targetW;
      canvas.height = targetH;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
    }
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (dataUrl.length > maxChars) {
    throw new Error('Ukuran gambar terlalu besar setelah kompresi. Coba foto lain.');
  }

  return {
    dataUrl,
    mimeType: 'image/jpeg',
    width: targetW,
    height: targetH,
  };
}

export async function compressAvatarFile(file: File): Promise<string> {
  const result = await compressImageFile(file, 220, FIELD_LIMITS.avatarMaxChars, 0.78);
  return result.dataUrl;
}

export async function uploadPostMedia(file: File, ownerId: string): Promise<string> {
  const compressed = await compressImageFile(file, 960, FIELD_LIMITS.mediaMaxChars, 0.76);
  const mediaId = generateSafeId('med');
  const path = `media/${mediaId}`;
  try {
    await setDoc(doc(db, 'media', mediaId), {
      ownerId,
      mimeType: compressed.mimeType,
      dataUrl: compressed.dataUrl,
      width: compressed.width,
      height: compressed.height,
      createdAt: serverTimestamp(),
    });
    mediaMemoryCache.set(mediaId, compressed.dataUrl);
    return mediaId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchMediaUrl(mediaId: string): Promise<string | null> {
  if (!mediaId) return null;
  if (mediaMemoryCache.has(mediaId)) {
    return mediaMemoryCache.get(mediaId) || null;
  }
  const path = `media/${mediaId}`;
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (!snap.exists()) return null;
    const dataUrl = String(snap.data().dataUrl || '');
    if (dataUrl) {
      mediaMemoryCache.set(mediaId, dataUrl);
      return dataUrl;
    }
    return null;
  } catch (error) {
    console.warn('Gagal memuat gambar:', path, error);
    return null;
  }
}
