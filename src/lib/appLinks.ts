import { Capacitor, registerPlugin } from '@capacitor/core';

export const APP_PACKAGE_ID = 'com.azkar.almumin';
export const GOOGLE_PLAY_URL = `https://play.google.com/store/apps/details?id=${APP_PACKAGE_ID}`;
const Store = registerPlugin<{ openGooglePlay(): Promise<void> }>('OfficialStore');

export async function openGooglePlay(): Promise<void> {
  if (Capacitor.getPlatform() === 'android') {
    try { await Store.openGooglePlay(); return; } catch { /* HTTPS fallback below. */ }
  }
  window.open(GOOGLE_PLAY_URL, '_blank', 'noopener,noreferrer');
}

export function prepareAppShare(title: string, text: string) {
  const normalized = text
    .replace(/https?:\/\/azkaralmumin\.netlify\.app(?:[/?#][^\s<>\])}]*)?/g, GOOGLE_PLAY_URL)
    .replace(/https?:\/\/play\.google\.com\/store\/apps\/details\?id=com\.azkaralmumin\.app[^\s<>]*/g, GOOGLE_PLAY_URL);
  const clipboardText = normalized.includes(GOOGLE_PLAY_URL) ? normalized : `${normalized.trim()}\n\n${GOOGLE_PLAY_URL}`;
  // Share receivers combine text + url. Keep the official link once in the
  // native/web share sheet, and include it in the plain-text clipboard fallback.
  return { title, text: normalized.replaceAll(GOOGLE_PLAY_URL, '').trim(), url: GOOGLE_PLAY_URL, clipboardText };
}
