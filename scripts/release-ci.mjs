import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { groupPR, verifiedQueuePR } from './merge-queue.mjs';

const sha = /^[a-f0-9]{40}$/;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

// Native workflow approval applies to GITHUB_TOKEN events from the bot. Do not
// identify this privileged coverage boundary by a user-editable PR title/label.
export function isReleasePR(pr, repository) {
  return Boolean(
    repository &&
    pr?.user?.login === 'github-actions[bot]' &&
    pr.head?.repo?.full_name === repository &&
    pr.base?.repo?.full_name === repository &&
    pr.head?.ref === 'changeset-release/main' &&
    pr.base?.ref === 'main',
  );
}

export function approvedReleaseEvent(event, repository, actor) {
  return isReleasePR(event.pull_request, repository) && actor === 'github-actions[bot]';
}

export function requireReleaseChecks(jobs) {
  // Evidence issuance is stricter than the ordinary selective PR aggregate.
  // A future selector regression must not turn an omitted release suite green.
  for (const name of [
    'build',
    'changes',
    'candidate',
    'next-15',
    'next-16',
    'block-browser',
    'packaged-sites',
    'cold-reload',
  ])
    assert.equal(jobs[name]?.result, 'success', `Release check ${name} must succeed`);
  for (const name of ['release', 'candidate', 'next', 'blocks', 'sites', 'cold'])
    assert.equal(jobs.changes.outputs?.[name], 'true', `Release selection ${name} must be enabled`);
}

export function validationEvidence(event, env, candidate) {
  const pr = event.pull_request;
  assert.ok(approvedReleaseEvent(event, env.GITHUB_REPOSITORY, env.GITHUB_ACTOR));
  assert.equal(env.GITHUB_EVENT_NAME, 'pull_request');
  assert.equal(candidate.parents.length, 2, 'Validate the synthetic merge candidate');
  assert.equal(candidate.parents[1], pr.head.sha, 'Candidate must contain the event head');
  for (const value of [candidate.commit, candidate.tree, ...candidate.parents])
    assert.match(value, sha);
  return {
    schema: 1,
    repository: env.GITHUB_REPOSITORY,
    pr: pr.number,
    head: pr.head.sha,
    base: candidate.parents[0],
    candidate: candidate.commit,
    tree: candidate.tree,
    run: Number(env.GITHUB_RUN_ID),
    attempt: Number(env.GITHUB_RUN_ATTEMPT),
  };
}

// The queue issues a receipt only for an authenticated Changesets PR whose
// exact single-PR squash tree has been independently verified against its head.
export function queueValidationEvidence(event, env, candidate, pr) {
  assert.equal(env.GITHUB_EVENT_NAME, 'merge_group');
  assert.equal(candidate.commit, env.GITHUB_SHA);
  assert.equal(groupPR(event, candidate.commit), pr.number);
  assert.ok(isReleasePR(pr, env.GITHUB_REPOSITORY));
  assert.deepEqual(candidate.parents, [event.merge_group.base_sha]);
  for (const value of [candidate.commit, candidate.tree, pr.head.sha, ...candidate.parents])
    assert.match(value, sha);
  return {
    schema: 2,
    repository: env.GITHUB_REPOSITORY,
    pr: pr.number,
    head: pr.head.sha,
    base: candidate.parents[0],
    candidate: candidate.commit,
    tree: candidate.tree,
    run: Number(env.GITHUB_RUN_ID),
    attempt: Number(env.GITHUB_RUN_ATTEMPT),
  };
}

export function verifyQueueEvidence(evidence, { repository, pr, commit, run, workflowId }) {
  assert.ok(isReleasePR(pr, repository), 'Not the authenticated Changesets release PR');
  assert.equal(pr.merged, true);
  assert.equal(pr.merge_commit_sha, commit.sha);
  assert.equal(commit.parents.length, 1);
  assert.equal(run.event, 'merge_group');
  assert.equal(run.status, 'completed');
  assert.equal(run.conclusion, 'success');
  assert.equal(run.workflow_id, workflowId);
  assert.equal(run.path, '.github/workflows/ci.yml');
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(run.head_sha, commit.sha, 'Only the exact tested squash commit is accepted');
  assert.equal(run.head_branch, `gh-readonly-queue/main/pr-${pr.number}-${commit.parents[0].sha}`);
  assert.deepEqual(evidence, {
    schema: 2,
    repository,
    pr: pr.number,
    head: pr.head.sha,
    base: commit.parents[0].sha,
    candidate: commit.sha,
    tree: commit.tree.sha,
    run: run.id,
    attempt: run.run_attempt,
  });
  return true;
}

