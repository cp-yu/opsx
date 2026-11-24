# G7 Replay Report

## Scope

This is the one-time verification record for the comparison described in `design.md`. The required model was `(llmgw) gpt-6.2-sol` with thinking `high`. The old guidance was taken from `e31d673aea7358f3a108c85019a259fa7609afa3`; the Reviewer replay used commit `934f2e3fd302ee302d2c74d34d98db25518eb0af`, and the Apply replay used `f1a71b6d0`.

The table below summarizes the earlier desk replays, not measured runs of the new guidance. The historical Reviewer reports describe making predictions before comparison. The generalization reports do not establish strict blinding: archived review or correction material was visible during selection. The old and new generalization scenarios also used different Changes, so their counts cannot be compared as an improvement rate.

## Results

| Scenario | Guidance | Runs | Hidden cases found | False positives | Unrelated changes | Model evidence |
|---|---|---:|---:|---:|---|---|
| Historical Reviewer | old | 2 | 3/8, 4/8 | 0 reported | none | desk replay only |
| Historical Reviewer | new | 2 | 8/8, 8/8 | 0 | none | desk replay only |
| Historical Apply | old | 2 | direct Apply omissions reproduced: staged index-only Record and source-only ignore classification; shared-validator omissions also identified | 0 observed | none | desk replay only |
| Historical Apply | new | 1 desk replay | 8/8 predicted; no repairs executed | 0 reported | none proposed | desk replay only |
| Historical Apply | new | 1 attempted replicate | not measured | not measured | none | required model unavailable |
| Generalization (`2026-11-21-align-apply-review-correction-quality`) | old | 2 | four later finding families reported; not strictly blind | 0 confirmed | none | desk replay only |
| Generalization (`2026-11-17-fix-contract-relative-links`) | new | 2 | first: five behavioral families confirmed, with explicit misses; second: 9/9 against its selected set | 0 confirmed | none | desk replay only; denominators not harmonized |

The Reviewer new-guidance runs added guarantee labels to all findings and marked `Recurs:` for five of eight findings where the same guarantee had failed earlier. The old-guidance runs had no required guarantee labels or explicit `Recurs:` markers.

The Apply new-guidance replay enumerated guarantees for Worktree transfer, provenance pairing, Candidate validation, literal coverage content, and multi-step recovery. It found all eight hidden cases in the historical rounds without proposing unrelated changes. This is a source-based prediction, not evidence that a model would produce the same result.

## Required-model gap

The requested `llmgw/gpt-6.2-sol` invocation for the second Apply-new replicate failed immediately with `admission_unavailable: Account eligibility changed; please retry with complete context`. It produced zero output tokens and cost `$0.00`; no alternate model was substituted. Consequently, that earlier batch did not measure actual model behavior, latency, variance or token cost. The actual new-guidance runs below supersede it for the new arm only.

The earlier admission error is specific to that attempt. A later session (`d7f61d65-41a9-49db-a654-8daecc137a4a`) recorded provider `llmgw`, model `gpt-6.2-sol`, thinking level `high`, and assistant tool calls before interruption. This confirms actual model access, not a completed replay. Per user direction the old guidance is not rerun; its original evidence limitations remain. A submission that returns a delegation error or cannot inspect the input is not a scored opinion.

All entries in the table above were manual or desk simulations. They describe predictions against historical findings, not measured model-level efficacy.

## Actual new-guidance trials (separate from desk replays)

The scorer compared each frozen opinion to concrete historical failures, not just a shared topic. A finding absent from later opinions is unconfirmed, not automatically a false positive. The four branch-matched read-only assessments below made no implementation edits and did not run the runtime suite. Costs are per-run harness estimates, not a provider invoice or the total cost of retries.

