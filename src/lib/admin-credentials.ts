import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_SECONDS = 60 * 60 * 24 * 30;

export function credentialsMatch(value: unknown, expected: string | undefined) {
  if (typeof value !== "string" || !expected) return false;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  return timingSafeEqual(digest(value), digest(expected));
}

export function createAdminSession(secret: string, now = Date.now()) {
  const expires = now + ADMIN_SESSION_SECONDS * 1000;
  const signature = createHmac("sha256", secret)
    .update(`admin-session:${expires}`)
    .digest("base64url");
  return `${expires}.${signature}`;
}

export function verifyAdminSession(
  token: string | undefined,
  secret: string | undefined,
  now = Date.now()
) {
  if (!token || !secret) return false;
  const expires = Number(token.split(".", 1)[0]);
  const lifetime = ADMIN_SESSION_SECONDS * 1000;
  if (!Number.isSafeInteger(expires) || expires <= now) {
    return false;
  }
  return credentialsMatch(token, createAdminSession(secret, expires - lifetime));
}
