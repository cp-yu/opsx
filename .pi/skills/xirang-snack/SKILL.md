---
name: "xirang-snack"
description: "Quick code-first artifact reconciliation: from already-written code, conditionally create or update proposal + simplified design + the four-partition Semantic Delta using available code-change evidence. Use after iterative coding to back-fill Xirang artifacts without redoing propose→apply. Does not generate tasks.md."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Reconcile Xirang artifacts from already-written code (code-first artifact reconciliation, reverse of propose/apply).

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.snack --json`. Apply only this stage's rules under common's configuration scope.

A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/xirang-business-specification-standard.md`.

Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/xirang-semantic-authoring.md`.

Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

Treat `proposal.md`, `design.md`, and the Delta units under `{metamodel,elements,relationships,views}/` as conditional artifacts: create them when missing, update them when stale or inconsistent, and leave them unchanged when current.

## Input

- Optional `<change-name>` (kebab-case).
- Default to creating a new change. If no name is supplied, derive a new kebab-case change ID from the implementation evidence; if the evidence cannot produce a clear ID, ask the user for a change ID instead of guessing. Confirm that the ID is unused with `xirang list --json`.
- Update an active change only when the user explicitly asks to update the current or an existing change. Supplying an existing change ID does not by itself select update mode.

## Flow

Use each artifact reference in Definition, Guidance, Template order. Keep static guidance, selected configuration, dependency status and target content separate; do not copy non-artifact inputs into artifacts.

1. Resolve change name and reconcile mode.
   - In the default new-change mode, if `.xirang/changes/<name>/` does not exist, run `xirang new change "<name>"` and create only artifacts required by evidence. If the ID already exists, stop and ask for a different ID; do not update it or synthesize an alternative ID.
   - In update mode, use the explicitly named change. If the user explicitly asks to update the current change without naming it, run `xirang list --json` and reuse the single active change; if multiple or none exist, ask which existing change to target.
   - Before updating, read the current proposal, design, and Delta units; classify each as **missing**, **stale**, **inconsistent**, or **current** and preserve unrelated human-authored content.
2. Load the shared Xirang Semantic Model context.
Before navigating or interpreting the Semantic Model, read project-root file `.xirang/references/xirang-model-context.md`.
3. Collect code-change evidence from conversation context plus `git diff --cached`, `git diff HEAD`, other available working-tree/staged diffs, and user-selected commit/range diffs. `git diff` is one evidence source among several and MUST NOT be treated as the only valid source. Treat natural-language commit/range selectors as agent-parsed evidence selectors, not Xirang CLI flags. Mark conflicts or uncertainty `[REVIEW NEEDED]`.
4. Map changed symbols/files to current Semantic Model context.
   - Use Element `identity` values, refinement, Element Contracts, and relationships.
   - CodeGraph MAY accelerate symbol/call/import discovery; otherwise use ACE, `rg`, and `read`. Never read `.codegraph/codegraph.db`.
   - Treat code locations and call/import edges as implementation evidence, not as proof that the Xirang Semantic Model must change. Do not create elements from uncertain file-name inference.
5. Determine Element Contract impact.
   - Select only the candidate Element identities whose current Contracts are needed, then run one batch `xirang arch query <selected-identities...> --contract --json` and keep their current Sections.
   - Add an identity to **Modified Specs** only when the observable Sections of its Element Contract change. Add it to **New Specs** only for genuinely new observable behavior not governed by an existing Element Contract.
   - An optional-contract Element without a Contract does not by itself require a new one; mark missing coverage `[REVIEW NEEDED]`.
   - Behavior-preserving refactors create no Contract delta; later verification directions reference the responsible formal Contract Section.
6. Determine structural impact.
   - Declare impact only when Element Declarations, refinement, Relationships, Kinds, or Views change.
   - Reconcile a Definition only when user intent, existing semantic artifacts, or other authoritative evidence establishes its complete concept identity and scope boundary. Do not infer a Definition from file names, symbols, imports, or call relationships; when the required conceptual boundary is unresolved, stop and ask one focused question instead of guessing.
   - Implementation-only movement, symbol renaming, helper extraction, and mechanical call/import changes do not by themselves change the structure. Treat file moves, symbol renames, imports, or calls as mechanical evidence and do not invoke decomposition guidance for them.
   - Apply the Structural Decomposition Guidance only when conversation context, the Xirang Semantic Model, and authorized evidence requires a new or reorganized durable hierarchy.
   - If decomposition guidance suggests structure that exceeds user intent or authoritative evidence, do not write the suggested structure; mark the decision for user confirmation.
   - If required decomposition guidance is unavailable or insufficient, stop structural reconciliation and report its logical name instead of guessing or falling back.
   - If no structural fact changes, set the compatible Architecture Source scope to `None`. If impact remains unresolved, stop and ask one focused question; do not write structural Delta units or claim reconciliation complete.
7. Reconcile the Contract and structural scopes as one Semantic Delta; both address the same Element identity space.
8. Reconcile `proposal.md`.
   - Read `.xirang/references/xirang-artifact-proposal.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact proposal --select proseLanguage --select context --select rules --json`.
   - Reconcile `## Source Impact` from the Contract and structural scopes of one Semantic Delta. Keep the compatible Behavior Source and Architecture Source headings and reference Elements by `identity`.
   - Reuse the confirmed Contract scope as the Element Contract delta input; preserve `## Why`, `## What Changes`, `## Source Impact`, and `## Impact`.
   - If the proposal already matches evidence and source impact, leave it unchanged.
