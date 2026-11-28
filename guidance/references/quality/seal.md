---
{}
---
# Apply Step 5: Seal

If applicable Review findings or rulings are not established, or a QUESTION remains unresolved, complete the QUESTION gate in `.xirang/references/quality/review-findings.md` before recording Seal, including on resumed or direct entry. When the findings and rulings are established and none remains unresolved, proceed without loading that reference.

When sealing a wording clarification with no retained Opt changes, follow the wording decision in `.xirang/references/quality/wording-clarification.md` with stage=seal. Use the verified clarification commit B and its current verification evidence, not the original reviewed commit A or a disposition reason. On resumed or direct entry, pending edits or later unverified work that affect the intended delivery make B's old evidence insufficient, even when B still exists. Return to verification or Review before Seal. Ignore Quality-JSON-only bookkeeping changes when checking evidence applicability. This does not add a CLI restriction on Seal commit selection.

Run xirang quality seal <change-name> using the generated Seal schema. Seal requires a passing latest full-change Review, no failing latest Review for any reviewKind, an explicit Opt disposition and your positive canRun/testsExpectedToPass declarations for an existing Git commit. After a change-producing Opt, Seal additionally requires a later full-change/incremental PASS: its recordedRevision must exceed the last changed delivery, its commit must equal the result or be a Git descendant, and Seal must bind that reviewed commit. Neither supplemental nor clarification covers cumulative optimization. Keep unresolved FAIL gates. Only Quality record commits advancing HEAD do not change the evaluated implementation commit. Seal does not run tests or compare the commit with HEAD/workspace.

After Seal succeeds, Archive may run its independent gates. Do not separately commit Quality JSON before Seal or Archive; include it in the normal Git handoff. A rejected payload or revision conflict requires reading status and reconciling before retry.
