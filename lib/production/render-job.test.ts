import assert from 'node:assert/strict';
import test from 'node:test';
import { renderIdempotencyKey } from './render-job';

test('builds stable render idempotency keys from item revision and avatar', () => {
  assert.equal(renderIdempotencyKey({ id: 'launch-d01-v02', revision: 1, avatarId: 'avatar-a' }), 'launch-d01-v02:rev-1:avatar-a');
  assert.equal(renderIdempotencyKey({ id: 'launch-d01-v02', revision: 2, avatarId: 'avatar-a' }), 'launch-d01-v02:rev-2:avatar-a');
});
