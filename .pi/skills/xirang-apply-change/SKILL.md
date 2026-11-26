---
name: "xirang-apply-change"
description: "Implement tasks from an Xirang change. Use when the user wants to start implementing, continue implementation, or work through tasks."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Implement tasks from an Xirang change.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.apply --json`. Apply only this stage's rules under common's configuration scope.

When designing verification, changing tests or reviewing test evidence, read project-root file `.xirang/references/xirang-test-quality.md`.

For workflow-managed artifact writes, load the matching `.xirang/references/xirang-artifact-<id>.md` only when needed, reading Definition before Guidance and Template. Do not copy guidance, configuration or reasoning into artifacts.

## Flow Outline

1. Step 1: Preparation — read `.xirang/references/xirang-apply-step-1-preparation.md`. Follow `.xirang/references/xirang-quality-recovery.md` for interrupted optimization, an explicit request to start verification again, or a reported recovery gap.
2. Step 2: Isolation router — skip this step when Preparation validated existing isolation; otherwise read the one method reference selected by Step 1. Do not load mutually exclusive methods.
3. Implementation loop — process all pending goals and Required Corrections until they are complete. When a group is committed and substantial work remains, consult the partial Review conditions in `.xirang/references/xirang-apply-step-3-review.md`. Stay in this loop while the advisory review runs.
4. [Mode: Delegate Review] Step 3: Review — after all ordinary goals and Required Corrections, read `.xirang/references/xirang-apply-step-3-review.md` and follow its independent Review, correction and post-Opt routing gates.
5. Step 4: Optimization — read `.xirang/references/xirang-apply-step-4-optimization.md`. For optimization failures, use the optional guidance in .xirang/references/xirang-optimization-failure-diagnosis.md.
6. Step 5: Seal — read `.xirang/references/xirang-apply-step-5-seal.md`.
7. Step 6: Output — read `.xirang/references/xirang-apply-step-6-output.md`.

## Quality Coordinator

Main owns Review dimension assignments and consolidation, optimization scope, boundary decisions, follow-up investment and final verification. Read actual code and evidence to make those judgments.
- Run required tests before Review delegation; delegate non-conflicting dimensions, wait for complete results and consolidate formal opinions by reviewKind and commit. Follow Step 4 for Opt discovery or a documented exception, authorize implementation groups, check and commit retained results, arrange mandatory cumulative Review and record Seal.
- `xirang-optimizer`: independently discover/group/implement/test within the delegation and report actual results, preservation, evidence, failures and recommendations.
- `xirang-reviewer`: independently assess assigned quality dimensions from committed checkout HEAD in a fresh context; its instructions remain read-only while tool permissions match the main Agent.
- CLI: persist Review opinions by reviewKind, Opt dispositions/opinions, versions and Seal; validate record structures, revisions, and referenced commits. It does not rank opportunities, choose work or judge prose adequacy.

Use Step 3 for delegation, consolidation and required independent Review gates; Step 4 owns independent Opt discovery, authorization and mandatory cumulative Review; Step 5 owns Seal. Wait for complete child responses; a slow subagent is not failed, and terminating one requires asking the user. For interrupted optimization follow Quality Recovery after the old writer stops.

Judge each Contract guarantee by its observable outcome from the user's starting point, including where the Contract requires different outcomes. Enumerate how the implementation can reach or break it within what the Contract, design decisions and the project's declared supported environments cover: every entry point that relies on it, every source and form of input it accepts, every state that an interrupted, partial, or repeated operation can leave, and every supported environment. A case outside that coverage is not required. When the wording admits several reasonable readings, judge by the one it clearly commits to and raise the wider reading as a scope question for the user. Every included case needs evidence that would fail if that case were broken.

## Implementation Discipline

- Before implementation, run `xirang arch impact <identity> --depth 2 --json` to discover affected identities and relationships, then run `xirang arch query <selected-identities...> --contract --json` for the explicit Elements whose Contracts and Declarations are needed; read the returned Element Contracts and current code.
- On entry, use the target Contracts and their Acceptance Cases to list this Change’s guarantees in the conversation, including those not named in a goal or correction. For each guarantee, state the condition, the entry point, and the expected observable outcome. List outcomes separately if the implementation could satisfy one while violating another. Topic names may group the list but do not count as guarantees. Keep the list only in the conversation. On resume, reconcile the same list with the current target; add omissions and update changed items. Link available evidence; where it is missing, identify the entry and observable result to check rather than assuming a defect.
- Process unfinished `## Required Corrections` `[code_fix]` and `[artifact_fix]` items before pending goals. Each goal is one implementation and verification loop based on its referenced Contract Sections and repository evidence. A goal is complete only after implementation and credible evidence for its verification direction. An early partial Review under Step 3 is not a change-level Review. Completing one ordinary goal MUST NOT trigger a change-level Review, an optimization round, or a workflow handoff. Only after all ordinary goals and Required Corrections are complete may Apply enter change-level Review. Ordinary implementation and baseline-Review corrections require change-level Review after that loop. Optimization edits/recovery follow Step 4's mandatory cumulative independent Review, impact-based scope and baseline-defect repair Review.
- Assess interface testability before changing behavior: inject external dependencies, prefer returned results over hidden side effects, and keep the public interface minimal. If behavior is hard to test, identify what makes it hard. Change the interface when its design is the cause.
- Before editing a goal or Required Correction, compare current behavior and existing test assertions with the applicable Contract. Trace the affected guarantee from the user's entry to the decision that determines the outcome. For a Review finding, state the user-observable outcome it affects, then find each condition on that path that alone, with the others holding, would still produce a wrong outcome within the guarantee's coverage; check those cases against your list and existing evidence before setting the correction's scope. Add cases to that guarantee in the same list: distinguish the reported issue, independently confirmed omissions, and open questions. Identify other callers of that decision and a nearby case whose current behavior must be preserved. State what observation would distinguish the intended outcomes; establish evidence of unmet behavior where applicable.
- Choose an efficient implementation that fulfills the goal. For a defect, identify and fix its cause.
- After the edit, return to the same user entry and update that case list with actual outcomes. If you used a pre-edit behavior check, rerun the same check after implementation. For a defect, verify the original failure and the neighboring behavior that must still hold. Trace the other entry points, callers and workflows that rely on the same guarantee. Verify each distinct implementation path separately; reuse existing evidence only where it covers the same path and outcome. Separate what was found from what was fixed and verified.
- Exercise public behavior; mock only injected system boundaries, never internal collaborators. Split tests only when failure reasons are independent. Do not manufacture RED with syntax errors, wrong paths, broken fixtures, or unrelated failures.

