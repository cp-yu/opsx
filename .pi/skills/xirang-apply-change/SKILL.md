---
name: "xirang-apply-change"
description: "Implement tasks from an Xirang change. Use when the user wants to start implementing, continue implementation, or work through tasks."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.12"
---

Implement tasks from an Xirang change.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.apply --json`. Apply only this stage's rules under common's configuration scope.

When designing verification, changing tests or reviewing test evidence, read project-root file `.xirang/references/testing/test-quality.md`.

For workflow-managed artifact writes, load the matching `.xirang/references/artifacts/<id>.md` only when needed, reading Definition before Guidance and Template. Do not copy guidance, configuration or reasoning into artifacts.

## Flow Outline

1. Step 1: Preparation — follow Preparation below. Follow `.xirang/references/quality/recovery.md` for interrupted optimization, an explicit request to start verification again, or a reported recovery gap.
2. Step 2: Isolation router — skip this step when Preparation validated existing isolation; otherwise read the one method reference selected by Step 1. Do not load mutually exclusive methods.
3. Implementation loop — process all pending goals and Required Corrections until they are complete. When a group is committed and substantial work remains, consult the partial Review conditions in `.xirang/references/apply/partial-review.md`. Stay in this loop while the advisory review runs.
4. [Mode: Delegate Review] Step 3: Review — after all ordinary goals and Required Corrections, read `.xirang/references/quality/review.md` and follow its independent Review and post-Opt routing gates. For QUESTION and FAIL handling, read `.xirang/references/quality/review-findings.md`.
5. Step 4: Optimization — read `.xirang/references/quality/optimization.md`. For optimization failures, use the optional guidance in .xirang/references/quality/optimization-failure.md.
6. Step 5: Seal — read `.xirang/references/quality/seal.md`.
7. Step 6: Output — read `.xirang/references/apply/output.md`.

Once implementation is authorized, carry the flow through Step 6, including after completing a user-requested adjustment. Report progress alongside your next action, not as a standalone reply; a reply without a tool call ends your turn. End the turn only when a user decision is required, a gate blocks, you are waiting for a delegated child that will resume this session, or Step 6 output is complete.

## Apply Step 1: Preparation

1. Select the change. If no clear name is provided, infer only from explicit context; otherwise run `xirang list --json` and ask. Always announce "Using change: <name>".
2. Run `xirang status --change "<name>" --json`, `xirang config project --select proseLanguage --select apply --json`. Query `xirang quality status "<name>" --json` only when current conclusions or missing Quality gates are needed. Read the effective `proseLanguage` and `apply.defaultIsolation` values. Use read-only Quality status to identify whether a passing full-change Review is missing or whether Seal is present. When a formal Review exists or may exist and its findings or rulings are not established, follow the QUESTION gate in `.xirang/references/quality/review-findings.md` before resuming corrections, Opt or Seal. Obtain a required full-change Review through Step 3 when needed. After any code change, reassess the actual state and any required incremental or supplemental Review. If Opt disposition or cumulative verification remains pending, read `.xirang/references/quality/optimization.md` for Step 4. If Opt is resolved, the required Reviews are complete, and only Seal remains, skip Step 4 and read `.xirang/references/quality/seal.md` for Step 5. For interrupted work, follow Quality Recovery. Do not infer freshness or execution evidence from the CLI.
3. On every entry, including resumption, read each bound record's coverage state from that status output. Missing or stale coverage: stop before implementation and return to Propose. Relevant model drift: stop and resolve the design with the user first. When the user requests or rules on a design change during Apply, read `.xirang/references/records/use.md` and `.xirang/references/records/write.md`, and record it before revising artifacts. If it stays within the Section or Sections the user names in one Element, follow `.xirang/references/apply/design-revision.md` to check eligibility and make the targeted revision; otherwise return to Propose before implementation continues.
4. Load the shared Xirang Semantic Model context before reading change artifacts.
Before navigating or interpreting the Semantic Model, read project-root file `.xirang/references/model/context.md`.
5. Before editing, require an explicit request to start or resume implementation. Selecting Apply or confirming the design is not implementation authorization. Stop when the status is `blocked` or required artifacts are missing. Read the Change artifact paths returned by status; do not read unrelated files or full Quality history without a concrete need. Inspect Quality status as a read-only projection of commit-bound reviews, Opt disposition and Seal; it does not contain test evidence or completion history. `## Required Corrections`; unresolved CRITICAL/code_fix/artifact_fix items take priority under their ordinary implementation or optimization scope. Read related history when needed, without treating historical PASS as current proof.
6. Use the shared query protocol to read affected elements, refinement, Element Contracts, and relationships. Check semantic readiness of the whole Change against the confirmed design, not just the CLI readiness label. If a decision affecting the target remains unresolved, stop before implementation. Do not start or resume only the ready part of the Change.
7. In a Git repository, run `git branch --show-current`, `git rev-parse HEAD`, and `git status --short`. If `changeDir/.apply-isolation.json` exists, validate its method and required fields, that Git resolves `baseCommit` to a commit, and that the current branch matches `branchName`. For worktree isolation, also verify the absolute `worktreePath` and `sourceRoot` against Git's registered worktrees and that the current repository root matches `worktreePath`. Reuse the entire record unchanged, including `originalBranch`, `baseCommit`, any `optimizationBaselineCommit`, and transfer history; skip Step 2. Stop on invalid metadata or workspace mismatch; do not replace it from current HEAD, branch, config, or a newly requested isolation method.
   Only when isolation metadata is absent, select branch, worktree, or current-branch isolation from explicit user input or `apply.defaultIsolation`; only `ask` prompts when no method was selected. If the provisional method is branch or current branch and the initial workspace is dirty, treat `.xirang/changes/<name>/` files as the Change itself: always baseline, never gate. Ask only about remaining dirty files: worktree isolation, include in baseline, or stop. Never alter that state automatically.
