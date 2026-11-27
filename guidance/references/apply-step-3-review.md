---
{}
---
# Apply Step 3: Independent Review

Before any Opt work, complete ordinary goals and Required Corrections, run the required tests, then commit the implementation to be reviewed. For every reviewKind, give the fresh Reviewer changeName, the actual checkout's absolute projectRoot, reviewKind and any selected non-conflicting quality dimensions. Full-change covers the whole Change. For partial, name the selected goals; for incremental, identify the selected cumulative Opt work; for supplemental, identify the baseline defect whose repair is to be reviewed. Use an existing identifier or a brief behavior description that distinguishes the assignment from other work at the same HEAD. Let the Reviewer independently trace its effects. Never send the guarantee list to the Reviewer. Do not pass reviewId, scope, changeDir or a target commit. The Reviewer derives changeDir and commit from its checkout, reads baseCommit from .apply-isolation.json, and independently reviews committed HEAD. Each delegated full-change dimension covers the whole cumulative Change; dimensions may be reviewed in parallel when assignments do not conflict. Pi Reviewers run in the background so environment extensions are available.

For every reviewKind, launch the Reviewer with its execution working directory set to the actual checkout, independently of the projectRoot in the assignment. Do not use projectRoot to redirect a Reviewer already launched in a different checkout. For each Review, the main Agent captures the intended commit from the actual checkout's HEAD before delegating. Before recording an opinion, recheck HEAD in that checkout and require every opinion to match the intended commit. A mismatched opinion is invalid even if all opinions agree with each other. If the intended HEAD moved, run the required tests and obtain all required opinions for the newly intended commit.

If a required opinion is missing or invalid, do not count it as PASS or FAIL. Follow the reported error: for a wrong checkout, resend the assignment with the correct projectRoot; if HEAD changed during review, wait until the intended changes are committed and request fresh opinions for that commit. Do not combine opinions from different commits.

Complete the guarantee check in Implementation Discipline before delegating. Identify the reviewed commit alongside its guarantee list in the conversation before dispatch.

For formal Review, consolidate only opinions from the same delegated kind and reviewed commit. Once all required dimensions have returned valid opinions, record one opinion with that kind, a concise summary and merged findings. Use `reviewKind: full-change` for a full-change assignment; preserve `incremental` or `supplemental` for those assignments. Record PASS only if all dimensions passed; otherwise record FAIL. Use the schema in .xirang/references/xirang-quality-cli.md.

## QUESTION gate

Before corrections, Opt or Seal, reconcile the round's QUESTION findings, whether the opinion is live or recorded. If a formal Review may exist and you do not have its complete findings in context (including on resume), read `xirang quality status "<name>" --history --json`. The summary does not report findings. Use the Review history, confirmed rulings and the revised artifacts with current coverage for any applicable bound Records to establish which questions have been resolved. Do not drop an unresolved question because a later opinion exists. If a required ruling or its application is not established, stop the dependent action until resolved; reuse established rulings rather than asking again.

Take all outstanding QUESTION findings from the review round to the user together, before corrections, Opt or Seal. This also applies to a valid partial advisory opinion. Explain each reading, its consequence and your recommendation; do not settle one yourself. Apply the round's confirmed rulings together under Step 1 as one design revision; assess targeted eligibility on their combined scope. When it adopts the wider reading, handle the newly committed cases as Required Corrections and review the corrections under the usual rules. When it adopts the reading already reviewed and the revision only clarifies the wording, do not require another Review for that edit alone. If consistency checks change acceptance outcomes, verification directions or any other commitment, do not record a clarification; obtain a full-change PASS on the revised commit before first Opt. Otherwise use Step 4's wording path.

On FAIL, treat findings as evidence, not prescribed fixes. Compare each blocking finding with the guarantee list captured for the reviewed commit, not with a later list. State why it was missed: the case was not listed, the listed evidence did not detect it, a later change broke it, or the requirement changed. If you identify a different cause than the finding states, verify that it accounts for the reported failure. For a partial advisory FAIL, check the finding against current work, correct verified problems, rerun affected checks, commit and continue the remaining implementation; do not request full-change Review until all ordinary goals and Required Corrections are complete. For a full-change FAIL, fix the confirmed defects, rerun the guarantee check for every guarantee your corrections affect, commit, and request a new full-change Review.

Early partial Review is optional. During the implementation loop, request it after committing a group of completed goals only when all of these hold: the group establishes a guarantee listed in design.md Risks or that you judge comparably risky; its behavior can be verified without the remaining goals; and substantial goals remain, especially goals that will reuse the same mechanism. For the last remaining work, proceed directly to full-change Review instead.

For the group self-check, capture the inputs actually used, including untracked files and everything under selected directories. The isolation record, proposal, design and applicable tasks must be regular files in the fixed commit and detached checkout; matching absence does not qualify. Use repository-relative Git paths and preserve path names losslessly when enumerating inputs; if any selected path cannot be represented, defer rather than omit it. For each path retain its content and Git mode, including the executable bit, link target for a symbolic link, or commit ID for a gitlink. When resolving links, record every intermediate link and its target, not just the entry link and final destination. Include the files or directory entries actually consumed, their modes and enclosing gitlink revisions. Compare values as they would be materialized for the reviewed entry point. If an input or an execution condition cannot be faithfully represented or verified, defer partial Review. Keep the snapshot transient. Use it only for a successful self-check against those inputs; if inputs change during the check, repeat it or defer. Both readers throw on an incomplete or failed read.

