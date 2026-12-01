import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceSpring } from '../../src/lib/book-spring.ts';

test('book momentum survives retargeting and converges without overshooting physical endpoints', () => {
  const moving = advanceSpring({ position: 0, velocity: 0 }, 1, 0.08);
  assert(moving.velocity > 0);
  const reversed = advanceSpring(moving, 0, 0.001);
  assert(
    reversed.position > moving.position,
    'retargeting lost incoming momentum',
  );
  assert(reversed.velocity > 0);
  let state = reversed;
  for (let i = 0; i < 60; i++) {
    state = advanceSpring(state, 0, 1 / 60);
    assert(state.position >= 0 && state.position <= 1);
  }
  assert.deepEqual(state, { position: 0, velocity: 0 });
});

test('spring position does not depend on display refresh rate', () => {
  let sixty = { position: 0, velocity: 0 },
    oneTwenty = { ...sixty };
  for (let i = 0; i < 12; i++) sixty = advanceSpring(sixty, 1, 1 / 60);
  for (let i = 0; i < 24; i++) oneTwenty = advanceSpring(oneTwenty, 1, 1 / 120);
  assert(Math.abs(sixty.position - oneTwenty.position) < 1e-10);
  assert(Math.abs(sixty.velocity - oneTwenty.velocity) < 1e-10);
});