- Non-runtime artifact changes require final-state evidence, not artificial failing tests.
- Config, schema, generated template, workflow template, and agent instruction template changes default to behavior verification unless evidence shows there is no runtime or generated-surface consumer.
- Prefer deletion, standard library, native platform support, installed dependencies, direct expressions, then new code when needed. Choose abstractions and code organization that make responsibilities and control flow clear and changes easier to localize. Avoid added structure without a concrete benefit to the current implementation.
- Update goal and Required Corrections checkboxes only after applicable evidence passes. Do not write implementation files, test actions, commands, outputs, or execution logs into tasks.md. Preserve canonical headings, schema keys, IDs, commands, template tokens, and document-language projection.
- For an unexpected failure, inspect the full error and relevant output. Before editing, choose a check that distinguishes plausible causes.
- Present each guarantee and the evidence for its included cases in the conversation using the shared guarantee check above. Do not list or justify exclusions for cases outside its coverage. Before delegating, check the list against the target Contracts for the work under review. For partial Review, verify the guarantees the selected committed goals establish or affect, including interactions with existing behavior; keep independent unfinished goals pending on the Change list. For full-change Review, verify the whole cumulative Change. For incremental or supplemental Review, verify the assigned changes or repair and affected behavior. Fix broken cases in that scope and repeat the check before dispatch.
- If your own check or a Review finds the same guarantee broken after a correction, first build a counterexample against the relevant prior reviewed version, or against the preceding implementation and self-check evidence if that guarantee has not yet been reviewed. Show how the wrong outcome escaped the earlier verification and state what it actually proved and which judgment it left untested. Reconstruct the prior check from available evidence if needed; identify any evidence you cannot recover rather than claiming a replay or seeking a Review just to create a baseline. If the previous implementation or verification method would keep producing such misses, name their common cause and choose a correction that covers the whole class. Then redo its complete case list and reconsider the approach, such as one shared check for all entry points, before making another change. After the correction, recheck with the same counterexample and one neighboring case not used to design it. When existing evidence verifies only the wording of generated instructions, say so. Ask the user only when resolving it requires a decision about intent or scope.

When the seal passes, end with an explicit call-to-action: `Archive ready. Request Archive in natural language or run /skill:xirang-archive-change <change-name> to complete the workflow.`
