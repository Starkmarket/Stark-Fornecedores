import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreSeller, isEligible } from '../src/score.ts';

test('platinum com volume alto pontua mais que gold com problemas', () => {
  const a = scoreSeller({ power_seller_status: 'platinum', transactions: { completed: 50000, ratings: { positive: 0.98 } }, metrics: { claims: { rate: 0.005 }, delayed_handling_time: { rate: 0.01 }, cancellations: { rate: 0.002 } } })!;
  const b = scoreSeller({ power_seller_status: 'gold', transactions: { completed: 800, ratings: { positive: 0.93 } }, metrics: { claims: { rate: 0.04 }, delayed_handling_time: { rate: 0.06 }, cancellations: { rate: 0.03 } } })!;
  assert.ok(a.score > b.score);
  assert.ok(isEligible(a));
  assert.ok(!isEligible(b));
});
test('sem reputação retorna null; nota fica entre 0 e 100', () => {
  assert.equal(scoreSeller(null), null);
  const s = scoreSeller({ power_seller_status: null, transactions: { completed: 0, ratings: { positive: 0 } }, metrics: { claims: { rate: 1 }, delayed_handling_time: { rate: 1 }, cancellations: { rate: 1 } } })!;
  assert.ok(s.score >= 0 && s.score <= 100);
});
