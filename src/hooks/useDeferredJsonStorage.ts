import { useEffect, useRef } from 'react';
import { safeLocalStorageSetItem } from '../utils/storage';

/** Coalesce rapid counter changes; always flush when leaving the page/app. */
export function useDeferredJsonStorage(key: string, value: unknown, delay = 250) {
  const latest = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const maxTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dirty = useRef(false);
  latest.current = value;
  const flush = useRef(() => {});
  flush.current = () => {
    clearTimeout(timer.current);
    clearTimeout(maxTimer.current);
    timer.current = maxTimer.current = undefined;
    if (!dirty.current) return;
    dirty.current = false;
    safeLocalStorageSetItem(key, JSON.stringify(latest.current));
  };
  useEffect(() => {
    dirty.current = true;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush.current(), delay);
    if (maxTimer.current === undefined) maxTimer.current = setTimeout(() => flush.current(), 1000);
  }, [key, value, delay]);
  useEffect(() => {
    const save = () => flush.current();
    const onVisibility = () => { if (document.hidden) save(); };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      save();
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [key]);
}
