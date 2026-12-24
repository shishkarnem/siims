import crypto from 'crypto';
import { env } from '../config/env.ts';
import { SESSION_TTL_MS } from '../config/constants.ts';

interface SessionPayload {
  userId: string;
  uid: string;
  email: string;
  role: 'user' | 'admin';
  exp: number;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function parseSignedPayload(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  if (!encoded || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', env.sessionSecret)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.role || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSessionToken(userId: string, uid: string, email: string): string {
  return signPayload({
    userId,
    uid,
    email,
    role: 'user',
    exp: Date.now() + SESSION_TTL_MS,
  });
}

export function verifySessionToken(token: string): SessionPayload | null {
  const payload = parseSignedPayload(token);
  if (!payload || payload.role !== 'user' || !payload.userId || !payload.email) return null;
  return payload;
}

export function createAdminSessionToken(): string {
  return signPayload({
    userId: 'system-admin',
    uid: '00000000000',
    email: 'admin@siims',
    role: 'admin',
    exp: Date.now() + 12 * 60 * 60 * 1000,
  });
}

export function verifyAdminSessionToken(token: string): boolean {
  const payload = parseSignedPayload(token);
  return Boolean(payload && payload.role === 'admin');
}

export function generateNumericUid(): string {
  // Cryptographically random 11-digit numeric string (10000000000..99999999999)
  const min = 10000000000;
  const max = 99999999999;
  const rand = crypto.randomInt(min, max);
  return String(rand);
}

export function generateGuestChatId(): string {
  return `siims${crypto.randomInt(1000, 9999)}`;
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function generateResetToken(): string {
  return crypto.randomBytes(24).toString('base64url');
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
