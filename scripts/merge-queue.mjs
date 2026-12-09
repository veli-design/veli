import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = /^[a-f0-9]{40}$/;
const title =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: .+$/;
export const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

export function groupPR(event, checkedOut) {
  const group = event.merge_group;
  assert.equal(event.action, 'checks_requested');
  assert.equal(group?.base_ref, 'refs/heads/main');
  assert.match(group.base_sha, sha);
  assert.match(group.head_sha, sha);
  assert.equal(group.head_sha, checkedOut);
  const match = /^refs\/heads\/gh-readonly-queue\/main\/pr-([1-9]\d*)-([a-f0-9]{40})$/.exec(
    group.head_ref,
  );
  assert.ok(match, 'Unrecognized queue ref');
  assert.equal(match[2], group.base_sha, 'Queue ref does not identify the event base');
  return Number(match[1]);
}

export function checkPR(pr, repository, number) {
  assert.equal(pr.state, 'open');
  assert.equal(pr.number, number);
  assert.equal(pr.base?.repo?.full_name, repository);
  assert.equal(pr.base?.ref, 'main');
  assert.match(pr.head?.sha, sha);
  assert.match(pr.title, title);
}

export function checkCandidate(group, candidate, expectedTree) {
  assert.equal(candidate.commit, group.head_sha);
  assert.deepEqual(candidate.parents, [group.base_sha], 'Only single-PR squash queues supported');
  assert.match(candidate.tree, sha);
  assert.match(expectedTree, sha);
  assert.equal(candidate.tree, expectedTree, 'Queued tree differs from the nominated PR');
}

export async function verifiedQueuePR(event, env = process.env) {
  assert.equal(env.GITHUB_EVENT_NAME, 'merge_group');
  const number = groupPR(event, git('rev-parse', 'HEAD'));
  assert.equal(event.merge_group.head_sha, env.GITHUB_SHA);
  const repository = env.GITHUB_REPOSITORY;
  assert.equal(repository, 'veli-design/veli');
  const response = await fetch(`https://api.github.com/repos/${repository}/pulls/${number}`, {
    headers: { Authorization: 'Bearer ' + env.GH_TOKEN },
    signal: AbortSignal.timeout(30_000),
  });
  assert.ok(response.ok, 'Cannot verify queued pull request');
  const pr = await response.json();
  checkPR(pr, repository, number);
  git('fetch', '--no-tags', 'origin', `refs/pull/${number}/head`);
  assert.equal(git('rev-parse', 'FETCH_HEAD'), pr.head.sha);
  checkCandidate(
    event.merge_group,
    {
      commit: git('rev-parse', 'HEAD'),
      tree: git('rev-parse', 'HEAD^{tree}'),
      parents: [...git('cat-file', '-p', 'HEAD').matchAll(/^parent ([a-f0-9]{40})$/gm)].map(
        (match) => match[1],
      ),
    },
    git('merge-tree', '--write-tree', event.merge_group.base_sha, pr.head.sha),
  );
  return pr;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const pr = await verifiedQueuePR(event);
  if (process.argv[2] === 'select') {
    appendFileSync(process.env.GITHUB_OUTPUT, `pr=${pr.number}\n`);
  }
}