9. Reconcile Element Contract deltas in `elements/<identity>.md`.
   - Read `.xirang/references/xirang-artifact-semantic-delta.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact semantic-delta --select proseLanguage --select context --select rules --json`.
   - Create or update only the identities declared by the Contract scope. The default unit name is `<identity>.md`; a file name expresses nothing, so deviating from the default changes no model semantics.
   - Follow returned `## ADDED Sections`, `## MODIFIED Sections`, and `## REMOVED Sections` rules with exact title matching. Express a rename as REMOVED old Section plus ADDED new complete Section. Preserve unrelated current delta content.
10. Reconcile simplified `design.md`.
   - Read `.xirang/references/xirang-artifact-design.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact design --select proseLanguage --select context --select rules --json`.
   - Preserve Context, Goals / Non-Goals, Decisions, and Risks / Trade-offs. Mark inferred content `[INFERRED FROM CODE]` and unresolved decisions `[REVIEW NEEDED]`.
11. Reconcile the structural Delta units only after structural impact is resolved. Leave those partitions empty when the structure is confirmed unchanged; author validated Entries otherwise.
   Before writing Semantic Delta units, read project-root file `.xirang/references/xirang-artifact-semantic-delta.md` (Definition, Guidance, Template).
   - Distinguish Section Entries in an Element unit body from the Declaration Entry in its frontmatter.
12. Do NOT generate `tasks.md` (code is already implemented).
13. Run `xirang validate --change "<name>" --preview --json` and review the effective-diff entries against implementation evidence before completion. On ERROR/WARNING, repair once from artifact guidance, rerun the command, review the final preview, and report the final result.
14. Finish with the output hints. Do NOT generate a presentation artifact or run a separate Diff command.

## Output Hints

⚠️ Generated specs are based on code inference. Review items marked [REVIEW NEEDED]

1. **Quick archive**: `xirang archive "<change-name>" --quick` applies the validated Delta and archives the Change while skipping the Quality Seal gate. Offer it as an option, not authorization to run it.
2. **Continue development**: review change → modify code → run `/skill:xirang-snack` again → continue iterating

## Artifact Contract

Before authoring, follow common’s effective configuration and document-language rules.

Preserve canonical headings, IDs, schema keys, paths, commands, and code identifiers.
