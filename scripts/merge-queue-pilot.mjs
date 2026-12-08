// Pilot only. A synthetic queue branch name nominates a PR; it does not prove
// membership. Require the entire queued content to equal that single PR on
// the exact event base. No queue run can issue a publication receipt.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = 'merge-queue-pilot';
const sha = /^[a-f0-9]{40}$/;
export function groupPR({ action, merge_group: group }, checkedOut) {
  assert.equal(action, 'checks_requested');
  assert.equal(group?.base_ref, 'refs/heads/' + base);
  assert.match(group.base_sha, sha);
  assert.match(group.head_sha, sha);
  assert.equal(group.head_sha, checkedOut);
  const match =
    /^refs\/heads\/gh-readonly-queue\/merge-queue-pilot\/pr-([1-9]\d*)-[a-f0-9]{7,64}$/.exec(
      group.head_ref,
    );
  assert.ok(match, 'Unrecognized queue reference; do not assume membership');
  return match[1];
}

export function checkPR(pr, repository, number) {
  assert.equal(pr.state, 'open');
  assert.equal(String(pr.number), number);
  assert.equal(pr.base?.repo?.full_name, repository);
  assert.equal(pr.base?.ref, base);
  assert.equal(pr.head?.repo?.full_name, repository);
  assert.ok(pr.head?.ref?.startsWith('queue-smoke/'), 'Only isolated smoke branches are admitted');
  assert.match(pr.head.sha, sha);
  assert.match(
    pr.title,
    /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: .+$/,
  );
}

// Explicit, pilot-only selection. This never grants production publication authority.
export function isRehearsalPR(pr, repository) {
  return (
    repository === 'veli-design/veli' &&
    pr?.state === 'open' &&
    pr.base?.repo?.full_name === repository &&
    pr.base?.ref === base &&
    pr.head?.repo?.full_name === repository &&
    pr.head?.ref === 'queue-smoke/versioned-release-rehearsal'
  );
}

export function checkTree(expected, actual) {
  assert.match(expected, sha);
  assert.equal(
    actual,
    expected,
    'Combined or stale candidate; pilot admits only one isolated change',
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const repository = process.env.GITHUB_REPOSITORY;
  const outputSelection = process.argv[2] === 'select-rehearsal';
  if (outputSelection && process.env.GITHUB_EVENT_NAME === 'pull_request') {
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `rehearsal=${isRehearsalPR(event.pull_request, repository)}\n`,
    );
    process.exit(0);
  }
  const number = groupPR(event, git('rev-parse', 'HEAD'));
  assert.equal(repository, 'veli-design/veli');
  const api = await fetch(`https://api.github.com/repos/${repository}/pulls/${number}`, {
    headers: { Authorization: 'Bearer ' + process.env.GH_TOKEN },
    signal: AbortSignal.timeout(30000),
  });
  assert.ok(api.ok, 'Cannot verify source pull request');
  const pr = await api.json();
  checkPR(pr, repository, number);
  git('fetch', '--no-tags', 'origin', `refs/pull/${number}/head`);
  assert.equal(git('rev-parse', 'FETCH_HEAD'), pr.head.sha);
  git('merge-base', '--is-ancestor', event.merge_group.base_sha, 'HEAD');
  checkTree(
    git('merge-tree', '--write-tree', event.merge_group.base_sha, pr.head.sha),
    git('rev-parse', 'HEAD^{tree}'),
  );
  if (outputSelection)
    appendFileSync(process.env.GITHUB_OUTPUT, `rehearsal=${isRehearsalPR(pr, repository)}\n`);
}
