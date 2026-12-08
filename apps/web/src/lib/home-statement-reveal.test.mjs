import assert from 'node:assert/strict';
import test from 'node:test';
import {
  statementRevealProgress,
  statementCharacterFrame,
  statementIconFrame,
} from '../scripts/home-statement-reveal.js';

test('statement reveal scrubs linearly through a responsive scroll range', () => {
  for (const [height, viewport] of [
    [300, 900],
    [420, 812],
  ]) {
    const start = viewport * 0.9;
    const distance = viewport * 0.35 + Math.min(height, viewport * 0.7);
    assert.equal(statementRevealProgress(start, height, viewport), 0);
    assert.equal(statementRevealProgress(start - distance / 2, height, viewport), 0.5);
    assert.equal(statementRevealProgress(start - distance, height, viewport), 1);
  }
});

test('characters brighten on a fixed baseline as scroll advances', () => {
  assert.deepEqual(statementCharacterFrame(0), { opacity: 0.28 });
  assert.deepEqual(statementCharacterFrame(1), { opacity: 1 });
  assert.ok(statementCharacterFrame(0.4).opacity < statementCharacterFrame(0.7).opacity);
});

test('grey icon placeholders transition to colour with a spring and settle at full size', () => {
  assert.deepEqual(statementIconFrame(0), { opacity: 0.28, grayscale: 1, scale: 1 });
  assert.ok(statementIconFrame(0.25).grayscale < 1);
  assert.ok(statementIconFrame(0.65).scale > 1);
  assert.deepEqual(statementIconFrame(1), { opacity: 1, grayscale: 0, scale: 1 });
});
