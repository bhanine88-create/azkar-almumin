import { toPng } from 'html-to-image';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Inspiration } from '../data/inspirations';
import { GOOGLE_PLAY_URL as PLAY_STORE_URL } from '../lib/appLinks';
import { shareContent, copyTextToClipboard } from '../lib/utils';

export type IslamicCardThemeId =
  | 'emerald'
  | 'amber'
  | 'midnight'
  | 'ivory'
  | 'burgundy'
  | 'sapphire'
  | 'obsidian';
export type IslamicCardAspect = 'square' | 'story';
export type IslamicCardFont = 'Amiri, serif' | 'Scheherazade New, serif' | 'Cairo, sans-serif' | 'Tajawal, sans-serif';

export interface CardRenderOptions {
  item: Inspiration;
  theme: IslamicCardThemeId;
  aspect: IslamicCardAspect;
  fontFamily?: IslamicCardFont;
  includeTafsir?: boolean;
}

export const CARD_THEMES: Record<
  IslamicCardThemeId,
  {
    id: IslamicCardThemeId;
    name: string;
    bgFrom: string;
    bgVia: string;
    bgTo: string;
    textPrimary: string;
    textSecondary: string;
    accentColor: string;
    borderColor: string;
    swatchClass: string;
    previewBgClass: string;
    isLight?: boolean;
  }
