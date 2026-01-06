import { describe, it, expect, beforeAll } from 'vitest';
import { encrypt, decrypt, generateEncryptionKey, isEncrypted } from './index';

describe('Encryption', () => {
  beforeAll(() => {
    // Set a test encryption key
    process.env.ENCRYPTION_KEY = generateEncryptionKey();
  });

  it('should encrypt and decrypt a string', () => {
    const plaintext = 'my-secret-access-token-12345';
    const encrypted = encrypt(plaintext);
    const decrypted = decrypt(encrypted);

    expect(decrypted).toBe(plaintext);
    expect(encrypted).not.toBe(plaintext);
  });

  it('should produce different ciphertexts for the same plaintext', () => {
    const plaintext = 'my-secret';
    const encrypted1 = encrypt(plaintext);
    const encrypted2 = encrypt(plaintext);

    expect(encrypted1).not.toBe(encrypted2);
    expect(decrypt(encrypted1)).toBe(plaintext);
    expect(decrypt(encrypted2)).toBe(plaintext);
  });

  it('should correctly identify encrypted values', () => {
    const plaintext = 'test';
    const encrypted = encrypt(plaintext);

    expect(isEncrypted(encrypted)).toBe(true);
    expect(isEncrypted(plaintext)).toBe(false);
    expect(isEncrypted('random-string')).toBe(false);
  });

  it('should throw error if ENCRYPTION_KEY is not set', () => {
    const originalKey = process.env.ENCRYPTION_KEY;
    delete process.env.ENCRYPTION_KEY;

    expect(() => encrypt('test')).toThrow('ENCRYPTION_KEY environment variable is not set');
    expect(() => decrypt('test')).toThrow('ENCRYPTION_KEY environment variable is not set');

    process.env.ENCRYPTION_KEY = originalKey;
  });

  it('should generate valid encryption keys', () => {
    const key = generateEncryptionKey();
    expect(key).toHaveLength(64); // 32 bytes hex-encoded
    expect(/^[0-9a-f]{64}$/.test(key)).toBe(true);
  });
});