8. For first-run isolation, record the selected method for Step 2. Do not read the selected reference during Preparation. At Step 2, read exactly one matching reference:
   - branch: `.xirang/references/apply/isolation-branch.md`
   - worktree: `.xirang/references/apply/isolation-worktree.md`
   - none/current branch: `.xirang/references/apply/isolation-current-branch.md`
   The selected reference is the complete method contract. You MUST NOT read the other two isolation references.

## Quality Coordinator

Main owns Review dimension assignments and consolidation, optimization scope, boundary decisions, follow-up investment and final verification. Read actual code and evidence to make those judgments.
- Run required tests before Review delegation; delegate non-conflicting dimensions, wait for complete results and consolidate formal opinions by reviewKind and commit. Follow Step 4 for Opt baseline selection and discovery, authorize implementation groups, check and commit retained results, arrange mandatory cumulative Review and record Seal.
- `xirang-optimizer`: independently discover/group/implement/test within the delegation and report actual results, preservation, evidence, failures and recommendations.
- `xirang-reviewer`: independently assess assigned quality dimensions from committed checkout HEAD in a fresh context; its instructions remain read-only while tool permissions match the main Agent.
- CLI: persist Review opinions by reviewKind, Opt dispositions/opinions, versions and Seal; validate record structures, revisions, and referenced commits. It does not rank opportunities, choose work or judge prose adequacy.

Use Step 3 for delegation, consolidation and required independent Review gates; Step 4 owns independent Opt discovery, authorization and mandatory cumulative Review; Step 5 owns Seal. Wait for complete child responses; a slow subagent is not failed, and terminating one requires asking the user. For interrupted optimization follow Quality Recovery after the old writer stops.

