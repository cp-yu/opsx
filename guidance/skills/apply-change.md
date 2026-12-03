---
name: xirang-apply-change
description: Implement tasks from an Xirang change. Use when the user wants to
  start implementing, continue implementation, or work through tasks.
license: MIT
compatibility: Requires xirang CLI.
metadata:
  author: xirang
  version: "1.0"
references:
  - references/apply/isolation-branch.md
  - references/apply/isolation-worktree.md
  - references/apply/isolation-current-branch.md
  - references/apply/design-revision.md
  - references/apply/partial-review.md
  - references/apply/implementation.md
  - references/apply/repeated-failure.md
  - references/apply/output.md
  - references/quality/review.md
  - references/quality/review-findings.md
  - references/quality/optimization.md
  - references/quality/optimization-failure.md
  - references/quality/wording-clarification.md
  - references/quality/seal.md
  - references/quality/cli.md
  - references/quality/recovery.md
  - references/debugging/diagnosis.md
  - references/implementation/code-retirement.md
---
Implement tasks from an Xirang change.

{{common-prerequisite}}

Read this stage's additional guidance with `xirang config project --select stageRules.apply --json`. Apply only this stage's rules under common's configuration scope.

{{test-quality-entry}}

For workflow-managed artifact writes, load the matching `.xirang/references/artifacts/<id>.md` only when needed, reading Definition before Guidance and Template. Do not copy guidance, configuration or reasoning into artifacts.

## Flow Outline

1. Step 1: Preparation — follow Preparation below. Follow `.xirang/references/quality/recovery.md` for interrupted optimization, an explicit request to start verification again, or a reported recovery gap.
2. Step 2: Isolation router — skip this step when Preparation validated existing isolation; otherwise read the one method reference selected by Step 1. Do not load mutually exclusive methods.
3. Implementation loop — before the first edit or correction, read `.xirang/references/apply/implementation.md`. Process all pending goals and Required Corrections until they are complete. When a group is committed and substantial work remains, consult the partial Review conditions in `.xirang/references/apply/partial-review.md`. Stay in this loop while the advisory review runs.
4. [Mode: Delegate Review] Step 3: Review — after all ordinary goals and Required Corrections, read `.xirang/references/quality/review.md` and follow its independent Review and post-Opt routing gates. For QUESTION and FAIL handling, read `.xirang/references/quality/review-findings.md`.
5. Step 4: Optimization — read `.xirang/references/quality/optimization.md`. For optimization failures, use the optional guidance in .xirang/references/quality/optimization-failure.md.
6. Step 5: Seal — read `.xirang/references/quality/seal.md`.
7. Step 6: Output — read `.xirang/references/apply/output.md`.

## Apply Step 1: Preparation

