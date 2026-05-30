/**
 * Returns the number of working days (Mon–Fri) between today (UTC midnight)
 * and the given target date (UTC midnight).
 *
 * Positive → target is in the future
 * Zero     → target is today
 * Negative → target is in the past
 */
export function workingDaysUntil(target: Date): number {
  const now = new Date();
  const startMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const endMs   = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());

  if (startMs === endMs) return 0;

  const direction = endMs > startMs ? 1 : -1;
  const fromMs    = Math.min(startMs, endMs);
  const toMs      = Math.max(startMs, endMs);

  let count = 0;
  const cursor = new Date(fromMs);
  while (cursor.getTime() < toMs) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    const day = cursor.getUTCDay(); // 0 = Sun, 6 = Sat
    if (day !== 0 && day !== 6) count++;
  }

  return count * direction;
}