Judge each Contract guarantee by its observable outcome from the user's starting point, including where the Contract requires different outcomes. Enumerate how the implementation can reach or break it within what the Contract, design decisions and the project's declared supported environments cover: every entry point that relies on it, every source and form of input it accepts, every state that an interrupted, partial, or repeated operation can leave, and every supported environment. A case outside that coverage is not required.

A guarantee's coverage is open-ended when covering it would require enumerating combinations of an external format's or natural language's features rather than a finite set of entry points, input forms, states and environments. Open-ended coverage cannot be handled completely: bound it instead of enumerating cases.

Raise open-ended coverage as a scope question for the user with a bounded reading, and judge by that bounded reading until the user rules. When the wording admits several reasonable readings, judge by the one it clearly commits to and raise the wider reading as a scope question for the user. Every included case needs evidence that would fail if that case were broken.

## Implementation Discipline

- Before implementation, run `xirang arch impact <identity> --depth 2 --json` to discover affected identities and relationships, then run `xirang arch query <selected-identities...> --contract --json` for the explicit Elements whose Contracts and Declarations are needed; read the returned Element Contracts and current code.
- On entry, use the target Contracts and their Acceptance Cases to list this Change’s guarantees in the conversation, including those not named in a goal or correction. For each guarantee, state the condition, the entry point, and the expected observable outcome. List outcomes separately if the implementation could satisfy one while violating another. Topic names may group the list but do not count as guarantees. Keep the list only in the conversation. On resume, reconcile the same list with the current target; add omissions and update changed items. Link available evidence; where it is missing, identify the entry and observable result to check rather than assuming a defect.
- Process unfinished `## Required Corrections` `[code_fix]` and `[artifact_fix]` items before pending goals. When choosing the next goal, follow any order the user explicitly required; otherwise choose the order from current code and test evidence. Goal order in `tasks.md` alone is not a required order. Each goal is one implementation and verification loop based on its referenced Contract Sections and repository evidence. A goal is complete only after implementation and credible evidence for its verification direction. An early partial Review under Step 3 is not a change-level Review. Completing one ordinary goal MUST NOT trigger a change-level Review, an optimization round, or a workflow handoff. Only after all ordinary goals and Required Corrections are complete may Apply enter change-level Review. Ordinary implementation and baseline-Review corrections require change-level Review after that loop. Optimization edits/recovery follow Step 4's mandatory cumulative independent Review, impact-based scope and baseline-defect repair Review.
- Assess interface testability before changing behavior: inject external dependencies, prefer returned results over hidden side effects, and keep the public interface minimal. If behavior is hard to test, identify what makes it hard. Change the interface when its design is the cause.
- Before editing a goal or Required Correction, compare current behavior and existing test assertions with the applicable Contract. Trace the affected guarantee from the user's entry to the decision that determines the outcome. For a Review finding, state the user-observable outcome it affects, then find each condition on that path that alone, with the others holding, would still produce a wrong outcome within the guarantee's coverage; check those cases against your list and existing evidence before setting the correction's scope. Add cases to that guarantee in the same list: distinguish the reported issue, independently confirmed omissions, and open questions. Identify other callers of that decision and a nearby case whose current behavior must be preserved. State what observation would distinguish the intended outcomes; establish evidence of unmet behavior where applicable.
- After comparing the current behavior with the target Contract, select guidance for the facts you have now. Open only the references whose conditions are met. If neither applies, continue without either. Recheck if new evidence changes what you are doing.
  - **Restoring behavior:** You have a reported or observed defect to diagnose, or an operation failed unexpectedly. Read `.xirang/references/debugging/diagnosis.md`. A red test written for a not-yet-implemented target (including rejection of removed behavior) is expected, not a diagnostic trigger.
  - **Retiring behavior:** The target removes an existing responsibility, or a replacement leaves a former path whose remaining role you need to decide. Read `.xirang/references/implementation/code-retirement.md`. Repairing the implementation of an unchanged responsibility does not, by itself, meet this condition.