> = {
  emerald: {
    id: 'emerald',
    name: 'الزمردي الملكي',
    bgFrom: '#042f2e',
    bgVia: '#065f46',
    bgTo: '#022c22',
    textPrimary: '#ffffff',
    textSecondary: '#a7f3d0',
    accentColor: '#34d399',
    borderColor: 'rgba(110, 231, 183, 0.35)',
    swatchClass: 'bg-emerald-600 border-emerald-300',
    previewBgClass: 'from-teal-950 via-emerald-900 to-emerald-950 text-white border-emerald-400/35',
  },
  amber: {
    id: 'amber',
    name: 'الذهبي الأندلسي',
    bgFrom: '#451a03',
    bgVia: '#92400e',
    bgTo: '#291509',
    textPrimary: '#fffbeb',
    textSecondary: '#fde68a',
    accentColor: '#fbbf24',
    borderColor: 'rgba(252, 211, 77, 0.38)',
    swatchClass: 'bg-amber-600 border-amber-300',
    previewBgClass: 'from-amber-950 via-amber-900 to-stone-950 text-amber-50 border-amber-400/35',
  },
  midnight: {
    id: 'midnight',
    name: 'الكحلي الليلي',
    bgFrom: '#090d1e',
    bgVia: '#1e1b4b',
    bgTo: '#0f172a',
    textPrimary: '#f8fafc',
    textSecondary: '#c7d2fe',
    accentColor: '#818cf8',
    borderColor: 'rgba(165, 180, 252, 0.32)',
    swatchClass: 'bg-indigo-800 border-indigo-400',
    previewBgClass: 'from-slate-950 via-indigo-950 to-slate-900 text-slate-50 border-indigo-400/30',
  },
  ivory: {
    id: 'ivory',
    name: 'الرقّ التراثي',
    bgFrom: '#fbf8f1',
    bgVia: '#f3ede0',
    bgTo: '#ebe2cf',
    textPrimary: '#064e3b',
    textSecondary: '#92400e',
    accentColor: '#b45309',
    borderColor: 'rgba(180, 83, 9, 0.28)',
    swatchClass: 'bg-stone-200 border-amber-700',
    previewBgClass: 'from-[#fbf8f1] via-[#f3ede0] to-[#ebe2cf] text-emerald-950 border-amber-700/30',
    isLight: true,
  },
  burgundy: {
    id: 'burgundy',
    name: 'العنابي الدمشقي',
    bgFrom: '#3b071e',
    bgVia: '#701a3c',
    bgTo: '#270515',
    textPrimary: '#fff1f2',
    textSecondary: '#fecdd3',
    accentColor: '#fda4af',
    borderColor: 'rgba(253, 164, 175, 0.35)',
    swatchClass: 'bg-rose-900 border-rose-300',
    previewBgClass: 'from-[#3b071e] via-[#701a3c] to-[#270515] text-rose-50 border-rose-300/35',
  },
  sapphire: {
    id: 'sapphire',
    name: 'السماوي المكي',
    bgFrom: '#062c43',
    bgVia: '#0c4a6e',
    bgTo: '#082f49',
    textPrimary: '#f0f9ff',
    textSecondary: '#bae6fd',
    accentColor: '#38bdf8',
    borderColor: 'rgba(56, 189, 248, 0.35)',
    swatchClass: 'bg-sky-700 border-sky-300',
    previewBgClass: 'from-[#062c43] via-[#0c4a6e] to-[#082f49] text-sky-50 border-sky-300/35',
  },
  obsidian: {
    id: 'obsidian',
    name: 'الأسود المذهب',
    bgFrom: '#09090b',
    bgVia: '#18181b',
    bgTo: '#020617',
    textPrimary: '#fafaf9',
    textSecondary: '#fcd34d',
    accentColor: '#eab308',
    borderColor: 'rgba(234, 179, 8, 0.38)',
    swatchClass: 'bg-zinc-900 border-amber-400',
    previewBgClass: 'from-zinc-950 via-zinc-900 to-slate-950 text-stone-50 border-amber-400/40',
  },
};

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const width = ctx.measureText(testLine).width;
    if (width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function loadAppLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = '/logo-official-512.png';
    } catch {
      resolve(null);
    }
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function renderCardViaCanvas({
  item,
  theme: themeId,
  aspect,
  fontFamily = 'Amiri, serif',
  includeTafsir = true,
}: CardRenderOptions): Promise<Blob> {
  const theme = CARD_THEMES[themeId];
  const width = 1080;
  const height = aspect === 'story' ? 1440 : 1080;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue cleanly
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  // 1. Rich Multi-Stop Background Gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, theme.bgFrom);
  grad.addColorStop(0.5, theme.bgVia);
  grad.addColorStop(1, theme.bgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle Radial Illumination Halo
  const halo = ctx.createRadialGradient(width / 2, height * 0.42, 40, width / 2, height * 0.42, width * 0.65);
  halo.addColorStop(0, theme.isLight ? 'rgba(180, 83, 9, 0.08)' : 'rgba(255, 255, 255, 0.12)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // 3. Geometric Lattice Watermark Motif
  ctx.save();
  ctx.strokeStyle = theme.isLight ? 'rgba(6, 78, 59, 0.045)' : 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1.5;
  const step = 120;
  for (let gx = 0; gx <= width; gx += step) {
    for (let gy = 0; gy <= height; gy += step) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 32);
      ctx.lineTo(gx + 32, gy);
      ctx.lineTo(gx, gy + 32);
      ctx.lineTo(gx - 32, gy);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Crisp Outer Frame
  ctx.save();
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 3;
  drawRoundedRectPath(ctx, 42, 42, width - 84, height - 84, 42);
  ctx.stroke();

  ctx.strokeStyle = theme.isLight ? 'rgba(6, 78, 59, 0.12)' : 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, 56, 56, width - 112, height - 112, 34);
  ctx.stroke();
  ctx.restore();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  // 5. Top Kicker Heading
  const categoryLabel = item.type === 'verse' ? 'آية قرآنية كريمة' : 'حديث نبوي شريف';
  ctx.fillStyle = theme.textSecondary;
  ctx.font = `700 30px "Tajawal", sans-serif`;
  ctx.fillText(categoryLabel, width / 2, 132);

  // Ornamental divider under top kicker
  ctx.strokeStyle = theme.accentColor;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 158);
  ctx.lineTo(width / 2 + 120, 158);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // 6. Primary Quote Text (Auto-sized so long Hadiths never overflow)
  const cleanFamily = fontFamily.split(',')[0].replace(/['"]/g, '').trim() || 'Amiri';
  const quoteText = item.type === 'verse' ? `«${item.text}»` : `«${item.text}»`;
  let quoteFontSize = item.text.length > 90 ? 48 : item.text.length > 50 ? 58 : 68;
  const maxTextWidth = width - 190;

  ctx.font = `700 ${quoteFontSize}px "${cleanFamily}", "Amiri", serif`;
  let quoteLines = wrapRtlLines(ctx, quoteText, maxTextWidth);
  while (quoteLines.length > (aspect === 'story' ? 7 : 5) && quoteFontSize > 38) {
    quoteFontSize -= 4;
    ctx.font = `700 ${quoteFontSize}px "${cleanFamily}", "Amiri", serif`;
    quoteLines = wrapRtlLines(ctx, quoteText, maxTextWidth);
  }

  const lineHeight = quoteFontSize * 1.62;
  const tafsirText = includeTafsir && item.tafsir ? item.tafsir : '';
  ctx.font = `500 29px "Tajawal", sans-serif`;
  const tafsirLines = tafsirText ? wrapRtlLines(ctx, tafsirText, width - 220).slice(0, 3) : [];

  const totalTextHeight =
    quoteLines.length * lineHeight +
    56 + // source gap
    (tafsirLines.length > 0 ? tafsirLines.length * 44 + 34 : 0);

  const stageTop = 190;
  const stageBottom = height - 195;
  let cursorY = Math.max(stageTop + 56, stageTop + (stageBottom - stageTop - totalTextHeight) / 2 + quoteFontSize * 0.8);

  ctx.fillStyle = theme.textPrimary;
  ctx.font = `700 ${quoteFontSize}px "${cleanFamily}", "Amiri", serif`;
  for (const line of quoteLines) {
    ctx.fillText(line, width / 2, cursorY);
    cursorY += lineHeight;
  }

  // 7. Clean Unboxed Attribution Line
  cursorY += 16;
  const metaParts = [item.source];
  if (item.narrator) metaParts.push(`رواية ${item.narrator}`);
  ctx.fillStyle = theme.textSecondary;
  ctx.font = `700 31px "Tajawal", sans-serif`;
  ctx.fillText(metaParts.join('  ·  '), width / 2, cursorY);

  // 8. Optional Tafsir/Sharh Reflection
  if (tafsirLines.length > 0) {
    cursorY += 56;
    ctx.fillStyle = theme.isLight ? 'rgba(6, 78, 59, 0.85)' : 'rgba(255, 255, 255, 0.84)';
    ctx.font = `500 29px "Tajawal", sans-serif`;
    for (const tLine of tafsirLines) {
      ctx.fillText(tLine, width / 2, cursorY);
      cursorY += 44;
    }
  }

  // 9. Bottom App Promotion Bar (App Logo + Name + Play Store Invitation)
  const footerY = height - 118;
  ctx.strokeStyle = theme.borderColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(110, footerY - 38);
  ctx.lineTo(width - 110, footerY - 38);
  ctx.stroke();

  const logo = await loadAppLogo();
  if (logo) {
    ctx.save();
    drawRoundedRectPath(ctx, width - 178, footerY - 14, 68, 68, 16);
    ctx.clip();
    ctx.drawImage(logo, width - 178, footerY - 14, 68, 68);
    ctx.restore();
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.textPrimary;
  ctx.font = `800 30px "Tajawal", sans-serif`;
  ctx.fillText('تطبيق أذكار المؤمن', logo ? width - 196 : width - 110, footerY + 14);

  ctx.fillStyle = theme.textSecondary;
  ctx.font = `600 22px "Tajawal", sans-serif`;
  ctx.fillText('آيات · أحاديث · أذكار يومية — حمّله من Google Play', logo ? width - 196 : width - 110, footerY + 46);

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.accentColor;
  ctx.font = `700 22px "Tajawal", sans-serif`;
  ctx.fillText('شاركها تؤجر', 110, footerY + 30);

  // toDataURL, not toBlob: in the Android WebView toBlob waits for idle time,
  // which never comes while the app animates; on a Moto G Pure it took 13 s
  // against 0.2 s for toDataURL.
  return dataUrlToBlob(canvas.toDataURL('image/png'));
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] || 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function generateIslamicCardPngBlob(
  element: HTMLElement | null,
  options: CardRenderOptions
): Promise<Blob> {
  // In the Android app the DOM snapshot embeds every web font the app ships,
  // which took 30 s or more (or never finished) on a Moto G Pure; the canvas
  // renderer draws the same card at 1080 px in well under a second. In the
  // browser the snapshot is kept, with a time limit before the canvas fallback.
  if (element && !Capacitor.isNativePlatform()) {
    try {
      await new Promise((r) => setTimeout(r, 90));
      const dataUrl = await Promise.race([
        toPng(element, {
          quality: 1,
          pixelRatio: 3,
          cacheBust: true,
          skipAutoScale: true,
        }),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DOM snapshot timed out')), 8000)),
      ]);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      if (blob && blob.size > 2000) {
        return blob;
      }
    } catch (err) {
      console.warn('DOM toPng failed, falling back to high-res Canvas renderer:', err);
    }
  }

  return renderCardViaCanvas(options);
}

/** Folder (inside the device's shared Documents) where native saves land. */
const NATIVE_SAVE_FOLDER = 'AzkarAlmumin';

/**
 * "Download" that works inside the Android app too: a blob link with a
 * download attribute does nothing in Capacitor's WebView, so on native the PNG
 * is written to Documents/AzkarAlmumin (Android 11+ allows this without a
 * storage permission). Where that is refused (Android 10 and older), the
 * system share sheet opens with the image so the user can save it from there.
 */
export async function saveIslamicCardPng(
  blob: Blob,
  filename: string,
  shareDialogTitle = 'Adhkar Almumin'
): Promise<'saved_device' | 'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const base64Data = await blobToBase64(blob);
    try {
      await Filesystem.writeFile({
        path: `${NATIVE_SAVE_FOLDER}/${filename}`,
        data: base64Data,
        directory: Directory.Documents,
        recursive: true,
      });
      return 'saved_device';
    } catch (err) {
      console.warn('Saving card to Documents failed, opening share sheet:', err);
    }
    const saved = await Filesystem.writeFile({ path: filename, data: base64Data, directory: Directory.Cache });
    await Share.share({ title: filename, files: [saved.uri], dialogTitle: shareDialogTitle });
    return 'shared';
  }
  triggerBlobPngDownload(blob, filename);
  return 'downloaded';
}

export function triggerBlobPngDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function buildCardShareCaption(item: Inspiration): string {
  const header = item.type === 'verse' ? 'آية قرآنية كريمة' : 'حديث نبوي شريف';
  const details = item.tafsir ? `\n\n${item.type === 'verse' ? 'التفسير الميسّر' : 'الشرح'}: ${item.tafsir}` : '';
  return `${header}\n\n«${item.text}»\n— ${item.source}${item.narrator ? ` · ${item.narrator}` : ''}${details}\n\nحمل تطبيق «أذكار المؤمن» مجاناً من Google Play:\n${PLAY_STORE_URL}`;
}

export function buildSocialShareUrls(item: Inspiration) {
  const caption = buildCardShareCaption(item);
  const encodedText = encodeURIComponent(caption);
  const encodedUrl = encodeURIComponent(PLAY_STORE_URL);
  const shortQuote = encodeURIComponent(`«${item.text}» — ${item.source} | عبر تطبيق أذكار المؤمن`);

  return {
    whatsapp: `https://wa.me/?text=${encodedText}`,
    telegram: `https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(`${item.type === 'verse' ? 'آية قرآنية' : 'حديث نبوي'}\n«${item.text}» — ${item.source}\n\nتطبيق أذكار المؤمن`)}`,
    x: `https://twitter.com/intent/tweet?text=${shortQuote}&url=${encodedUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${shortQuote}`,
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Base64 conversion failed'));
    reader.readAsDataURL(blob);
  });
}

