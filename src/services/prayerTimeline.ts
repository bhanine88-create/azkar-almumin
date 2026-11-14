const KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
export function prayerTimeline(timings: Record<string, string>, now: Date) {
  const slots: { key: string; at: number }[] = [];
  for (const day of [-1, 0, 1]) {
    for (const key of KEYS) {
      const match = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i.exec(timings[key]?.trim() || '');
      if (!match) continue;
      let hour = Number(match[1]); const minute = Number(match[2]);
      if (match[3]) hour = hour % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
      if (hour > 23 || minute > 59) continue;
      const date = new Date(now); date.setDate(date.getDate() + day); date.setHours(hour, minute, 0, 0);
      slots.push({ key, at: date.getTime() });
    }
  }
  slots.sort((a, b) => a.at - b.at);
  const index = slots.findIndex(slot => slot.at > now.getTime());
  if (index < 1) return null;
  const next = slots[index], previous = slots[index - 1];
  const elapsed = now.getTime() - previous.at, duration = next.at - previous.at;
  return {
    nextPrayerKey: next.key,
    currentPrayerKey: elapsed >= 0 && elapsed < 20 * 60_000 ? previous.key : null,
    nextAt: next.at,
    remainingMs: next.at - now.getTime(),
    durationMs: duration,
    progress: Math.max(0, Math.min(100, elapsed / duration * 100)),
  };
}
