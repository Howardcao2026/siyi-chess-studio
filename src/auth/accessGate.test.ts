import { describe, expect, it } from 'vitest';
import {
  ACCESS_CODE_HASH,
  normalizeAccessCode,
  sha256Hex,
  verifyAccessCode,
} from './accessGate';

describe('Access Gate SHA-256 Verification', () => {
  it('computes standard NIST SHA-256 hex digest accurately', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
    expect(ACCESS_CODE_HASH).toMatch(/^[a-f0-9]{64}$/);
  });

  it('normalizes whitespace/case and rejects invalid or empty codes', () => {
    expect(normalizeAccessCode('  ab 12  ')).toBe('AB12');
    expect(verifyAccessCode('123456')).toBe(false);
    expect(verifyAccessCode('')).toBe(false);
  });
});