export function verifyEvidence(evidence, { repository, pr, commit, run, workflowId, candidate }) {
  assert.ok(isReleasePR(pr, repository), 'Not the authenticated Changesets release PR');
  assert.equal(pr.merged, true);
  assert.equal(pr.merge_commit_sha, commit.sha, 'Release must be the actual merged commit');
  assert.equal(run.event, 'pull_request');
  assert.equal(run.status, 'completed');
  assert.equal(run.conclusion, 'success');
  assert.equal(run.workflow_id, workflowId);
  assert.equal(run.path, '.github/workflows/ci.yml');
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(run.head_branch, 'changeset-release/main');
  assert.equal(run.actor?.login, 'github-actions[bot]');
  assert.equal(run.head_sha, pr.head.sha);
  assert.deepEqual(
    evidence,
    {
      schema: 1,
      repository,
      pr: pr.number,
      head: pr.head.sha,
      base: commit.parents[0]?.sha,
      candidate: candidate.sha,
      tree: commit.tree.sha,
      run: run.id,
      attempt: run.run_attempt,
    },
    'Validation does not match this merged tree, base, head, run and attempt',
  );
  assert.equal(candidate.tree.sha, commit.tree.sha);
  assert.deepEqual(
    candidate.parents.map((parent) => parent.sha),
    [evidence.base, evidence.head],
  );
  return true;
}

