import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  customerInput,
  posting,
  positivePaise,
  requestKey,
  reversal,
  maxPaise,
  ledgerQuery,
} from '@udhaar/contracts';
import { nextBalance } from './posting.service.js';

test('canonical Indian phone and optional customer fields', () => {
  for (const phone of ['09876543210', '+91 98765-43210', '9876543210']) {
    assert.equal(customerInput.parse({ name: ' A ', phone }).phone, '+919876543210');
  }
  for (const phone of ['abc9876543210', '123', '++919876543210'])
    assert.throws(() => customerInput.parse({ name: 'A', phone }));
});
test('exact bigint and decimal precision', () => {
  for (const bad of ['0', 0, 15, '01', '-3', '0.1', '12.345', '1e4', '9223372036854775808', 'NaN', ''])
    assert.throws(() => positivePaise.parse(bad));
  assert.equal(positivePaise.parse(String(maxPaise)), String(maxPaise));
  assert.equal(nextBalance(9007199254740993n, -1n), 9007199254740992n);
  assert.throws(() => nextBalance(maxPaise, 1n), /OVERFLOW/);
  assert.throws(() => nextBalance(1n, -2n), /INSUFFICIENT/);
  assert.throws(() => nextBalance(-1n, 10n), /RECONCILIATION/);
});
test('reject illegal dates, fields, keys, ranges and blank reasons', () => {
  const base = { type: 'PAYMENT', amountPaise: '1' };
  for (const bad of [
    { dueDate: '2025-03-02' },
    { type: 'CREDIT', dueDate: '2025-02-29' },
    { type: 'REVERSAL' },
    { createdBy: 'someone' },
    { occurredAt: '2999-01-01T00:00:00Z' },
  ]) {
    assert.throws(() => posting.parse({ ...base, ...bad }));
  }
  assert.throws(() => requestKey.parse('spaces inside'));
  assert.throws(() => reversal.parse({ reason: '  ' }));
  assert.throws(() => ledgerQuery.parse({ from: '2025-01-02', to: '2025-01-01' }));
});
