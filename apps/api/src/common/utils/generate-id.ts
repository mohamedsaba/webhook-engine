import * as crypto from 'crypto';

/**
 * Generates a prefixed, URL-safe random ID.
 * Example: evt_2xKp9mR3nQ...
 */
export function generateId(prefix: string): string {
  // 16 bytes = 128 bits of entropy
  // base64url is URL-safe and compact
  const random = crypto.randomBytes(16).toString('base64url');
  return `${prefix}_${random}`;
}
