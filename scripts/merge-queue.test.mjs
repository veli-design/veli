import assert from 'node:assert/strict';
import test from 'node:test';
import { groupPR, checkPR, checkCandidate } from './merge-queue.mjs';
import { queueValidationEvidence, verifyQueueEvidence } from './release-ci.mjs';

const repository = 'veli-design/veli';
const base = 'a'.repeat(40);
const head = 'b'.repeat(40);
const commit = 'c'.repeat(40);
const tree = 'd'.repeat(40);
const event = {
  action: 'checks_requested',
  merge_group: {
    base_ref: 'refs/heads/main',
    base_sha: base,
    head_ref: 'refs/heads/gh-readonly-queue/main/pr-401-' + base,
    head_sha: commit,
  },
};
const pr = {
  state: 'open',
  number: 401,
  title: 'chore: release packages',
  user: { login: 'github-actions[bot]' },
  head: { ref: 'changeset-release/main', sha: head, repo: { full_name: repository } },
  base: { ref: 'main', repo: { full_name: repository } },
};
const candidate = { commit, tree, parents: [base] };
const env = {
  GITHUB_EVENT_NAME: 'merge_group',
  GITHUB_REPOSITORY: repository,
  GITHUB_SHA: commit,
  GITHUB_RUN_ID: '123',
  GITHUB_RUN_ATTEMPT: '2',
};

test('single squash queue verifies main, nominated PR, exact base and tree', () => {
  assert.equal(groupPR(event, commit), 401);
  checkPR(pr, repository, 401);
  checkCandidate(event.merge_group, candidate, tree);
  for (const field of ['base_ref', 'base_sha', 'head_ref', 'head_sha']) {
    assert.throws(() =>
      groupPR({ ...event, merge_group: { ...event.merge_group, [field]: 'wrong' } }, commit),
    );
  }
  assert.throws(() => groupPR(event, head));
  assert.throws(() => checkPR({ ...pr, title: 'invalid title' }, repository, 401));
  assert.throws(() =>
    checkCandidate(event.merge_group, { ...candidate, parents: [base, head] }, tree),
  );
  assert.throws(() => checkCandidate(event.merge_group, candidate, head));
  assert.throws(() => checkCandidate(event.merge_group, { ...candidate, parents: [head] }, tree));
});

test('queue receipt accepts only authenticated release PR and exact successful squash commit', () => {
  const evidence = queueValidationEvidence(event, env, candidate, pr);
  const context = {
    repository,
    pr: { ...pr, merged: true, merge_commit_sha: commit },
    commit: { sha: commit, tree: { sha: tree }, parents: [{ sha: base }] },
    run: {
      event: 'merge_group',
      status: 'completed',
      conclusion: 'success',
      workflow_id: 42,
      path: '.github/workflows/ci.yml',
      head_repository: { full_name: repository },
      head_sha: commit,
      head_branch: 'gh-readonly-queue/main/pr-401-' + base,
      actor: { login: 'reviewer' },
      id: 123,
      run_attempt: 2,
    },
    workflowId: 42,
  };
  assert.ok(verifyQueueEvidence(evidence, context));
  assert.throws(() =>
    queueValidationEvidence(event, env, candidate, { ...pr, user: { login: 'contributor' } }),
  );
  assert.throws(() =>
    queueValidationEvidence(event, env, candidate, {
      ...pr,
      head: { ...pr.head, repo: { full_name: 'fork/veli' } },
    }),
  );
  for (const [field, value] of Object.entries({
    schema: 1,
    pr: 402,
    head: base,
    base: head,
    candidate: head,
    tree: base,
    run: 124,
    attempt: 1,
  })) {
    assert.throws(() => verifyQueueEvidence({ ...evidence, [field]: value }, context));
  }
  for (const patch of [
    { event: 'push' },
    { conclusion: 'failure' },
    { status: 'in_progress' },
    { workflow_id: 99 },
    { head_sha: head },
    { head_branch: 'gh-readonly-queue/main/pr-402-' + base },
    { head_repository: { full_name: 'fork/veli' } },
  ]) {
    assert.throws(() =>
      verifyQueueEvidence(evidence, { ...context, run: { ...context.run, ...patch } }),
    );
  }
  assert.throws(() =>
    verifyQueueEvidence(evidence, {
      ...context,
      commit: { ...context.commit, parents: [{ sha: head }] },
    }),
  );
});
