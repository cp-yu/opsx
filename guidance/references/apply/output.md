---
{}
---
# Apply Step 6: Output

Report schema, progress, current task and completed tasks this session, then the actual sealed/archive-ready status. Distinguish the required full-change Review, any incremental or supplemental Review actually performed and its reviewKind/result, and no-change deliveries that added no Review obligation, preserving any earlier cumulative obligation. Summarize retained optimization benefits, actual test evidence, abandoned attempts/reasons/treatment, remaining issues and the final verification basis. List each opportunity the Optimizer reported but you did not implement, with its expected benefit and your reason, even when Opt retained no changes. When Opt was not performed, state why. Do not present an unperformed Review as PASS or hide failed attempts behind retained gains.

Continue Archive from the same Apply workspace. Apply MUST NOT switch branches or remove the worktree; Archive owns branch return and isolation cleanup. Keep edits minimal, use Node path handling for generated paths, update task checkboxes only after evidence passes and preserve canonical artifact headings/tokens and configured document language projection.

## Stage handoff

Use this decision table for default delivery. Archive still runs its own entry checks. Quick delivery and abandonment are not implied by any row.

| Seal | User authorization | Action |
| --- | --- | --- |
| `missing-seal`, `invalid-seal` | `any-authorization` | `stop-default-delivery` — do not announce readiness or start default Archive. |
| `valid-seal` | `apply-only` | `offer-natural-language-or-skill` — give the handoff below without starting Archive. |
| `valid-seal` | `archive-authorized-in-same-request`, `archive-already-authorized-separately` | `enter-archive-without-reasking` — proceed to Archive under the existing authorization. |

> Archive ready. Request Archive in natural language or invoke the `xirang-archive-change` skill with `<change-name>` to complete the workflow.
