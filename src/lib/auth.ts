import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const VOTER_COOKIE = "salam_voter_session";
export const ADMIN_COOKIE = "salam_admin_session";

export interface VoterSessionPayload {
  voterId: string;
  provider: "EMAIL" | "TELEGRAM" | "VK";
  displayName: string;
}

export interface AdminSessionPayload {
  username: string;
  role: "admin";
}

function getVoterSecret(): Uint8Array {
  const secret =
    process.env.VOTER_SESSION_SECRET || "salam-dev-voter-secret-min-32-chars-ok";
  return new TextEncoder().encode(secret);
}

function getAdminSecret(): Uint8Array {
  const secret =
    process.env.ADMIN_SESSION_SECRET || "salam-dev-admin-secret-min-32-chars-ok";
  return new TextEncoder().encode(secret);
}

export async function signVoterToken(payload: VoterSessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getVoterSecret());
}

export async function verifyVoterToken(token: string): Promise<VoterSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getVoterSecret());
    if (typeof payload.voterId !== "string") return null;
    return {
      voterId: payload.voterId,
      provider:
        payload.provider === "TELEGRAM" || payload.provider === "VK"
          ? payload.provider
          : "EMAIL",
      displayName: typeof payload.displayName === "string" ? payload.displayName : "Участник",
    };
  } catch {
    return null;
  }
}

export async function setVoterSessionCookie(payload: VoterSessionPayload): Promise<void> {
  const token = await signVoterToken(payload);
  const store = await cookies();
  store.set(VOTER_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getVoterSession(): Promise<VoterSessionPayload | null> {
  const store = await cookies();
  const token = store.get(VOTER_COOKIE)?.value;
  if (!token) return null;
  return verifyVoterToken(token);
}

export async function clearVoterSession(): Promise<void> {
  const store = await cookies();
  store.delete(VOTER_COOKIE);
}

export async function signAdminToken(username: string): Promise<string> {
  return new SignJWT({ username, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getAdminSecret());
}

export async function verifyAdminToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAdminSecret());
    if (payload.role !== "admin" || typeof payload.username !== "string") return null;
    return { username: payload.username, role: "admin" };
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const token = await signAdminToken(username);
  const store = await cookies();
  store.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export async function clearAdminSession(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<boolean> {
  const expectedUser = process.env.ADMIN_USERNAME || "admin";
  if (username !== expectedUser) return false;

  const envHash = process.env.ADMIN_PASSWORD_HASH;
  if (envHash && envHash.startsWith("$2")) {
    return bcrypt.compare(password, envHash);
  }

  // Dev-only convenience fallback when ADMIN_PASSWORD_HASH is not set yet
  if (process.env.NODE_ENV !== "production") {
    return password === "salam2026";
  }

  return false;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Cryptographic server-side verification for Telegram Login Widget payload.
 * https://core.telegram.org/widgets/login#checking-authorization
 */
export function verifyTelegramAuthPayload(
  data: Record<string, string | number | undefined>
): boolean {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken || typeof data.hash !== "string") return false;

  const authDate = Number(data.auth_date ?? 0);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!authDate || Math.abs(nowSec - authDate) > 86400) return false;

  const checkString = Object.keys(data)
    .filter((k) => k !== "hash" && data[k] !== undefined && data[k] !== "")
    .sort()
    .map((k) => `${k}=${data[k]}`)
    .join("\n");

  const secretKey = crypto.createHash("sha256").update(botToken).digest();
  const computedHash = crypto
    .createHmac("sha256", secretKey)
    .update(checkString)
    .digest("hex");

  const a = Buffer.from(computedHash, "hex");
  const b = Buffer.from(data.hash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getEnabledAuthProviders(): {
  email: boolean;
  telegram: boolean;
  vk: boolean;
  telegramBotUsername: string | null;
  vkAppId: string | null;
} {
  const raw = (process.env.AUTH_PROVIDERS || "email,telegram,vk")
    .split(",")
    .map((s) => s.trim().toLowerCase());

  return {
    email: raw.includes("email") || true,
    telegram: raw.includes("telegram") && Boolean(process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME),
    vk: raw.includes("vk") && Boolean(process.env.NEXT_PUBLIC_VK_APP_ID),
    telegramBotUsername: process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || null,
    vkAppId: process.env.NEXT_PUBLIC_VK_APP_ID || null,
  };
}
