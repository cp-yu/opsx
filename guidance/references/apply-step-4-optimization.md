---
{}
---
# Apply Step 4: Opt and Verification

Complete Step 3's QUESTION gate before choosing an Opt path, including on resumed or direct entry.

## Wording clarification before first Opt

Use the wording route below for a wording ruling on initial, resumed or direct entry, after Step 3's QUESTION and independent Review gates. A must be the latest full-change PASS with a QUESTION, and no QUESTION or other Review obligation may remain unresolved. The coordinator determines the inputs from the confirmed ruling, complete committed diff, Quality status and actual evidence. It is not a CLI check.

- `commitmentsChanged`: the ruling adopts a reading not already reviewed, or the revision changes implementation, tests, verification directions, acceptance outcomes or any other commitment. Do not use this path for changes beyond the named wording and required Record/coverage.
- `verifiedForIntendedState`: B is a verified committed descendant of A; Change validation, applicable Record coverage and verification evidence apply to the state about to be inspected or delivered. Pending edits or later unverified work affecting that state make this false even if old evidence still applies to B. Quality-JSON-only bookkeeping does not change that state.
- `effectiveClarification`: current status has the clarification for this B and its reviewed A, not superseded history. `optRecorded`: an Opt disposition already exists. Use stage=opt before first Opt and stage=seal when sealing the clarification without retained changes.

For `verify(B)`, validate the revised Change, refresh applicable coverage, commit the verified revision as B if it is not already committed, and check the full A-to-B diff and evidence. If these cannot be established, stop; do not fall back to A or manufacture a replacement commit. Return to the route with the verified facts. For `full-change-review(B)`, go to Step 3; never use clarification to satisfy an independent Review obligation.

For `record-clarification(A,B)`, write `reviewKind: clarification` with `commit: B`, `basedOn: A` and `result: PASS` through `xirang quality review` with the current revision and Quality CLI schema. The CLI checks Git and record ownership, not semantics. Confirm the write and re-evaluate the route; do not dispatch or Seal on a rejected write. A valid existing record does not need to be written again.

Take the next action from the routing table; it is the sole mapping, and `*` matches any value. Action arguments identify the commit to use. `return-to-step-4` starts the route with stage=opt; `resume-existing-opt` continues without dispatching completed work again.

### Next action: `wording-clarification`

| `stage` | `commitmentsChanged` | `verifiedForIntendedState` | `effectiveClarification` | `optRecorded` | Next action |
| --- | --- | --- | --- | --- | --- |
| * | true | * | * | * | `full-change-review(B)` |
| * | false | false | * | * | `verify(B)` |
| * | false | true | false | true | `full-change-review(B)` |
| * | false | true | false | false | `record-clarification(A,B)` |
| seal | false | true | true | false | `return-to-step-4` |
| seal | false | true | true | true | `seal(B)` |
| opt | false | true | true | false | `opt(mode=inspection, baseCommit=B)` |
| opt | false | true | true | true | `resume-existing-opt` |

## Ordinary Opt

Apply the first-baseline route before starting Ordinary Opt. Without a wording ruling, the baseline is the latest full-change PASS commit. If the intended baseline has neither basis, run the applicable checks and obtain full-change Review through Step 3. Incremental and supplemental Review cannot establish the first Opt base. Then delegate a read-only inspection to a clean-context Optimizer. Assess its findings against the project goals, constraints, expected benefits, costs and risks. Authorize a group of worthwhile improvements or stop with reasons; you need not identify specific edits before requesting inspection.

After each implementation delivery, inspect the actual changes and verification evidence. Decide whether to continue with the current Optimizer, request a fresh-context inspection to reconsider potential opportunities, or stop. Keep further work within an explicit scope and use actual progress and expected value to guide continuation.

Before Seal, obtain independent Review for all retained changes not yet reviewed. Choose full-change or incremental Review according to the cumulative changes and their impact; risk determines the scope, not whether Review occurs. You may review earlier when useful. Further changes require renewed Review of those changes and their impact.

Record actual Opt deliveries, including inspections that produce no changes. Use `not_performed` only when Opt did not run. Preserve findings and reasons when you decline an identified opportunity. The Optimizer’s verification does not replace independent Review.

Supply mode=inspection for read-only discovery; mode=implementation authorizes one related group and its constraints. The Optimizer reports opportunities outside that group without implementing them. Do not automatically pass stageRules.apply to internal roles; pass task-relevant project constraints. You need not request a fresh inspection every batch or prove there are no further opportunities. Stop repetition without new evidence or substantive progress.

Check and commit retained changes after each implementation delivery, then record actual baseCommit/resultCommit with the current revision. You own result commits; the Optimizer does not create Git history. If no changes are retained, reuse the original commit; do not create an empty commit. Equal commits describe unchanged delivery state, not proof of a read-only process; report attempts and complete reversals honestly. Different commits create a Review obligation even if a change reverted earlier work. A no-change delivery does not erase earlier unreviewed changes.

Run the required tests and inspect actual results before Review; assess cumulative changes, dependencies and evidence when choosing the test and Review scope. Full tests are not automatic, but retained unreviewed changes cannot skip independent Review. Repair confirmed pre-existing Change defects and require supplemental Review of the repair and impact; it does not automatically replace full-change/incremental Review of all retained optimization changes. Never treat a confirmed defect as optional abandonment.

Repair or reverse optional regressions locally, verify recovery and retain reliable work. Follow .xirang/references/xirang-quality-recovery.md after interruption; .xirang/references/xirang-optimization-failure-diagnosis.md is optional diagnostic guidance. Preserve history, unresolved findings and honest test evidence.

Read .xirang/references/xirang-quality-cli.md for schemas and diagnostics. CLI-assigned recordedRevision and commit ancestry link later Review to the last change-producing delivery; CLI does not evaluate prose quality or run tests. When implementation and required verification are complete, continue to Step 5. Do not invoke retired delegation, verification, conclusion or checkpoint commands.