1. Select the change. If no clear name is provided, infer only from explicit context; otherwise run `xirang list --json` and ask. Always announce "Using change: <name>".
2. Run `xirang status --change "<name>" --json`, `xirang config project --select proseLanguage --select apply --json`. Read the effective `proseLanguage` and `apply.defaultIsolation`. Query `xirang quality status "<name>" --json` when current conclusions or missing Quality gates are needed. Use this read-only snapshot to plan the resume route, not to load implementation, Review, Opt, Seal or output guidance yet. Do not infer freshness or execution evidence from the CLI.
3. On every entry, including resumption, read each bound record's coverage state from that status output. Missing or stale coverage: stop before implementation and return to Propose. Relevant model drift: stop and resolve the design with the user first. When the user requests or rules on a design change during Apply, read `.xirang/references/records/use.md` and `.xirang/references/records/write.md`, and record it before revising artifacts. If it stays within the Section or Sections the user names in one Element, follow `.xirang/references/apply/design-revision.md` to check eligibility and make the targeted revision; otherwise return to Propose before implementation continues.
4. Load the shared Xirang Semantic Model context before reading change artifacts.
{{model-context-entry}}
5. Before editing, require an explicit request to start or resume implementation. Selecting Apply or confirming the design is not implementation authorization. Once implementation is authorized, carry the flow through Step 6, including after completing a user-requested adjustment. Report progress alongside your next action, not as a standalone reply; a reply without a tool call ends your turn. End the turn only when a user decision is required, a gate blocks, you are waiting for a delegated child that will resume this session, or Step 6 output is complete. Stop when the status is `blocked` or required artifacts are missing. Read the Change artifact paths returned by status; do not read unrelated files or full Quality history without a concrete need. Inspect Quality status as a read-only projection of commit-bound reviews, Opt disposition and Seal; it does not contain test evidence or completion history. `## Required Corrections`; unresolved CRITICAL/code_fix/artifact_fix items take priority under their ordinary implementation or optimization scope. Read related history when needed, without treating historical PASS as current proof.
6. Use the shared query protocol to read affected elements, refinement, Element Contracts, and relationships. Check semantic readiness of the whole Change against the confirmed design, not just the CLI readiness label. If a decision affecting the target remains unresolved, stop before implementation. Do not start or resume only the ready part of the Change.
7. In a Git repository, run `git branch --show-current`, `git rev-parse HEAD`, and `git status --short`. If `changeDir/.apply-isolation.json` exists, validate its method and required fields, that Git resolves `baseCommit` to a commit, and that the current branch matches `branchName`. For worktree isolation, also verify the absolute `worktreePath` and `sourceRoot` against Git's registered worktrees and that the current repository root matches `worktreePath`. Reuse the entire record unchanged, including `originalBranch`, `baseCommit`, any `optimizationBaselineCommit`, and transfer history; skip Step 2. Stop on invalid metadata or workspace mismatch; do not replace it from current HEAD, branch, config, or a newly requested isolation method.
   Only when isolation metadata is absent, select branch, worktree, or current-branch isolation from explicit user input or `apply.defaultIsolation`; only `ask` prompts when no method was selected. If the provisional method is branch or current branch and the initial workspace is dirty, treat `.xirang/changes/<name>/` files as the Change itself: always baseline, never gate. Ask only about remaining dirty files: worktree isolation, include in baseline, or stop. Never alter that state automatically.
8. For first-run isolation, record the selected method for Step 2. Do not read the selected reference during Preparation. At Step 2, read exactly one matching reference:
   - branch: `.xirang/references/apply/isolation-branch.md`
   - worktree: `.xirang/references/apply/isolation-worktree.md`
   - none/current branch: `.xirang/references/apply/isolation-current-branch.md`
   The selected reference is the complete method contract. You MUST NOT read the other two isolation references.

### Resume after Preparation and isolation

Do not enter a later step or read its reference until Preparation and any required isolation are complete. Reassess the current state and evidence, including after code changes; a prior Review or Seal is not proof that a changed implementation was verified. Before resuming corrections, Opt or Seal, follow the QUESTION gate in `.xirang/references/quality/review-findings.md` when formal Review findings or rulings are not established, and use that reference to handle FAIL findings.

Follow the Flow Outline for the next applicable step, not for steps already complete: return to implementation for pending goals or corrections, or to Step 3 when full-change Review or a repair Review is required. If Opt disposition or cumulative verification remains pending after the baseline gates, enter Step 4. If Opt and required Reviews are complete, the evidence still applies and only Seal remains, enter Step 5 directly without reading the implementation, Review or Opt references. With a current Seal, proceed to Step 6.

## Quality Coordinator

Main owns Review scope and consolidation, Opt authorization and follow-up, boundary decisions and final verification, judged from actual code and evidence. `xirang-reviewer` independently assesses committed checkout HEAD in a fresh context; its instructions stay read-only though its tool permissions match yours. `xirang-optimizer` discovers, implements and tests only within its delegation. The CLI records and validates Quality data; it does not choose work or judge quality. Wait for complete child responses; a slow child has not failed, and terminating one requires asking the user.
