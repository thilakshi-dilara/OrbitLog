import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';
import * as Crypto from 'expo-crypto';

/**
 * Salted password hashing for device-local accounts: PBKDF2-HMAC-SHA256 with a
 * 16-byte random salt from the OS CSPRNG (expo-crypto).
 *
 * The iteration count is stored with every hash, so it can be changed later without
 * breaking existing accounts (see needsRehash). PBKDF2 here runs in pure JS on the
 * Hermes engine, which has no JIT: measured on an Android emulator, one iteration
 * costs about 0.8 ms, so 30,000 iterations took 24-30 s per sign-in. 2,000 keeps
 * sign-in and registration to roughly 1-2 s. The hash also never leaves SecureStore
 * (Android Keystore / iOS Keychain encryption), which is the main protection against
 * offline guessing; key stretching is defence in depth on top of that.
 */
export const PBKDF2_ITERATIONS = 2_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;

export interface PasswordHash {
  algorithm: 'pbkdf2-sha256';
  iterations: number;
  /** Hex-encoded random salt. */
  salt: string;
  /** Hex-encoded derived key. */
  hash: string;
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  // Yield to the JS event loop every 250 ms so pending renders can flush. Yielding
  // more often costs far more than the hashing itself on Hermes (each yield is a
  // timer round-trip), and the native ActivityIndicator keeps spinning regardless.
  return pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen: KEY_BYTES, asyncTick: 250 });
}

export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<PasswordHash> {
  const salt = Crypto.getRandomBytes(SALT_BYTES);
  const key = await derive(password, salt, iterations);
  return { algorithm: 'pbkdf2-sha256', iterations, salt: bytesToHex(salt), hash: bytesToHex(key) };
}

/** Constant-time comparison so response timing does not leak how many bytes matched. */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

/** True when a stored hash was made with different settings and should be replaced. */
export function needsRehash(stored: PasswordHash): boolean {
  return stored.iterations !== PBKDF2_ITERATIONS;
}

export async function verifyPassword(password: string, stored: PasswordHash): Promise<boolean> {
  if (stored.algorithm !== 'pbkdf2-sha256' || !Number.isInteger(stored.iterations) || stored.iterations < 1) {
    return false;
  }
  try {
    const key = await derive(password, hexToBytes(stored.salt), stored.iterations);
    return timingSafeEqual(key, hexToBytes(stored.hash));
  } catch {
    return false; // corrupted salt/hash hex
  }
}
