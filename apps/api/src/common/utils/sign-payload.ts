import * as crypto from 'crypto';

/**
 * Signs a webhook payload using HMAC-SHA256.
 * 
 * @param secret The signing secret for the project
 * @param timestamp The unix timestamp in seconds
 * @param body The stringified JSON payload
 * @returns The hex-encoded signature
 */
export function signPayload(secret: string, timestamp: string, body: string): string {
  const toSign = `${timestamp}.${body}`;
  return crypto
    .createHmac('sha256', secret)
    .update(toSign)
    .digest('hex');
}

/**
 * Verifies a webhook signature using timing-safe comparison.
 * 
 * @param secret The signing secret for the project
 * @param timestamp The unix timestamp from headers
 * @param body The raw request body
 * @param signature The signature from the webhook-signature header (excluding v1, prefix)
 * @returns Boolean indicating if the signature is valid
 */
export function verifySignature(
  secret: string,
  timestamp: string,
  body: string,
  signature: string
): boolean {
  const actualSig = signPayload(secret, timestamp, body);
  
  try {
    return crypto.timingSafeEqual(
      Buffer.from(actualSig, 'hex'),
      Buffer.from(signature, 'hex')
    );
  } catch (err) {
    return false;
  }
}