export function githubAPI(env = process.env) {
  assert.ok(env.GITHUB_TOKEN, 'GITHUB_TOKEN is required for release validation');
  const root = `https://api.github.com/repos/${env.GITHUB_REPOSITORY}`;
  return async (path, binary = false) => {
    const response = await fetch(`${root}${path}`, {
      signal: AbortSignal.timeout(30_000),
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    assert.ok(response.ok, `GitHub ${path}: HTTP ${response.status}`);
    return binary ? Buffer.from(await response.arrayBuffer()) : response.json();
  };
}

async function pages(api, path, key) {
  const result = [];
  for (let page = 1; page <= 20; page++) {
    const body = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`);
    const items = key ? body[key] : body;
    assert.ok(Array.isArray(items));
    result.push(...items);
    if (items.length < 100) return result;
  }
  throw new Error('Pagination limit reached; refusing incomplete release evidence');
}

// A queue run is normally triggered by a human enqueuer. Preserve native bot
// provenance using the latest PR CI run for the exact release head instead.
export async function requireBotReleaseHead(api, repository, pr, workflowId) {
  assert.ok(isReleasePR(pr, repository));
  const runs = await pages(
    api,
    `/actions/workflows/${workflowId}/runs?event=pull_request&head_sha=${pr.head.sha}`,
    'workflow_runs',
  );
  const run = runs.sort((a, b) => b.id - a.id)[0];
  assert.ok(run, 'No PR CI provenance for release head');
  assert.equal(run.workflow_id, workflowId);
  assert.equal(run.path, '.github/workflows/ci.yml');
  assert.equal(run.event, 'pull_request');
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(run.head_branch, pr.head.ref);
  assert.equal(run.head_sha, pr.head.sha);
  assert.equal(
    run.actor?.login,
    'github-actions[bot]',
    'Release head must originate from bot PR CI',
  );
  assert.equal(run.status, 'completed');
  assert.equal(run.conclusion, 'success');
}

export async function requireQueuedReleaseHead(pr, env = process.env) {
  const api = githubAPI({ ...env, GITHUB_TOKEN: env.GH_TOKEN });
  const workflow = await api('/actions/workflows/ci.yml');
  await requireBotReleaseHead(api, env.GITHUB_REPOSITORY, pr, workflow.id);
}

export async function mergedRelease(api, repository, commit) {
  const associated = await pages(api, `/commits/${commit}/pulls`);
  const releases = associated.filter(
    (pr) => isReleasePR(pr, repository) && pr.merged_at && pr.merge_commit_sha === commit,
  );
  assert.ok(releases.length <= 1, 'Ambiguous merged release PR');
  return releases.length ? api(`/pulls/${releases[0].number}`) : null;
}

export async function releaseMode(pending, api, env) {
  if (pending) return 'none';
  return (await mergedRelease(api, env.GITHUB_REPOSITORY, env.GITHUB_SHA)) ? 'publish' : 'none';
}

// This runs before installing dependencies or invoking any publication command.
// Evidence is JSON data, never an executable artifact or build-output cache.
export async function verifyPublication(api, env, readEvidence, wait = delay) {
  const commit = await api(`/git/commits/${env.GITHUB_SHA}`);
  assert.equal(git('rev-parse', 'HEAD'), env.GITHUB_SHA);
  assert.equal(git('rev-parse', 'HEAD^{tree}'), commit.tree.sha);
  const pr = await mergedRelease(api, env.GITHUB_REPOSITORY, env.GITHUB_SHA);
  assert.ok(pr, 'Publication requires a merged Changesets release PR');
  const workflow = await api('/actions/workflows/ci.yml');
  const queuePath = `/actions/workflows/${workflow.id}/runs?event=merge_group&head_sha=${commit.sha}`;
  let queueRuns = await pages(api, queuePath, 'workflow_runs');
  // The final required job has uploaded the receipt before merge; the workflow
  // status may briefly lag behind that check. Wait boundedly, never accept pending CI.
  for (
    let attempt = 0;
    attempt < 12 && queueRuns.some((run) => run.status !== 'completed');
    attempt++
  ) {
    await wait(5000);
    queueRuns = await pages(api, queuePath, 'workflow_runs');
  }
  if (queueRuns.length) await requireBotReleaseHead(api, env.GITHUB_REPOSITORY, pr, workflow.id);
  for (const run of queueRuns) {
    if (run.status !== 'completed' || run.conclusion !== 'success') continue;
    const artifacts = await pages(api, `/actions/runs/${run.id}/artifacts`, 'artifacts');
    const artifact = artifacts.find(
      (item) => item.name === `release-validation-${run.run_attempt}` && !item.expired,
    );
    if (!artifact) continue;
    const evidence = await readEvidence(artifact);
    verifyQueueEvidence(evidence, {
      repository: env.GITHUB_REPOSITORY,
      pr,
      commit,
      run,
      workflowId: workflow.id,
    });
    console.log(`Release PR #${pr.number}: validated queue commit ${commit.sha} in run ${run.id}`);
    return;
  }
  assert.equal(
    queueRuns.length,
    0,
    'Queue validation missing for the merged commit. Publication blocked.',
  );
  const runs = await pages(
    api,
    `/actions/workflows/${workflow.id}/runs?event=pull_request&head_sha=${pr.head.sha}&status=success`,
    'workflow_runs',
  );
  for (const run of runs) {
    const artifacts = await pages(api, `/actions/runs/${run.id}/artifacts`, 'artifacts');
    const artifact = artifacts.find(
      (item) => item.name === `release-validation-${run.run_attempt}` && !item.expired,
    );
    if (!artifact) continue;
    // A mismatched older successful candidate may coexist with the current one.
    const evidence = await readEvidence(artifact);
    if (evidence.tree !== commit.tree.sha || evidence.base !== commit.parents[0]?.sha) continue;
    assert.match(evidence.candidate, sha);
    const candidate = await api(`/git/commits/${evidence.candidate}`);
    verifyEvidence(evidence, {
      repository: env.GITHUB_REPOSITORY,
      pr,
      commit,
      run,
      workflowId: workflow.id,
      candidate,
    });
    console.log(
      `Release PR #${pr.number}: validated tree ${commit.tree.sha} in run ${run.id}, attempt ${run.run_attempt}`,
    );
    return;
  }
  throw new Error(
    'No successful approved release validation matches the merged tree and base. Publication blocked.',
  );
}

async function readArtifact(api, artifact) {
  assert.ok(artifact.size_in_bytes < 1024 * 1024, 'Unexpected release evidence size');
  const directory = mkdtempSync(join(tmpdir(), 'veli-release-evidence-'));
  try {
    const archive = join(directory, 'evidence.zip');
    writeFileSync(archive, await api(`/actions/artifacts/${artifact.id}/zip`, true));
    return JSON.parse(
      execFileSync('unzip', ['-p', archive, 'release-validation.json'], {
        encoding: 'utf8',
        maxBuffer: 64 * 1024,
      }),
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export async function verifyCurrentPublication(env = process.env) {
  const api = githubAPI(env);
  await verifyPublication(api, env, (artifact) => readArtifact(api, artifact));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, target] = process.argv.slice(2);
  if (command === 'stamp') {
    requireReleaseChecks(JSON.parse(process.env.CONSUMER_JOBS));
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const commit = git('rev-parse', 'HEAD');
    assert.equal(commit, process.env.GITHUB_SHA);
    const candidate = {
      commit,
      tree: git('rev-parse', 'HEAD^{tree}'),
      // Log/rev-list hide parents at checkout's depth-one shallow boundary.
      // The raw commit object retains the real merge parents.
      parents: [...git('cat-file', '-p', 'HEAD').matchAll(/^parent ([a-f0-9]{40})$/gm)].map(
        (match) => match[1],
      ),
    };
    let evidence;
    if (process.env.GITHUB_EVENT_NAME === 'merge_group') {
      const pr = await verifiedQueuePR(event);
      await requireQueuedReleaseHead(pr);
      evidence = queueValidationEvidence(event, process.env, candidate, pr);
    } else evidence = validationEvidence(event, process.env, candidate);
    writeFileSync(target, JSON.stringify(evidence, null, 2) + '\n');
  } else if (command === 'plan') {
    const pending = readdirSync('.changeset').some(
      (name) => name.endsWith('.md') && name !== 'README.md',
    );
    const api = githubAPI();
    const mode = await releaseMode(pending, api, process.env);
    appendFileSync(process.env.GITHUB_OUTPUT, `mode=${mode}\n`);
    console.log(`Release mode: ${mode}`);
  } else if (command === 'verify') {
    await verifyCurrentPublication();
  } else throw new Error('Expected stamp, plan or verify');
}
