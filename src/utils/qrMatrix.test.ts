import assert from 'node:assert/strict';
import test from 'node:test';
import { generateVerificationMatrix } from './qrMatrix.ts';

test('generateVerificationMatrix produces deterministic 21x21 matrix with finder patterns', () => {
  const m1 = generateVerificationMatrix('ARCOS|ARC-1001|VND-204');
  const m2 = generateVerificationMatrix('ARCOS|ARC-1001|VND-204');
  const m3 = generateVerificationMatrix('ARCOS|ARC-1002|VND-318');

  assert.equal(m1.length, 21);
  assert.equal(m1[0].length, 21);

  // Top-left finder pattern center (2..4, 2..4) must be solid dark
  assert.equal(m1[3][3], true);
  // Top-left finder separator (row 7, col 0..7) must be light
  assert.equal(m1[7][0], false);

  // Same input produces identical matrix
  assert.deepEqual(m1, m2);

  // Different employee payload produces distinct matrix
  assert.notDeepEqual(m1, m3);
});
