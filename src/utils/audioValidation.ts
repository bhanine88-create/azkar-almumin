// المسار المستهدف: src/utils/audioValidation.ts (ملف جديد بالكامل)
import { Capacitor } from '@capacitor/core';

/**
 * التحقق مما إذا كان نوع المحتوى القادم من الخادم صفحة HTML أو JSON أو XML
 * بدلاً من أن يكون ملف صوتي حقيقي.
 */
export function isNonAudioContentType(contentType: string | null | undefined): boolean {
  if (!contentType) return false;
  const ct = contentType.toLowerCase();
  return (
    ct.includes('text/html') ||
    ct.includes('application/xhtml') ||
    ct.includes('application/json') ||
    ct.includes('text/xml') ||
    ct.includes('application/xml')
  );
}

/**
 * التحقق من أن الـ Blob المحمّل أو المخزّن يحتوي فعلاً على بيانات صوتية سليمة
 * (وليس صفحة خطأ HTML أو index.html الخاص بالـ SPA أو ملفاً فارغاً)
 * مع توحيد صيغة MIME إلى audio/mpeg عند الحاجة.
 */
export async function validateAndNormalizeAudioBlob(blob: Blob | null | undefined): Promise<Blob | null> {
  if (!blob || blob.size < 1024) {
    return null;
  }

  if (isNonAudioContentType(blob.type)) {
    return null;
  }

  try {
    const headerSlice = blob.slice(0, 512);
    const headerText = (await headerSlice.text()).trimStart().toLowerCase();
    if (
      headerText.startsWith('<!doctype') ||
      headerText.startsWith('<html') ||
      headerText.startsWith('<head') ||
      headerText.startsWith('<body') ||
      headerText.startsWith('<?xml') ||
      headerText.startsWith('{"error"') ||
      headerText.startsWith('{"status":"error"')
    ) {
      return null;
    }
  } catch {
    // إذا تعذر فحص البايتات الأولى نعتمد على فحص الحجم والنوع
  }

  if (blob.type && blob.type.startsWith('audio/')) {
    return blob;
  }

  return new Blob([blob], { type: 'audio/mpeg' });
}

/**
 * يرجع true فقط عند إمكانية استخدام بروكسي الخادم (الويب مع وجود اتصال بالإنترنت)،
 * ويتجاهله تلقائياً في تطبيق أندرويد Capacitor أو عند انقطاع الإنترنت.
 */
export function canTryBackendProxy(): boolean {
  if (typeof window === 'undefined') return false;
  if (Capacitor.isNativePlatform()) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

/**
 * إنشاء كافة مفاتيح البحث المحتملة للرابط (الأصلي، المفكوك الترميز، الترميز الصغير، ومفتاح البروكسي)
 * لضمان العثور على الملف في CacheStorage بدون إنترنت مهما اختلف ترميز الأحرف العربية.
 */
export function buildAudioCacheKeyCandidates(url: string): string[] {
  if (!url) return [];
  const candidates = new Set<string>();
  candidates.add(url);

  try {
    const decoded = decodeURI(url);
    candidates.add(decoded);
    candidates.add(encodeURI(decoded));
  } catch {
    // ignore malformed URI sequences
  }

  try {
    const lowercaseHex = url.replace(/%[0-9A-F]{2}/g, (m) => m.toLowerCase());
    candidates.add(lowercaseHex);
  } catch {
    // ignore
  }

  if (!url.includes('/api/proxy-download')) {
    candidates.add(`/api/proxy-download?url=${encodeURIComponent(url)}`);
  }

  return Array.from(candidates);
}

/**
 * البحث المرن داخل CacheStorage عبر كل المفاتيح المرشحة ومعامل ?url= داخل روابط البروكسي.
 */
export async function matchAudioInCache(cache: Cache, url: string): Promise<Response | undefined> {
  if (!url) return undefined;

  const candidates = buildAudioCacheKeyCandidates(url);
  for (const key of candidates) {
    const exact = await cache.match(key, { ignoreVary: true });
    if (exact) return exact;
  }

  try {
    const keys = await cache.keys();
    const targetEncoded = encodeURIComponent(url);
    let targetDecoded = url;
    try {
      targetDecoded = decodeURIComponent(url);
    } catch {
      // ignore
    }

    for (const req of keys) {
      const reqUrl = req.url;
      if (
        reqUrl === url ||
        reqUrl.includes(`url=${targetEncoded}`) ||
        reqUrl.endsWith(url)
      ) {
        const res = await cache.match(req, { ignoreVary: true });
        if (res) return res;
      }

      if (reqUrl.includes('/api/proxy-download')) {
        try {
          const parsed = new URL(reqUrl);
          const embeddedUrl = parsed.searchParams.get('url');
          if (embeddedUrl) {
            let embeddedDecoded = embeddedUrl;
            try {
              embeddedDecoded = decodeURIComponent(embeddedUrl);
            } catch {
              // ignore
            }
            if (embeddedUrl === url || embeddedDecoded === targetDecoded) {
              const res = await cache.match(req, { ignoreVary: true });
              if (res) return res;
            }
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore
  }

  return undefined;
}
