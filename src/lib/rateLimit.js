export function createRateLimiter({
  limit,
  windowMs,
  now = () => Date.now(),
}) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new TypeError('Rate limit must be a positive integer');
  }

  if (!Number.isInteger(windowMs) || windowMs < 1) {
    throw new TypeError('Rate-limit window must be a positive integer');
  }

  const buckets = new Map();

  function consume(key) {
    if (typeof key !== 'string' || !key.trim()) {
      throw new TypeError('A rate-limit key is required');
    }

    const currentTime = now();

    // Remove expired entries to prevent stale IPs accumulating.
    for (const [entryKey, entry] of buckets) {
      if (entry.resetAt <= currentTime) {
        buckets.delete(entryKey);
      }
    }

    let bucket = buckets.get(key);

    if (!bucket) {
      bucket = {
        count: 0,
        resetAt: currentTime + windowMs,
      };
      buckets.set(key, bucket);
    }

    if (bucket.count >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: bucket.resetAt,
      };
    }

    bucket.count += 1;

    return {
      allowed: true,
      remaining: limit - bucket.count,
      resetAt: bucket.resetAt,
    };
  }

  return { consume };
}
