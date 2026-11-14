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
    // A native WebView's own address is private to that device. Never expose
    // it as a download link, including when an older caller embeds it in text.
    .replace(/https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(?:[/?#][^\s<>\])}]*)?(?=$|[\s<>\])}])/gi, GOOGLE_PLAY_URL)
    .replace(/https?:\/\/azkaralmumin\.netlify\.app(?:[/?#][^\s<>\])}]*)?/g, GOOGLE_PLAY_URL)
    .replace(/https?:\/\/play\.google\.com\/store\/apps\/details\?id=com\.azkaralmumin\.app[^\s<>]*/g, GOOGLE_PLAY_URL);
  const content = normalized.replaceAll(GOOGLE_PLAY_URL, '').trim();
  const clipboardText = content ? `${content}\n\n${GOOGLE_PLAY_URL}` : GOOGLE_PLAY_URL;
  // Share receivers combine text + url. Keep the official link once in the
  // native/web share sheet, and include it in the plain-text clipboard fallback.
  return { title, text: content, url: GOOGLE_PLAY_URL, clipboardText };
}
