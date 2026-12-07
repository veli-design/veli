import assert from 'node:assert/strict';
import test from 'node:test';
import { groupPR, checkPR, checkTree, isRehearsalPR } from './merge-queue-pilot.mjs';
import { approvedReleaseEvent } from './release-ci.mjs';
const repo = 'veli-design/veli',
  a = 'a'.repeat(40),
  b = 'b'.repeat(40);
const group = {
  action: 'checks_requested',
  merge_group: {
    head_ref: 'refs/heads/gh-readonly-queue/merge-queue-pilot/pr-12-' + a,
    base_ref: 'refs/heads/merge-queue-pilot',
    head_sha: a,
    base_sha: b,
  },
};
const pr = {
  number: 12,
  state: 'open',
  title: 'docs: test queue',
  base: { repo: { full_name: repo }, ref: 'merge-queue-pilot' },
  head: { repo: { full_name: repo }, ref: 'queue-smoke/a', sha: b },
};
test('pilot identifies and validates a single known-source candidate', () => {
  assert.equal(groupPR(group, a), '12');
  checkPR(pr, repo, '12');
  checkTree(a, a);
});
test('unsupported group identities and stale checkouts fail closed', () => {
  assert.throws(() => groupPR(group, b));
  for (const field of ['head_ref', 'base_ref', 'head_sha', 'base_sha'])
    assert.throws(() =>
      groupPR({ ...group, merge_group: { ...group.merge_group, [field]: 'main' } }, a),
    );
});
test('foreign, invalid, closed, release, or non-pilot PRs are rejected', () => {
  for (const patch of [
    { title: 'bad' },
    { number: 3 },
    { state: 'closed' },
    { base: { ...pr.base, ref: 'main' } },
    { head: { ...pr.head, ref: 'changeset-release/main' } },
    { head: { ...pr.head, repo: { full_name: 'other/veli' } } },
  ])
    assert.throws(() => checkPR({ ...pr, ...patch }, repo, '12'));
});
test('unknown or mismatching trees cannot pass', () => {
  assert.throws(() => checkTree(a, b));
  assert.throws(() => checkTree('', ''));
});
test('queue check is not release evidence even for github-actions bot', () => {
  assert.equal(approvedReleaseEvent(group, repo, 'github-actions[bot]'), false);
});

test('isolated rehearsal selection cannot classify production PRs or fork heads', () => {
  const candidate = { ...pr, head: { ...pr.head, ref: 'queue-smoke/versioned-release-rehearsal' } };
  assert.equal(isRehearsalPR(candidate, repo), true);
  assert.equal(
    approvedReleaseEvent({ pull_request: candidate }, repo, 'github-actions[bot]'),
    false,
  );
  assert.equal(isRehearsalPR(pr, repo), false);
  assert.equal(isRehearsalPR({ ...candidate, base: { ...pr.base, ref: 'main' } }, repo), false);
  assert.equal(
    isRehearsalPR(
      { ...candidate, head: { ...candidate.head, repo: { full_name: 'fork/veli' } } },
      repo,
    ),
    false,
  );
  assert.equal(isRehearsalPR(candidate, 'fork/veli'), false);
});