export async function shareIslamicCardWithAppPromo(
  blob: Blob,
  item: Inspiration,
  filename: string,
  dialogTitle = 'مشاركة البطاقة الإسلامية'
): Promise<'shared_image' | 'shared_text' | 'copied_and_downloaded'> {
  const title = item.type === 'verse' ? 'بطاقة آية قرآنية · أذكار المؤمن' : 'بطاقة حديث نبوي · أذكار المؤمن';
  const caption = buildCardShareCaption(item);

  // 1. Native Android/iOS via Capacitor Filesystem + Share
  if (Capacitor.isNativePlatform()) {
    try {
      const base64Data = await blobToBase64(blob);
      const saved = await Filesystem.writeFile({
        path: filename,
        data: base64Data,
        directory: Directory.Cache,
      });
      await Share.share({
        title,
        text: caption,
        url: PLAY_STORE_URL,
        files: [saved.uri],
        dialogTitle,
      });
      return 'shared_image';
    } catch (err: any) {
      // Closing the share sheet is not a failure: don't open a second one.
      if (String(err?.message || err).toLowerCase().includes('cancel')) return 'shared_image';
      console.warn('Capacitor native file share failed, trying text share:', err);
    }
  }

  // 2. Web Share Level 2 (supports sharing File directly on mobile browsers)
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text: caption,
          url: PLAY_STORE_URL,
          files: [file],
        });
        return 'shared_image';
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || err?.message?.toLowerCase().includes('cancel')) {
        return 'shared_image';
      }
      console.warn('Web file share unavailable, trying text share:', err);
    }

    try {
      await shareContent(title, caption, PLAY_STORE_URL);
      return 'shared_text';
    } catch {
      // fall through
    }
  }

  // 3. Desktop Browser Fallback: Download card PNG & copy caption + Play Store link
  triggerBlobPngDownload(blob, filename);
  await copyTextToClipboard(caption);
  return 'copied_and_downloaded';
}
