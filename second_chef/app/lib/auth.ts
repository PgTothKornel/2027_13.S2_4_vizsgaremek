import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { InputError, invalidDataMessage } from './chef-input';
import { passwordMaxBytes, passwordProblem } from './password-rules';

// Sessions are a signed cookie: "<accountId>.<expiresAt>.<signature>". Nothing is stored server-side,
// and the account id is only trusted when the HMAC signature matches.

export const sessionCookie = 'sc_session';
export const sessionMaxAgeSeconds = 60 * 60 * 24 * 30;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let fallbackSecret: string | undefined;

/** SESSION_SECRET signs the cookie. Without it, a random per-process secret is used: sessions end on restart. */
export function sessionSecret(env: Record<string, string | undefined> = process.env): string {
  const configured = env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 32) return configured;
  if (configured) throw new Error('SESSION_SECRET must be at least 32 characters');
  fallbackSecret ??= randomBytes(32).toString('hex');
  return fallbackSecret;
}

function sign(payload: string, secret: string) {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function createSessionToken(accountId: number, secret: string, now = Date.now()) {
  const payload = `${accountId}.${now + sessionMaxAgeSeconds * 1000}`;
  return `${payload}.${sign(payload, secret)}`;
}

/** Returns the account id for a valid, unexpired token, otherwise null. */
export function readSessionToken(token: string | undefined, secret: string, now = Date.now()): number | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [id, expires, signature] = parts;
  if (!/^\d{1,9}$/.test(id) || !/^\d{1,15}$/.test(expires)) return null;
  const expected = Buffer.from(sign(`${id}.${expires}`, secret));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  if (Number(expires) <= now) return null;
  const accountId = Number(id);
  return accountId > 0 ? accountId : null;
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index > 0 && part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}

export function sessionCookieHeader(token: string, secure: boolean) {
  return `${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMaxAgeSeconds}${secure ? '; Secure' : ''}`;
}

export function clearSessionCookieHeader(secure: boolean) {
  return `${sessionCookie}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? '; Secure' : ''}`;
}

export function normalizeEmail(value: string) {
  return value.trim().toLocaleLowerCase('en');
}

/** Validates { email, password } for both login and registration. Registration also enforces the password rules. */
export function readCredentials(body: unknown, mode: 'login' | 'register') {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw new InputError(invalidDataMessage);
  const { email, password } = body as Record<string, unknown>;
  if (Object.keys(body).length !== 2 || typeof email !== 'string' || typeof password !== 'string') {
    throw new InputError(invalidDataMessage);
  }
  const normalized = normalizeEmail(email);
  if (normalized.length > 255 || !emailPattern.test(normalized)) {
    throw new InputError('Adj meg egy érvényes e-mail-címet.');
  }
  if (Buffer.byteLength(password) > passwordMaxBytes) {
    throw new InputError('A jelszó legfeljebb 72 bájt lehet.');
  }
  if (mode === 'register') {
    const problem = passwordProblem(password);
    if (problem) {
      throw new InputError(problem);
    }
  } else if (!password) {
    throw new InputError('Add meg a jelszavad.');
  }
  return { email: normalized, password };
}

/** A small in-memory brake on password guessing: a key may fail `limit` times per window. */
export function createAttemptLimiter(limit = 5, windowMs = 15 * 60 * 1000) {
  const failures = new Map<string, number[]>();
  const recent = (key: string, now: number) => (failures.get(key) ?? []).filter(time => now - time < windowMs);
  return {
    blocked(key: string, now = Date.now()) {
      return recent(key, now).length >= limit;
    },
    fail(key: string, now = Date.now()) {
      if (failures.size > 5000) failures.clear();
      failures.set(key, [...recent(key, now), now]);
    },
    reset(key: string) {
      failures.delete(key);
    },
  };
}

function readPassword(value: unknown) {
  if (typeof value !== 'string') throw new InputError(invalidDataMessage);
  if (Buffer.byteLength(value) > passwordMaxBytes) throw new InputError('A jelszó legfeljebb 72 bájt lehet.');
  return value;
}

/** { currentPassword, newPassword }: the new one must follow the registration rules and differ from the old one. */
export function readPasswordChange(body: unknown) {
  if (body === null || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 2) {
    throw new InputError(invalidDataMessage);
  }
  const fields = body as Record<string, unknown>;
  const currentPassword = readPassword(fields.currentPassword);
  const newPassword = readPassword(fields.newPassword);
  if (!currentPassword) throw new InputError('Add meg a jelenlegi jelszavad.');
  const problem = passwordProblem(newPassword);
  if (problem) throw new InputError(problem);
  if (newPassword === currentPassword) throw new InputError('Az új jelszó nem lehet ugyanaz, mint a régi.');
  return { currentPassword, newPassword };
}

/** { password }: the account's password, asked again before a destructive step such as deleting the account. */
export function readPasswordConfirmation(body: unknown) {
  if (body === null || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1) {
    throw new InputError(invalidDataMessage);
  }
  const password = readPassword((body as Record<string, unknown>).password);
  if (!password) throw new InputError('Add meg a jelszavad.');
  return password;
}
