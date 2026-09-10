import assert from 'node:assert/strict';
import test from 'node:test';
import { renderIdempotencyKey, validateRenderCostContract } from './render-job';

test('builds stable render idempotency keys from item revision and avatar', () => {
  assert.equal(renderIdempotencyKey({ id: 'launch-d01-v02', revision: 1, avatarId: 'avatar-a' }), 'launch-d01-v02:rev-1:avatar-a');
  assert.equal(renderIdempotencyKey({ id: 'launch-d01-v02', revision: 2, avatarId: 'avatar-a' }), 'launch-d01-v02:rev-2:avatar-a');
});


test('validates render cost contract fields', () => {
  assert.deepEqual(
    validateRenderCostContract({
      itemId: 'launch-d01-v02',
      revision: 1,
      scriptPath: 'producao/roteiros/launch-d01-v02.json',
      heygenVideoId: 'video-1',
      status: 'submitted',
      submittedAt: '2026-09-10T00:00:00.000Z',
      idempotencyKey: 'launch-d01-v02:rev-1:avatar-a',
      costGate: 'paid_render_after_preflight',
    }),
    [],
  );
});


test('rejects render jobs without cost contract fields', () => {
  const errors = validateRenderCostContract({
    itemId: 'launch-d01-v02',
    revision: 1,
    scriptPath: 'producao/roteiros/launch-d01-v02.json',
    heygenVideoId: 'video-1',
    status: 'submitted',
    submittedAt: '2026-09-10T00:00:00.000Z',
    idempotencyKey: 'launch-d01-v02:avatar-a',
    costGate: 'manual' as never,
  });

  assert.equal(errors.length, 2);
});
