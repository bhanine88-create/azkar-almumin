// المسار المستهدف: src/utils/audioFileExport.ts (ملف جديد بالكامل)
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { canTryBackendProxy, isNonAudioContentType, validateAndNormalizeAudioBlob } from './audioValidation';

function sanitizeMp3Filename(rawFilename: string): string {
  const cleaned = (rawFilename || 'audio')
    .replace(/[\r\n\0]/g, '')
    .replace(/[\\/:*?"<>|]/g, '_')
    .trim();
  const base = cleaned || 'audio';
  return base.toLowerCase().endsWith('.mp3') ? base : `${base}.mp3`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read audio blob'));
    reader.readAsDataURL(blob);
  });
}

/**
 * حفظ Blob كملف MP3 صالح على الويب والمتصفحات المحمولة (مع تأخير إلغاء الرابط 60 ثانية)
 * وعلى أندرويد/iOS عبر Capacitor Filesystem + Share.
 */
export async function saveBlobAsMp3(rawBlob: Blob, rawFilename: string): Promise<void> {
  const validBlob = await validateAndNormalizeAudioBlob(rawBlob);
  if (!validBlob) {
    throw new Error('INVALID_AUDIO_BLOB');
  }

  const mp3Blob = validBlob.type === 'audio/mpeg'
    ? validBlob
    : new Blob([validBlob], { type: 'audio/mpeg' });

  const safeFilename = sanitizeMp3Filename(rawFilename);

  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(mp3Blob);
    const saved = await Filesystem.writeFile({
      path: safeFilename,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({
      title: safeFilename.replace(/\.mp3$/i, ''),
      files: [saved.uri],
      dialogTitle: 'حفظ أو مشاركة ملف MP3',
    });
    return;
  }

  triggerBlobDownload(mp3Blob, safeFilename);
}

/**
 * تشغيل تنزيل أي Blob (MP3 / ZIP / M3U) بدون إلغاء ObjectURL فوراً
 * حتى يتمكن مدير التنزيلات في متصفح الهاتف من قراءة الملف كاملاً.
 */
export function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();

  setTimeout(() => {
    try {
      if (a.parentNode) a.parentNode.removeChild(a);
    } catch {
      // ignore
    }
  }, 1500);

  setTimeout(() => {
    try {
      URL.revokeObjectURL(blobUrl);
    } catch {
      // ignore
    }
  }, 60000);
}

/**
 * جلب الصوت وحفظه كملف MP3 عند توفر الاتصال بالإنترنت،
 * مع منع تنزيل صفحات HTML أو المحاولة بدون إنترنت.
 */
export async function fetchAndSaveAudioAsMp3(url: string, rawFilename: string): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('OFFLINE_NOT_CACHED');
  }

  const safeFilename = sanitizeMp3Filename(rawFilename);
  let blob: Blob | null = null;

  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (res.ok && !isNonAudioContentType(res.headers.get('content-type'))) {
      const candidate = await res.blob();
      blob = await validateAndNormalizeAudioBlob(candidate);
    }
  } catch {
    // المحاولة عبر البروكسي إن وجد
  }

  if (!blob && canTryBackendProxy()) {
    try {
      const proxyUrl = `/api/proxy-download?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(safeFilename)}`;
      const proxyRes = await fetch(proxyUrl);
      if (proxyRes.ok && !isNonAudioContentType(proxyRes.headers.get('content-type'))) {
        const candidate = await proxyRes.blob();
        blob = await validateAndNormalizeAudioBlob(candidate);
      }
    } catch {
      // ignore
    }
  }

  if (blob) {
    await saveBlobAsMp3(blob, safeFilename);
    return;
  }

  throw new Error('FAILED_TO_SAVE_MP3');
}

export async function exportStoredAudio(url: string, filename: string) {
  const { matchAudioInCache } = await import('./audioValidation');
  for (const name of ['quran-offline-audio-v1', 'lectures-offline-audio-v1']) {
    const hit = await matchAudioInCache(await caches.open(name), url);
    if (hit) return saveBlobAsMp3(await hit.blob(), filename);
  }
  if (!navigator.onLine) throw new Error('OFFLINE');
  return fetchAndSaveAudioAsMp3(url, filename);
}
export async function exportBundle(blob: Blob, filename: string) {
  if (!Capacitor.isNativePlatform()) return triggerBlobDownload(blob, filename);
  const saved = await Filesystem.writeFile({path: filename, data: await blobToBase64(blob), directory: Directory.Cache});
  await Share.share({files:[saved.uri], title:filename});
}
