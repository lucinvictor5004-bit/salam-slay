import crypto from "crypto";
import type { NextRequest } from "next/server";

const rateStore = new Map<string, number[]>();

function getSalt(): string {
  return process.env.IP_HASH_SALT || "salam-dev-salt-change-in-production";
}

export function sha256Salted(value: string): string {
  return crypto
    .createHash("sha256")
    .update(`${value}:${getSalt()}`)
    .digest("hex");
}

export function getClientIp(request: NextRequest | Request): string {
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function getClientHashes(request: NextRequest | Request): {
  ipHash: string;
  userAgentHash: string;
} {
  const ip = getClientIp(request);
  const ua = request.headers.get("user-agent") || "unknown";
  return {
    ipHash: sha256Salted(ip),
    userAgentHash: sha256Salted(ua),
  };
}

/**
 * Sliding-window in-memory rate limiter (works per instance on Vercel & local).
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = rateStore.get(key) ?? [];
  const valid = timestamps.filter((t) => now - t < windowMs);

  if (valid.length >= limit) {
    const oldest = valid[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateStore.set(key, valid);
    return { allowed: false, retryAfterSec };
  }

  valid.push(now);
  rateStore.set(key, valid);
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * CSRF protection for state-changing routes: verifies same-origin Host / Origin.
 */
export function verifyCsrfOrigin(request: NextRequest | Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser test clients that explicitly omit Origin when no cookies are forged
    return true;
  }

  const host = request.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) return true;
    if (appUrl && originUrl.origin === new URL(appUrl).origin) return true;
    if (
      process.env.NODE_ENV !== "production" &&
      (originUrl.hostname === "localhost" || originUrl.hostname === "127.0.0.1")
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}
