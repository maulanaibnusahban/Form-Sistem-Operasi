import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const PARAMETERS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const HASH_LENGTH = 64;
const HASH_FORMAT = /^scrypt-v1\$([a-f0-9]{32})\$([a-f0-9]{128})$/;

// Hash pengganti untuk menjaga biaya verifikasi saat akun tidak ditemukan.
export const DUMMY_PASSWORD_HASH = `scrypt-v1$${'0'.repeat(32)}$${'0'.repeat(128)}`;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await deriveKey(password, salt, HASH_LENGTH, PARAMETERS);
  return `scrypt-v1$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  const parts = HASH_FORMAT.exec(storedHash);
  if (!parts) return false;

  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  const actual = await deriveKey(password, salt, HASH_LENGTH, PARAMETERS);
  return timingSafeEqual(actual, expected);
}