```js partial-input-snapshot
(function (changeDir, tasksApplicable, modelPaths, evidencePaths, readGroupInputs) {
  const required = ['.apply-isolation.json', 'proposal.md', 'design.md',
    ...(tasksApplicable ? ['tasks.md'] : [])].map(name => changeDir + '/' + name);
  const deltaPaths = ['metamodel', 'elements', 'relationships', 'views'].map(name => changeDir + '/' + name);
  const paths = [...required, ...deltaPaths, ...modelPaths, ...evidencePaths];
  return { paths, required, inputs: readGroupInputs(paths, { includeUntracked: true }) };
})
```

Create the review checkout once, using `git worktree add --detach <path> <commit>` with the selected group commit's full object ID (reviewCommit). Record its canonical absolute path as detachedRoot and the implementation checkout's as implementationRoot. Finish any authorized setup needed to reproduce the group's check there. Use the snapshot from that successful check as groupCheck. Read the ordered formal histories via the CLI in each checkout, capturing the invocation's actual canonical cwd, exit code and parsed output (null on a failed parse). Git reads run at their specified root, return trimmed stdout and throw on failure.

Derive the committed input map independently from the immutable reviewCommit tree. Resolve each enclosing gitlink at the object ID recorded by its parent, including when a selected path is inside a submodule. Use committed Git modes and checkout-visible content under the selected commit's attributes. A pristine materialization may supply those bytes. Use independent Git metadata and attribute resolution, including isolation from repository-local info/attributes, user and system overrides, hooks and local setup. Release the materialization after reading. Defer if a required object, link dependency, mode or transformation cannot be verified. Immediately before launch, verify HEAD and read all selected inputs in the actual detached checkout. Compare snapshots and histories by value with Node.js `isDeepStrictEqual`.

```js partial-review-dispatch
(function (implementationRoot, detachedRoot, reviewCommit, groupCheck, changeName,
           runXirang, gitAt, readCommittedInputs, readCheckoutInputs, isDeepStrictEqual) {
  const defer = { action: 'defer', removeCheckout: detachedRoot !== implementationRoot ? detachedRoot : null };
  if (detachedRoot === implementationRoot) return defer;
  try {
    const args = ['quality', 'status', changeName, '--history', '--json'];
    const source = runXirang(implementationRoot, args);
    const target = runXirang(detachedRoot, args);
    const historiesMatch = source.cwd === implementationRoot && target.cwd === detachedRoot &&
      source.exitCode === 0 && target.exitCode === 0 &&
      Array.isArray(source.output?.record?.reviews) && Array.isArray(target.output?.record?.reviews) &&
      isDeepStrictEqual(source.output.record.reviews, target.output.record.reviews);
    const stillPinned = () => gitAt(detachedRoot, 'rev-parse', '--abbrev-ref', 'HEAD') === 'HEAD' &&
      gitAt(detachedRoot, 'rev-parse', '--verify', 'HEAD') === reviewCommit;
    if (!historiesMatch || !stillPinned()) return defer;
    const committed = readCommittedInputs(reviewCommit, groupCheck.paths);
    const inputs = readCheckoutInputs(detachedRoot, groupCheck.paths, { includeUntracked: true });
    const isFile = entry => entry?.mode === '100644' || entry?.mode === '100755';
    if (groupCheck.required.some(path => !isFile(committed.get(path)) || !isFile(inputs.get(path)))) return defer;
    const changes = gitAt(detachedRoot, '--literal-pathspecs', 'status', '--porcelain', '--ignored',
      '--untracked-files=all', '--ignore-submodules=none', '--', ...groupCheck.paths);
    if (changes || !isDeepStrictEqual(committed, groupCheck.inputs) || !isDeepStrictEqual(committed, inputs)) {
      return { ...defer, action: 'recheck-or-defer' };
    }
    if (!stillPinned()) return { ...defer, action: 'recheck-or-defer' };
    return { action: 'launch', cwd: detachedRoot, projectRoot: detachedRoot };
  } catch {
    return defer;
  }
})
```

On input mismatch remove the temporary checkout, commit only authorized inputs and recheck the group against the resulting commit, or defer partial Review. If the snapshot is missing, rerun the group check or defer. Keep the review checkout reserved for this review; no other task may change it. Use the returned launch directory directly. If the checkout is replaced or its state changes before launch, repeat the checks or defer.

On defer, use removeCheckout to remove only the temporary checkout created for this review. A null target requires checking the worktree registration before cleanup. Retry when both histories can be verified in their intended checkouts. On launch, run the Reviewer with the returned cwd as its execution working directory and the returned projectRoot in its assignment, with reviewKind=partial and the goals.

Continue the remaining goals in your own checkout. Use a partial opinion only if its commit matches reviewCommit and the review checkout is still at that commit in detached state. Otherwise discard the opinion and defer or repeat the checks. Track valid advisory findings against their commit and guarantee list in the conversation. If a later review exposes the same guarantee, main checks whether the earlier repair held. Another partial Review is optional. Remove the detached review checkout after the opinion returns. If the delegation ends without a valid opinion, remove its checkout once it is no longer needed for a retry. A delegation error produces no Quality opinion. Never record a partial opinion in Quality.

After Opt, obtain independent full-change or incremental Review of all retained changes not yet reviewed before Seal. Choose scope from cumulative changes and affected behavior; risk does not waive Review. You may review early or after several batches, and further changes require renewed Review. A confirmed pre-existing Change defect missed by full-change Review must be repaired and receive a supplemental Review of the repair and impact. Record each consolidated opinion against the commit actually reviewed. A no-change delivery does not waive earlier Review obligations; do not represent your own judgment as Reviewer PASS. Reviewer tests are evidence to judge, not a requirement to rerun them.
