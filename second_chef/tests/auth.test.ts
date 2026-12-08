import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAttemptLimiter, createSessionToken, readCookie, readCredentials, readSessionToken, sessionMaxAgeSeconds, sessionSecret,
} from '../app/lib/auth';
import { isCommonPassword, passwordProblem } from '../app/lib/password-rules';

const secret = 'a'.repeat(40);

test('a session token round-trips to its account id', () => {
  const token = createSessionToken(7, secret, 1_000);
  assert.equal(readSessionToken(token, secret, 2_000), 7);
});

test('tampered, foreign or expired tokens are rejected', () => {
  const token = createSessionToken(7, secret, 1_000);
  const [, expires, signature] = token.split('.');
  assert.equal(readSessionToken(`8.${expires}.${signature}`, secret, 2_000), null);
  assert.equal(readSessionToken(token, 'b'.repeat(40), 2_000), null);
  assert.equal(readSessionToken(token, secret, 1_000 + sessionMaxAgeSeconds * 1000), null);
  assert.equal(readSessionToken('garbage', secret), null);
  assert.equal(readSessionToken(undefined, secret), null);
});

test('a short SESSION_SECRET is refused, a missing one falls back to a random secret', () => {
  assert.throws(() => sessionSecret({ SESSION_SECRET: 'short' }));
  const fallback = sessionSecret({});
  assert.ok(fallback.length >= 32);
  assert.equal(sessionSecret({}), fallback);
});

test('cookies are read by exact name', () => {
  assert.equal(readCookie('a=1; sc_session=abc.1.x; b=2', 'sc_session'), 'abc.1.x');
  assert.equal(readCookie('xsc_session=1', 'sc_session'), undefined);
  assert.equal(readCookie(undefined, 'sc_session'), undefined);
});

test('credentials are normalised and registration enforces password rules', () => {
  assert.deepEqual(readCredentials({ email: '  Anna@Example.HU ', password: 'Fuszerkert42' }, 'register'),
    { email: 'anna@example.hu', password: 'Fuszerkert42' });
  assert.throws(() => readCredentials({ email: 'nem-email', password: 'Fuszerkert42' }, 'register'), /e-mail/);
  assert.throws(() => readCredentials({ email: 'a@b.hu', password: 'Rovidke12' }, 'register'), /10 karakter/);
  assert.throws(() => readCredentials({ email: 'a@b.hu', password: 'csakbetukvannak' }, 'register'), /betű és szám/);
  assert.throws(() => readCredentials({ email: 'a@b.hu', password: 'x'.repeat(73) + '1' }, 'register'), /72 bájt/);
  assert.throws(() => readCredentials({ email: 'a@b.hu', password: 'Jelszo12345' }, 'register'), /túl gyakori/);
  assert.throws(() => readCredentials({ email: 'a@b.hu', password: 'Fuszerkert42', extra: 1 }, 'login'));
  assert.equal(readCredentials({ email: 'a@b.hu', password: 'x' }, 'login').password, 'x');
});

test('common and leaked passwords are refused, unusual ones pass', () => {
  for (const common of ['Password123', 'jelszó2025!', 'Budapest1234', 'qwertz12345', '1q2w3e4r5t', 'ab12345678',
    'aaaaaaaaa1', 'SecondChef2027', 'Szeretlek123']) {
    assert.ok(isCommonPassword(common), common);
    assert.match(passwordProblem(common) ?? '', /túl gyakori/, common);
  }
  for (const fine of ['Fuszerkert42', 'paprikas-csirke-7', 'Lassu tuzon 2 ora']) {
    assert.equal(passwordProblem(fine), null, fine);
  }
});

test('the attempt limiter blocks after repeated failures and resets on success', () => {
  const limiter = createAttemptLimiter(2, 1_000);
  limiter.fail('k', 0);
  assert.equal(limiter.blocked('k', 10), false);
  limiter.fail('k', 20);
  assert.equal(limiter.blocked('k', 30), true);
  assert.equal(limiter.blocked('k', 1_500), false);
  limiter.fail('k', 1_600);
  limiter.reset('k');
  assert.equal(limiter.blocked('k', 1_700), false);
});
