import test from 'node:test';
import assert from 'node:assert/strict';
import { trackHand } from '../src/hand-pose.mjs';

function landmarks(gap) {
  const hand = Array.from({ length: 21 }, () => ({ x: 0.2, y: 0.5 }));
  hand[9].x += 0.5;
  hand[4].x += gap;
  return hand;
}

test('uma pinça fecha, mantém entre os limiares, abre e desaparece sem rastreamento', () => {
  const closed = trackHand(null, landmarks(0.1), 100);
  assert.equal(closed.pinched, true);
  assert.equal(closed.point.x, 0.8);
  const kept = trackHand(closed, landmarks(0.17), 150);
  assert.equal(kept.pinched, true);
  const opened = trackHand(kept, landmarks(0.25), 200);
  assert.equal(opened.pinched, false);
  assert.equal(trackHand(null, landmarks(0.17), 200).pinched, false);
  assert.equal(trackHand(opened, null, 350), opened);
  assert.equal(trackHand(opened, null, 391), null);
});
