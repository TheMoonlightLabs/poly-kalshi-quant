import test from 'node:test';
import assert from 'node:assert';
import { WebhookDedupeGuard } from '../src/dedupe.js';

test('Webhook Dedupe Guard suppresses duplicate payloads within window', () => {
  const guard = new WebhookDedupeGuard({ ttlMs: 5000, maxPositionSizeUsd: 5000 });
  const payload = { signal: 'BUY', ticker: 'KXETHMAXY', position_size_usd: 1000 };

  const first = guard.process(payload);
  assert.strictEqual(first.accepted, true);
  assert.strictEqual(first.status, 'accepted');

  // Immediately resubmit identical payload
  const second = guard.process(payload);
  assert.strictEqual(second.accepted, false);
  assert.strictEqual(second.status, 'duplicate_suppressed');
});

test('Webhook Dedupe Guard rejects orders exceeding risk caps', () => {
  const guard = new WebhookDedupeGuard({ maxPositionSizeUsd: 2500 });
  const oversizedPayload = { signal: 'BUY', ticker: 'KXBTCMAXY', position_size_usd: 10000 };

  const res = guard.process(oversizedPayload);
  assert.strictEqual(res.accepted, false);
  assert.strictEqual(res.status, 'risk_limit_exceeded');
});

test('Webhook Dedupe Guard handles explicit idempotency keys', () => {
  const guard = new WebhookDedupeGuard();
  const payloadA = { action: 'hedge', amount: 50 };
  const payloadB = { action: 'hedge', amount: 50 };

  const resA = guard.process(payloadA, { idempotencyKey: 'tx_req_1001' });
  assert.strictEqual(resA.accepted, true);

  const resB = guard.process(payloadB, { idempotencyKey: 'tx_req_1001' });
  assert.strictEqual(resB.accepted, false);
  assert.strictEqual(resB.status, 'duplicate_suppressed');
});
