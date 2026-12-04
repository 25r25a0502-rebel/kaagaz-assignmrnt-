/**
 * Small in-memory rate limiter for the public API routes.
 *
 * This protects a single Node process (a VPS, Docker container or one serverless
 * instance). If the site is deployed to multiple instances, use a shared store
 * such as Upstash Redis for the same limits.
 */

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

/** Keeps the map from growing without bound on a long-running server. */
function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export function checkRateLimit(options: {
  key: string;
  limit: number;
  windowMs: number;
}): { ok: true } | { ok: false; retryAfter: number } {
  const now = Date.now();
  const bucket = buckets.get(options.key);

  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size > 5000) sweep(now);
    buckets.set(options.key, {
      count: 1,
      resetAt: now + options.windowMs,
    });
    return { ok: true };
  }

  if (bucket.count >= options.limit) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  bucket.count += 1;
  return { ok: true };
}

export function tooManyRequests(retryAfter: number): Response {
  return Response.json(
    { error: 'Too many attempts. Please wait a little and try again.' },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfter),
        'Cache-Control': 'no-store',
      },
    }
  );
}

/** Refuses oversized JSON bodies before they are parsed. */
export function bodyTooLarge(req: Request, maxBytes = 32_000): boolean {
  const length = Number(req.headers.get('content-length') || 0);
  return Number.isFinite(length) && length > maxBytes;
}
