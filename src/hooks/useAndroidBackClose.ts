import { useEffect, useRef } from 'react';

/**
 * While `open`, Android's hardware Back closes this overlay instead of leaving
 * the page. Layout dispatches a cancelable `app:android-back` event before it
 * navigates; cancelling it here keeps the user on the page.
 */
export function useAndroidBackClose(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const onBack = (event: Event) => {
      event.preventDefault();
      closeRef.current();
    };
    window.addEventListener('app:android-back', onBack);
    return () => window.removeEventListener('app:android-back', onBack);
  }, [open]);
}
