type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const entries = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60 * 60 * 1000;

export function checkRateLimit(key: string, limit: number) {
  const now = Date.now();
  const existing = entries.get(key);
  const entry = existing && existing.resetAt > now ? existing : { count: 0, resetAt: now + WINDOW_MS };

  entry.count += 1;
  entries.set(key, entry);

  if (entries.size > 10_000) {
    for (const [entryKey, value] of entries) {
      if (value.resetAt <= now) {
        entries.delete(entryKey);
      }
    }
  }

  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
  };
}
