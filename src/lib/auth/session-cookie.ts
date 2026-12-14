import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'briefready_sandbox_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSecret(): string {
  if (process.env.SANDBOX_SESSION_SECRET?.trim()) {
    return process.env.SANDBOX_SESSION_SECRET.trim();
  }
  // Ephemeral deterministic secret derived from workspace path for local dev fallback only
  return crypto
    .createHash('sha256')
    .update(`briefready-local-sandbox:${process.cwd()}`)
    .digest('hex');
}

interface SessionTokenPayload {
  uid: string;
  exp: number;
}

export function signSessionToken(userId: string): string {
  const payload: SessionTokenPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac('sha256', getSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SessionTokenPayload;
    if (!parsed.uid || typeof parsed.exp !== 'number') return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

export async function setSandboxSessionCookie(userId: string) {
  const store = await cookies();
  const isHttps =
    Boolean(process.env.VERCEL) ||
    (process.env.NEXT_PUBLIC_APP_URL || '').startsWith('https://');
  store.set(COOKIE_NAME, signSessionToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
    secure: isHttps,
  });
}

export async function clearSandboxSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function readSandboxSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const raw = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(raw);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}
