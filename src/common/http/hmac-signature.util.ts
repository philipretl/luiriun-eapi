import { createHmac, timingSafeEqual } from 'crypto';

/**
 * HMAC-SHA256 signature for outbound callbacks to luriun-api.
 * Same scheme as the WhatsApp signature verification in luriun-api
 * (messaging/webhook/whatsapp-signature.verifier.ts).
 */
export function signPayload(rawBody: string, secret: string): string {
  const digest = createHmac('sha256', secret).update(rawBody).digest('hex');
  return `sha256=${digest}`;
}

/**
 * Constant-time verification to prevent timing attacks.
 */
export function verifySignature(
  rawBody: string,
  signature: string,
  secret: string,
): boolean {
  const expected = signPayload(rawBody, secret);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
