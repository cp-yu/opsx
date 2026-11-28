---
{}
---
# Snack: Reconcile

8. Reconcile `proposal.md`.
   - Read `.xirang/references/artifacts/proposal.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact proposal --select proseLanguage --select context --select rules --json`.
   - Reconcile `## Source Impact` from the Contract and structural scopes of one Semantic Delta. Keep the compatible Behavior Source and Architecture Source headings and reference Elements by `identity`.
   - Reuse the confirmed Contract scope as the Element Contract delta input; preserve `## Why`, `## What Changes`, `## Source Impact`, and `## Impact`.
   - If the proposal already matches evidence and source impact, leave it unchanged.
9. Reconcile Element Contract deltas in `elements/<identity>.md`.
   - Read `.xirang/references/artifacts/semantic-delta.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact semantic-delta --select proseLanguage --select context --select rules --json`.
   - Create or update only the identities declared by the Contract scope. The default unit name is `<identity>.md`; a file name expresses nothing, so deviating from the default changes no model semantics.
   - Follow returned `## ADDED Sections`, `## MODIFIED Sections`, and `## REMOVED Sections` rules with exact title matching. Express a rename as REMOVED old Section plus ADDED new complete Section. Preserve unrelated current delta content.
10. Reconcile simplified `design.md`.
   - Read `.xirang/references/artifacts/design.md` (Definition, Guidance, Template), then query current authoring configuration with `xirang config project --artifact design --select proseLanguage --select context --select rules --json`.
   - Preserve Context, Goals / Non-Goals, Decisions, and Risks / Trade-offs. Mark inferred content `[INFERRED FROM CODE]` and unresolved decisions `[REVIEW NEEDED]`.
11. Reconcile the structural Delta units only after structural impact is resolved. Leave those partitions empty when the structure is confirmed unchanged; author validated Entries otherwise.
   Before writing Semantic Delta units, read project-root file `.xirang/references/artifacts/semantic-delta.md` (Definition, Guidance, Template).
   - Distinguish Section Entries in an Element unit body from the Declaration Entry in its frontmatter.
12. Do NOT generate `tasks.md` (code is already implemented).
13. Run `xirang validate --change "<name>" --preview --json` and review the effective-diff entries against implementation evidence before completion. On ERROR/WARNING, repair once from artifact guidance, rerun the command, review the final preview, and report the final result.
14. Finish with the output hints. Do NOT generate a presentation artifact or run a separate Diff command.

## Output Hints

⚠️ Generated specs are based on code inference. Review items marked [REVIEW NEEDED]

1. **Quick archive**: `xirang archive "<change-name>" --quick` applies the validated Delta and archives the Change while skipping the Quality Seal gate. Offer it as an option, not authorization to run it.
2. **Continue development**: review change → modify code → invoke the `xirang-snack` skill again through your Agent tool → continue iterating
