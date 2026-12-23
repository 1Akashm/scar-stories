// Server-only helpers for the booking API routes. Never import this from a client component:
// it reads the n8n webhook URLs and shared secret from the environment.

const hits = new Map();

/**
 * Small fixed-window rate limit per key. In-memory, so it only protects a single server instance;
 * on serverless or multiple instances put a shared limiter (Upstash, Cloudflare, etc.) in front.
 */
export function rateLimited(key, limit, windowMs) {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.start > windowMs) {
    hits.set(key, { start: now, count: 1 });
    if (hits.size > 5000) for (const [k, v] of hits) if (now - v.start > windowMs) hits.delete(k);
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}

export function clientIp(request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

/** Rejects cross-site form posts: the Origin header, when sent, must match this site. */
export function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") || request.headers.get("host"));
  } catch {
    return false;
  }
}

export const n8nUrl = (name) => process.env[name]?.trim() || null;

/** Headers n8n checks to know the call came from this site (set the same value in the workflow). */
export function n8nHeaders(extra = {}) {
  const secret = process.env.N8N_WEBHOOK_SECRET;
  return secret ? { ...extra, "x-webhook-secret": secret } : extra;
}

/** Without n8n configured, local dev runs in demo mode; production refuses instead of faking. */
export const demoAllowed = () => process.env.NODE_ENV !== "production";

export const json = (body, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
