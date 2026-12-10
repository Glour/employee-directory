import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

export const sessionCookie = 'employee_session';
export const sessionLifetime = 7 * 24 * 60 * 60 * 1000;

const deriveKey = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = (await deriveKey(password, salt, 64)) as Buffer;
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored?: string) {
  // Use the same key derivation even when the account does not exist.
  const [salt, hash] = (stored ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = (await deriveKey(password, Buffer.from(salt, 'hex'), expected.length)) as Buffer;
  return timingSafeEqual(actual, expected) && stored !== undefined;
}

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function readSessionToken(cookieHeader?: string) {
  for (const cookie of cookieHeader?.split(';') ?? []) {
    const [key, value] = cookie.trim().split('=');
    if (key === sessionCookie && /^[A-Za-z0-9_-]{43}$/.test(value ?? '')) return value;
  }
}
