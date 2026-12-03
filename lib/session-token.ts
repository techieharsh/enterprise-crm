import type { UserRole } from './permissions';

export const SESSION_COOKIE_NAME = 'auth_session';
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes idle / sleep timeout
export const ABSOLUTE_SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours max session lifetime
export const SESSION_SLIDE_INTERVAL_MS = 60 * 1000; // Refresh cookie activity at most once per minute

export interface SessionCookiePayload {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  department: string | null;
  organizationId: string | null;
  organizationName: string | null;
  iat: number;
  lastActiveAt: number;
  exp: number;
}

export type SessionVerifyReason = 'missing' | 'invalid' | 'expired' | 'idle_timeout';

export type SessionVerifyResult =
  | { valid: true; payload: SessionCookiePayload }
  | { valid: false; reason: SessionVerifyReason };

function getSessionSecret(): string {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'tishha-crm-session-hmac-secret-2026';
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(usage: KeyUsage[]): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(getSessionSecret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    usage
  );
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export async function signSessionToken(payload: SessionCookiePayload): Promise<string> {
  const encoder = new TextEncoder();
  const encodedPayload = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(['sign']);
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(encodedPayload));
  const encodedSig = bytesToBase64Url(new Uint8Array(sigBuffer));
  return `${encodedPayload}.${encodedSig}`;
}

export async function verifySessionToken(
  token: string | undefined | null,
  now: number = Date.now()
): Promise<SessionVerifyResult> {
  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'missing' };
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, reason: 'invalid' };
  }

  const [encodedPayload, encodedSig] = parts;

  try {
    const encoder = new TextEncoder();
    const key = await importHmacKey(['sign']);
    const expectedSigBuffer = await globalThis.crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(encodedPayload)
    );
    const providedSigBytes = base64UrlToBytes(encodedSig);
    if (!constantTimeEqual(new Uint8Array(expectedSigBuffer), providedSigBytes)) {
      return { valid: false, reason: 'invalid' };
    }

    const payloadJson = new TextDecoder().decode(base64UrlToBytes(encodedPayload));
    const parsed = JSON.parse(payloadJson) as SessionCookiePayload;

    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.exp !== 'number' || typeof parsed.lastActiveAt !== 'number') {
      return { valid: false, reason: 'invalid' };
    }

    if (now >= parsed.exp) {
      return { valid: false, reason: 'expired' };
    }

    if (now - parsed.lastActiveAt > IDLE_TIMEOUT_MS) {
      return { valid: false, reason: 'idle_timeout' };
    }

    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'invalid' };
  }
}

export function buildSessionPayload(
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    department: string | null;
    organizationId?: string | null;
    organizationName?: string | null;
  },
  now: number = Date.now(),
  ttlMs: number = ABSOLUTE_SESSION_MAX_AGE_MS
): SessionCookiePayload {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    department: user.department,
    organizationId: user.organizationId ?? null,
    organizationName: user.organizationName ?? null,
    iat: now,
    lastActiveAt: now,
    exp: now + ttlMs,
  };
}