- Choose an efficient implementation that fulfills the goal. For a defect, identify and fix its cause.
- After the edit, return to the same user entry and update that case list with actual outcomes. If you used a pre-edit behavior check, rerun the same check after implementation. For a defect, verify the original failure and the neighboring behavior that must still hold. Trace the other entry points, callers and workflows that rely on the same guarantee. Verify each distinct implementation path separately; reuse existing evidence only where it covers the same path and outcome. Separate what was found from what was fixed and verified.
- Exercise public behavior; mock only injected system boundaries, never internal collaborators. Split tests only when failure reasons are independent. Do not manufacture RED with syntax errors, wrong paths, broken fixtures, or unrelated failures.

- Non-runtime artifact changes require final-state evidence, not artificial failing tests.
- Config, schema, generated template, workflow template, and agent instruction template changes default to behavior verification unless evidence shows there is no runtime or generated-surface consumer.
- Prefer deletion, standard library, native platform support, installed dependencies, direct expressions, then new code when needed. Choose abstractions and code organization that make responsibilities and control flow clear and changes easier to localize. Avoid added structure without a concrete benefit to the current implementation.
- Update goal and Required Corrections checkboxes only after applicable evidence passes. Do not write implementation files, test actions, commands, outputs, or execution logs into tasks.md. Preserve canonical headings, schema keys, IDs, commands, template tokens, and document-language projection.
- Present each guarantee and the evidence for its included cases in the conversation using the shared guarantee check above. Do not list or justify exclusions for cases outside its coverage. Before delegating, check the list against the target Contracts for the work under review. For partial Review, verify the guarantees the selected committed goals establish or affect, including interactions with existing behavior; keep independent unfinished goals pending on the Change list. For full-change Review, verify the whole cumulative Change. For incremental or supplemental Review, verify the assigned changes or repair and affected behavior. Fix broken cases in that scope and repeat the check before dispatch.
- If your own check or a Review finds the same guarantee broken after a correction, first build a counterexample against the relevant prior reviewed version, or against the preceding implementation and self-check evidence if that guarantee has not yet been reviewed. Show how the wrong outcome escaped the earlier verification and state what it actually proved and which judgment it left untested. Reconstruct the prior check from available evidence if needed; identify any evidence you cannot recover rather than claiming a replay or seeking a Review just to create a baseline. If the previous implementation or verification method would keep producing such misses, name their common cause and choose a correction that covers the whole class. Then redo its complete case list and reconsider the approach, such as one shared check for all entry points, before making another change.

  Also judge whether the guarantee's coverage is bounded and whether further correction is proportionate to its value. Stop correcting if coverage is open-ended, a class-wide correction still cannot be shown to cover it, or further correction is clearly disproportionate to its value. In the handoff to the user, address all three options — narrow the guarantee, change the approach, and continue investing — and recommend one. If an option is not viable, explain why rather than silently dropping it. For open-ended coverage, every option ends in an explicit bound recorded in the Contract or a design decision before corrections resume.

  After the correction, recheck with the same counterexample and one neighboring case not used to design it. When existing evidence verifies only the wording of generated instructions, say so. The number of failures alone is not a reason to ask the user; ask only when resolving the issue requires a decision about intent or scope, including the decision above.

## Stage handoff

Use this decision table for default delivery. Archive still runs its own entry checks. Quick delivery and abandonment are not implied by any row.

| Seal | User authorization | Action |
| --- | --- | --- |
| `missing-seal`, `invalid-seal` | `any-authorization` | `stop-default-delivery` — do not announce readiness or start default Archive. |
| `valid-seal` | `apply-only` | `offer-natural-language-or-skill` — give the handoff below without starting Archive. |
| `valid-seal` | `archive-authorized-in-same-request`, `archive-already-authorized-separately` | `enter-archive-without-reasking` — proceed to Archive under the existing authorization. |

> Archive ready. Request Archive in natural language or run `/skill:xirang-archive-change <change-name>` to complete the workflow.
