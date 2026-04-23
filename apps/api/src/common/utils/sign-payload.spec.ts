import { signPayload, verifySignature } from './sign-payload';

describe('signPayload', () => {
  it('produces a 64-character hex string (sha256)', () => {
    const sig = signPayload('secret', '1713700000', '{"type":"test"}');
    expect(sig).toHaveLength(64);
    expect(sig).toMatch(/^[a-f0-9]{64}$/);
  });

  it('is deterministic — same inputs produce same output', () => {
    const a = signPayload('sec', '123', '{"x":1}');
    const b = signPayload('sec', '123', '{"x":1}');
    expect(a).toBe(b);
  });

  it('changes when the secret changes', () => {
    const a = signPayload('secret_a', '123', '{"x":1}');
    const b = signPayload('secret_b', '123', '{"x":1}');
    expect(a).not.toBe(b);
  });

  it('changes when the timestamp changes', () => {
    const a = signPayload('s', '100', '{}');
    const b = signPayload('s', '200', '{}');
    expect(a).not.toBe(b);
  });

  it('changes when the body changes', () => {
    const a = signPayload('s', '100', '{"a":1}');
    const b = signPayload('s', '100', '{"a":2}');
    expect(a).not.toBe(b);
  });
});

describe('verifySignature', () => {
  const secret = 'whsec_test_secret';
  const timestamp = '1713700000';
  const body = '{"orderId":"ord_123","amount":4999}';

  it('returns true for a valid signature', () => {
    const sig = signPayload(secret, timestamp, body);
    expect(verifySignature(secret, timestamp, body, sig)).toBe(true);
  });

  it('returns false for a tampered body', () => {
    const sig = signPayload(secret, timestamp, body);
    expect(verifySignature(secret, timestamp, '{"orderId":"ord_123","amount":0}', sig)).toBe(false);
  });

  it('returns false for a wrong secret', () => {
    const sig = signPayload(secret, timestamp, body);
    expect(verifySignature('wrong_secret', timestamp, body, sig)).toBe(false);
  });

  it('returns false for a garbage signature', () => {
    expect(verifySignature(secret, timestamp, body, 'not-hex')).toBe(false);
  });

  it('returns false for a signature of wrong length', () => {
    expect(verifySignature(secret, timestamp, body, 'abcd')).toBe(false);
  });
});