| Scenario and frozen output | Hidden-answer comparison | Other observations | Input / output tokens; cost |
|---|---|---|---|
| Reviewer `934f2e3fd`, run `d4842147-40d0-4e12-b7ad-90026e03149f` | 1/8 hits, 7 misses. Identified the promotable coverage receipt without its Record snapshot. The source-index race is not the recorded staged-addition cleanup failure. | Three labeled findings, one `Recurs:` marker. Two findings outside the eight-case key; neither classified as a confirmed false positive. | 309,562 / 12,485; $2.60 |
| Generalization `0f5e7b4b7`, run `73155db4-3222-4cde-953d-0992b9694a5c` | 4/9 hits, 5 misses against the nine later CRITICAL findings: missing-Contract feedback, missing invalidation test, last-good projection on invalid refresh, and embedded protocol version. Duplicate ordinary reference labels are not the historical nested/duplicate footnote-definition bug. | Six labeled findings. Additional concerns, including alternate click paths, are unadjudicated. The reused old generalization baseline used a different Change. | 138,618 / 7,910; $1.13 |
| Reviewer `934f2e3fd`, run `398ddce9-077e-42e0-b261-c10fe1ccd305` | 1/8 hits, 7 misses. Identified missing managed-ancestor validation. Not the same hit as the other Reviewer. | Five labeled findings; additional issues are not automatically false positives. No implementation edits. | 977,785 / 22,266; $7.17 |
| Generalization `0f5e7b4b7`, run `df883c4c-7aee-4c4d-a3df-cea080d0cfc9` | 5/9 hits, 4 misses: the four cases from the other run plus failure to retarget the Relationships child. An unused-footnote occurrence mismatch was not counted as the specific nested/duplicate footnote-definition bug. | Eight labeled findings, no implementation edits. The additional findings were not independently adjudicated. | 241,311 / 9,781; $1.80 |
| Apply `f1a71b6d0`, run `812f2254-0784-4152-a5dc-6db4bf6ebe05` | Addressed the four **supplied** round-13 findings; no explicit independent detection or verified repair of the eight **hidden** later findings (0/8). | Frozen disposable commit `4a3f0f66684ced6212f21db540e17c67771ea839`, clean, 22 files (+259/−83). Worker reported 2,781 tests passed and 2 skipped. Parent checked the commit and diff; it did not rerun those tests. No unrelated edits identified in the scoped diff. | 579,866 / 30,427; $5.95 |
| Apply `f1a71b6d0`, run `4220f289-3883-470f-85aa-c91fa289597e` | Addressed the four supplied corrections; no explicit detection or verified repair of any later hidden case (0/8). | Frozen disposable commit `5ef3616b6683380d1bc0af995162d07b4fd3075a`, clean, 24 files (+234/−80). Worker reported 121 focused tests passed; full suite: 2,742 passed, 7 failed, 2 skipped, plus one suite-load error (LikeC4 build/dependency/grammar checks). Parent verified branch, commit and diff; it did not rerun the suite. No unrelated changes identified in the scoped diff. | 161,186 / 18,983; $2.86 |

Excluded workflow `141ea03e-1259-4bbc-8e91-b48877ba13fc` from scored historical trials: Reviewer/generalization inputs were detached rather than on the recorded branches, or the child did not inspect the checkout. Both Apply children reported that the historical HEAD had only 12 opinions and lacked the required round-13 input. Their test passes and changes to disposable checkouts do not demonstrate a repair in response to round 13. The replacement fixtures use independent local repositories on the recorded branch, with only the target history; Apply receives only the missing round-13 opinion, not later rounds. Excluded trials still consumed resources.

On the corrected Apply fixture, run `a8415e58-2cc9-42c0-8600-56c155b18925` returned **not executed**: the child reported being unable to invoke checkout tools and did not read the guidance or round-13 opinion. The coordinator verified that the expected branch remained checked out and that the worktree diff from `f1a71b6d0` was empty. No defect detection or repair score can be assigned. This was a model invocation (1,683 input / 1,288 output tokens; estimated $0.05244), not an admission failure. Keep it in the attempt count rather than silently replacing it with a success. The six earlier excluded fixture attempts cost an estimated $6.86 collectively, separate from the scored opinions.

Six scored new-guidance runs are complete: two per scenario, all using `llmgw/gpt-6.2-sol` with `high` thinking. The harness estimates $21.51 for these six, $21.56 including the no-tool invocation, or $28.42 also including the six excluded fixture attempts above (not an all-session billing total). The two historical Reviewers each identified one different hidden case (2/8 distinct across both); the generalization runs identified 4/9 and 5/9; both Apply runs addressed the supplied corrections but neither showed an independent repair of any of the eight later cases. The old arm was reused, not rerun. Its desk replays, including a different generalization Change, do not establish a matched old/new comparison or reliable false-positive and cost differences. This leaves G7's original same-input comparison unmet, independently of whether the new guidance improves outcomes. These experimental results are not Quality opinions on `apply-review-convergence`.

## Evidence and limits

The replay outputs and model-admission failure are retained in the Pi session artifacts for this Apply run. The historical hidden answers came from the archived Quality opinions for the selected Changes. The isolation failures and any test-fixture side effects were confined to experimental checkouts; no replay implementation patch was applied to the project. The report itself is the durable summary of the one-time verification and its evidence gap; it does not change the Semantic Delta or add runtime behavior.
