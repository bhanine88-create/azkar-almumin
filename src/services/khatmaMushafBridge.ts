import type { PluginListenerHandle } from '@capacitor/core';
import { Mushaf } from './mushafNative';
import { clampQuranPage } from '../data/quranMetadata';
import { recordPagesCompletedOnPlan, syncMushafReadingPosition } from './khatmaService';

/** Stored history note for pages read in the mushaf (shown translated in the Khatma history). */
export const KHATMA_MUSHAF_NOTE = 'قراءة من المصحف';

/** A forward jump longer than this is treated as navigation, not reading. */
const MAX_SESSION_PAGES = 120;

let pendingHandle: PluginListenerHandle | null = null;

/**
 * Android only: the native mushaf (MushafActivity) is a separate screen, so the
 * pages read there never pass through the web reader's khatma sync. When a
 * reading session is opened from the Khatma section, this waits for the reader
 * to close and records every page from where the session started up to the
 * last page shown, on that plan. A jump backwards or far forwards only moves
 * the plan's position.
 */
export async function trackNativeKhatmaSession(planId: string, startPage: number): Promise<void> {
  await pendingHandle?.remove().catch(() => undefined);
  pendingHandle = null;
  const start = clampQuranPage(startPage);
  try {
    const handle = await Mushaf.addListener('closed', ({ lastPage }) => {
      handle.remove().catch(() => undefined);
      if (pendingHandle === handle) pendingHandle = null;
      const last = Number(lastPage) || 0;
      if (last <= 0) return;
      const end = clampQuranPage(last);
      if (end >= start && end - start <= MAX_SESSION_PAGES) {
        recordPagesCompletedOnPlan(planId, start, end, KHATMA_MUSHAF_NOTE);
      } else {
        syncMushafReadingPosition(end, { khatmaId: planId, markPageRead: false });
      }
    });
    pendingHandle = handle;
  } catch (err) {
    console.warn('[Khatma] native mushaf session tracking unavailable:', err);
  }
}
