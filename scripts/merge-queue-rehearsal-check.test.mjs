import assert from 'node:assert/strict';
import test from 'node:test';
import { requireRehearsalChecks } from './merge-queue-rehearsal-check.mjs';
const jobs = () => ({
  ...Object.fromEntries(
    [
      'build',
      'candidate',
      'next-15',
      'next-16',
      'block-browser',
      'packaged-sites',
      'cold-reload',
    ].map((key) => [key, { result: 'success' }]),
  ),
  changes: {
    result: 'success',
    outputs: {
      rehearsal: 'true',
      release: 'false',
      candidate: 'true',
      next: 'true',
      blocks: 'true',
      sites: 'true',
      cold: 'true',
    },
  },
});
test('rehearsal requires all selected exhaustive checks without production authority', () => {
  requireRehearsalChecks(jobs());
  const skipped = jobs();
  skipped['block-browser'].result = 'skipped';
  assert.throws(() => requireRehearsalChecks(skipped));
  const omitted = jobs();
  omitted.changes.outputs.blocks = 'false';
  omitted['block-browser'].result = 'skipped';
  assert.throws(() => requireRehearsalChecks(omitted));
  const production = jobs();
  production.changes.outputs.release = 'true';
  assert.throws(() => requireRehearsalChecks(production));
});
