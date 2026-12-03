# Native merge queue pilot

This branch is for a disposable target named `merge-queue-pilot`, **not** an
instruction to enforce a queue on `main`. No package publication, release
receipt, or deployment is part of this experiment.

## Trial

1. Have the workflows reviewed, then provision the pilot target at this
   reviewed commit. Verify GitHub registers both job names on a harmless PR
   targeting the pilot. If GitHub requires workflow registration on the
   default branch, stop and submit that changeset through normal review.
2. Configure a separate repository ruleset targeting only
   `refs/heads/merge-queue-pilot`. Preserve one independent approval, dismissal
   after a contributor push, resolved conversations and the two Actions-sourced
   required checks: `Conventional PR Title` and `Published-package block consumer`.
   Use squash, build concurrency 1, minimum/maximum merge size 1, and only
   non-failing entries. Do not require manual updates to the pilot branch as
   well as queue integration. Derive the timeout from recent CI timings plus
   headroom. Do not change the existing production rules or grant bypass.
3. Use two independent, trusted, same-repository docs-only PRs from
   `queue-smoke/*`. Approve both before either lands. **Enqueue them one at a
   time** (even a maximum merge size of one does not guarantee single-PR
   build trees). After A merges, enqueue B without updating its branch.
   Record its unchanged head, retained approval, queue SHA, base SHA and both
   check conclusions. Verify the merged content. Confirm no release artifact,
   publish or deploy was triggered. Retest with a conflicting change and an
   invalid title; neither should merge. A real contributor push should still
   dismiss the previous approval.
4. An unrecognised group ref format or lookup/checkout mismatch intentionally
   fails: inspect the event before adjusting the parser. The reference merely
   locates a candidate: the open PR, source and target repository, pilot refs,
   immutable source SHA and independently reconstructed integration tree must
   also match. The current title is checked rather than the queue commit title.
   Remove the pilot ruleset and pilot refs after the trial; production remains
   unaffected.

## Before production

A normal queue still runs CI on the combined tree. It saves manual update and
review churn, not all runner time. Compare runner minutes, elapsed queue time
and approval churn against the old flow before widening concurrency.

Do not enable the queue on `main` with this prototype. It admits only pilot
content. Veli authenticates a Changesets PR run by the GitHub Actions bot,
then verifies its base, head, two-parent candidate and tree against the actual
squash before publishing. A queue event or a previously green run on a different
base is not release evidence. Before promoting, design and rehearse the release
path with production-equivalent, non-publishing fixtures. Prove that a changed
base invalidates previous release evidence, require exhaustive consumer suites
on the final tree, and keep release candidates isolated; alternatively retain
an exact, independently authenticated PR receipt when it demonstrably matches
the queued base and tree. Include mismatched trees, missing evidence, actor,
stale attempts and mixed-group negatives. Do not substitute a skipped job,
ordinary selective suite or administrator bypass for validation.

[GitHub: managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
