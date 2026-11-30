import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes, base64url: 43 characters. */
export const NEWSLETTER_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
/** A confirmation link is valid for 7 days after it is sent. */
export const CONFIRM_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** At most one confirmation email per address in this window. */
export const CONFIRM_RESEND_INTERVAL_MS = 10 * 60 * 1000;

export function newNewsletterToken(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashNewsletterToken(token) };
}

/** Only this hash is stored, so a database leak does not leak working links. */
export function hashNewsletterToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
