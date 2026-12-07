// Read-only pilot validation, never writes a publication receipt.
import assert from 'node:assert/strict';
import { aggregate } from './consumer-ci.mjs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function requireRehearsalChecks(jobs) {
  assert.equal(jobs.changes.outputs.rehearsal, 'true');
  assert.equal(jobs.changes.outputs.release, 'false');
  for (const key of ['candidate', 'next', 'blocks', 'sites', 'cold'])
    assert.equal(jobs.changes.outputs[key], 'true', `Rehearsal selection ${key} must be enabled`);
  aggregate(jobs.changes.outputs, jobs);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  requireRehearsalChecks(JSON.parse(process.env.CONSUMER_JOBS));
  console.log('All isolated rehearsal checks succeeded; no production publication receipt issued.');
}
