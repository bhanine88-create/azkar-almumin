/** A reminder is eligible only when a live foreground check crosses its time. */
export function crossesScheduledMinute(previousMs: number, now: Date, time: string): boolean {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return false;
  const h = Number(match[1]), m = Number(match[2]);
  if (h > 23 || m > 59) return false;
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  const at = target.getTime(), current = now.getTime();
  // A suspended timer or a clock jump must not replay old alarms on resume.
  return at > previousMs && at <= current && current - at <= 5000;
}
