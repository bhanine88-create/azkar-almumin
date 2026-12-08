/** The app's official Facebook page (client phase 6). */
export const FACEBOOK_PAGE_URL = 'https://www.facebook.com/share/1EFoc8XYDQ/';

/** The app's one official address for support, feedback and privacy requests. */
export const SUPPORT_EMAIL = 'azkaralmumin.support@gmail.com';

/**
 * A mailto: link to support, with an optional subject and body (encoded here).
 * Opened from an <a href> or {@link openSupportEmail}: inside the Android
 * WebView, Capacitor hands any mailto: navigation to the user's mail app.
 */
export function supportMailtoUrl(subject?: string, body?: string): string {
  const params = [
    subject ? `subject=${encodeURIComponent(subject)}` : '',
    body ? `body=${encodeURIComponent(body)}` : '',
  ].filter(Boolean).join('&');
  return `mailto:${SUPPORT_EMAIL}${params ? `?${params}` : ''}`;
}

/** Opens the user's mail app on a message to support. */
export function openSupportEmail(subject?: string, body?: string): void {
  // A same-window navigation: Capacitor's WebView client turns it into an
  // ACTION_VIEW intent, and desktop browsers open the mail client in place
  // (window.open('_blank') left an empty tab behind there).
  window.location.href = supportMailtoUrl(subject, body);
}
