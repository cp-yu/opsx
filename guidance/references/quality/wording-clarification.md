---
{}
---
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
