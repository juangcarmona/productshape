// Each title starts with the artifact the test checks. refunds.test.citations.yml pins its version.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestRefund } from '../src/refunds.mjs';

const deliveredOn = '2026-03-01';

test('SB-REFUND-001: a request on March 31 for a March 1 delivery is accepted', () => {
  assert.equal(requestRefund({ deliveredOn, requestedOn: '2026-03-31' }).accepted, true);
});

test('SB-REFUND-002: a request on April 1 is rejected and says the window has closed', () => {
  assert.deepEqual(requestRefund({ deliveredOn, requestedOn: '2026-04-01' }), {
    accepted: false,
    reason: 'The refund window has closed',
  });
});

test('FR-REFUND-REQUEST: requests are accepted inside the window and rejected outside it', () => {
  assert.equal(requestRefund({ deliveredOn, requestedOn: '2026-03-10' }).accepted, true);
  assert.equal(requestRefund({ deliveredOn, requestedOn: '2026-05-01' }).accepted, false);
  assert.equal(requestRefund({ deliveredOn, requestedOn: '2026-02-28' }).accepted, false);
});
