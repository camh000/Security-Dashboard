type Entry<T> = { value: T; expiresAt: number };

const store = new Map<string, Entry<unknown>>();

export function cacheGet<T>(key: string): T | undefined {
  const hit = store.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return hit.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlSeconds: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function cached<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  const existing = cacheGet<T>(key);
  if (existing !== undefined) return existing;
  const value = await loader();
  cacheSet(key, value, ttlSeconds);
  return value;
}

const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(bucket: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const cutoff = now - 60_000;
  const hits = (rateBuckets.get(bucket) ?? []).filter((t) => t > cutoff);
  if (hits.length >= maxPerMinute) {
    rateBuckets.set(bucket, hits);
    return false;
  }
  hits.push(now);
  rateBuckets.set(bucket, hits);
  return true;
}

export async function fetchWithRetry(
  input: string,
  init: RequestInit & { maxRetries?: number } = {},
): Promise<Response> {
  const maxRetries = init.maxRetries ?? 3;
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(input, init);
      if (res.status === 429 && attempt < maxRetries) {
        const retryAfter = Number(res.headers.get("retry-after")) || 0;
        const backoff = retryAfter > 0 ? retryAfter * 1000 : Math.min(2 ** attempt * 500, 8000);
        const jitter = Math.random() * 250;
        await new Promise((r) => setTimeout(r, backoff + jitter));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 2 ** attempt * 500));
    }
  }
  throw lastError;
}
