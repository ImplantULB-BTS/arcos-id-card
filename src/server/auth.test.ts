import assert from 'node:assert/strict';
import test from 'node:test';
import { signSessionToken, verifySessionToken } from './auth.ts';

test('signSessionToken and verifySessionToken verify valid tokens and reject tampered tokens', () => {
  const token = signSessionToken('hr@arcosskill.com');
  const payload = verifySessionToken(token);

  assert.ok(payload);
  assert.equal(payload.email, 'hr@arcosskill.com');

  const tampered = `${token.slice(0, -4)}AAAA`;
  assert.equal(verifySessionToken(tampered), null);
  assert.equal(verifySessionToken('invalid.token.parts'), null);
});
