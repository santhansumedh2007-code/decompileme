import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const kdf = { N: 65536, r: 8, p: 2, maxmem: 96 * 1024 * 1024 };
export const digest = value => createHash('sha256').update(value).digest('hex');
export const nonce = () => randomBytes(32).toString('base64url');
export const validUsername = value => typeof value === 'string' && /^[A-Za-z0-9_]{3,24}$/.test(value);
const dummySalt = nonce();

export async function credentials(password) {
  const salt = nonce();
  return { salt, passwordHash: (await derive(password, salt, 64, kdf)).toString('hex') };
}

export async function verifyPassword(password, record) {
  const computed = await derive(password, record?.salt || dummySalt, 64, kdf);
  const expected = record?.passwordHash;
  return timingSafeEqual(computed, expected ? Buffer.from(expected, 'hex') : Buffer.alloc(64)) && !!expected;
}
