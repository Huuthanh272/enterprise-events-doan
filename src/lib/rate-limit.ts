type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds?: number;
}

const store = new Map<string, RateLimitEntry>();

/**
 * Kiểm tra rate limit đồng bộ (in-memory).
 */
export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): RateLimitResult {
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true };
}

/**
 * Rate limit dùng chung: ưu tiên Upstash Redis REST nếu có cấu hình
 * `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`, ngược lại fallback in-memory.
 */
export async function checkRateLimitAsync(
  key: string,
  limit = 10,
  windowMs = 60_000
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return checkRateLimit(key, limit, windowMs);
  }

  try {
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
    const redisKey = `rl:${key}`;
    const res = await fetch(`${redisUrl.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redisToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, windowSec, "NX"],
        ["TTL", redisKey],
      ]),
    });

    if (!res.ok) {
      return checkRateLimit(key, limit, windowMs);
    }

    const data = (await res.json()) as Array<{ result?: number }>;
    const count = Number(data[0]?.result ?? 1);
    const ttl = Number(data[2]?.result ?? windowSec);

    if (count > limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, ttl),
      };
    }

    return { allowed: true };
  } catch {
    return checkRateLimit(key, limit, windowMs);
  }
}

export function resetRateLimitStore() {
  store.clear();
}
