---
{}
---
# Build: Validation and review

**Semantic correction gate.** If any review or recovery step requires changing Candidate semantics, return to authoring and read `.xirang/references/build/authoring.md` before editing the Candidate. Repeat the Modeling Decision Gate if needed. After authoring, restart Step 11 with the revised Candidate and any applicable Record. This gate also applies when resuming review after a failed source or digest check; refreshing provenance alone does not require a return to authoring.

11. After all five layers exist, validate the complete Candidate and prepare any applicable Record provenance. If resolving a conflict or coverage rejection requires changing Candidate semantics, follow the Semantic correction gate.
    - When both provenance files are absent, run preliminary `xirang candidate validate --json` and fix errors. When either provenance file already exists and an applicable Build Record is available, renew coverage and the exact copy before final validation. A receipt without its source is an intermediate state and cannot supply a review digest. If provenance is incomplete and no applicable active Build Record is available, stop and reconcile its source or the documented no-Record decision before validation. The CLI is read-only and must not author or normalize semantics.
    - When an applicable active Build record exists, reload it under **Inputs and authority** and reconcile conflicts. Classify nature, decision, and applicability; resolve target-affecting pending issues and justify non-applicability or no effect. Excluded and informative material belongs in `build.md` or provenance, not invented Contract obligations. Read `.xirang/references/records/coverage.md` and apply its **Coverage gate** to the complete latest record and Candidate, then run `xirang record coverage <filename> --candidate --from <file> --json`. Resolve rejection before continuing; any source or Candidate change requires renewed coverage. Coverage must pass before source handoff.
    - After coverage is recorded, copy the exact active record bytes to the Candidate's `record-source.md` under **Output and handoff** below, including its required pre-copy path check on both fresh and resumed Candidates; `xirang candidate validate` checks coverage freshness and structure. Any failure blocks promotion readiness.
    - Run `xirang candidate validate --details --json` after copying. Retain the actual Formal comparison and diff, or the explicit unavailable reason, for independent review and final presentation. Do not reuse a pre-copy digest. The final `reviewDigest` includes `record-source.md` and `record-coverage.json`; review and user confirmation must use this final version. With no record, skip coverage and copying, not validation or independent review, and confirm the declared record decision on `build.md` before promotion readiness.
12. After deterministic validation succeeds, delegate one complete semantic review to a generic read-only subagent with a clean context.
    - Provide the absolute project root, Candidate root, `candidate.yaml`, `build.md`, any `record-source.md` and `record-coverage.json`, current `reviewDigest`, authorized scope, authority order, recorded user rulings, validation result, review checklist, and output contract.
    - Require the subagent to independently read candidate.yaml, build.md, all four Candidate partitions, any record-source.md and record-coverage.json, authority sources, and necessary project evidence. Main-Agent completion claims are not evidence.
    - Review authorization coverage, unauthorized durable semantics, hierarchy, Kinds, Definitions, Definition boundaries against parent/children/siblings, Contracts, Section boundaries, Acceptance Case confinement, Relationships, Authored Views, cross-level overlap, and exception provenance. When a record source exists, additionally require the subagent to independently recheck accepted normative content applicable to this Candidate, the reasons for non-applicability, and every pending entry's effect on the target. Do not force excluded or informative content into obligations. Independently of the recorded coverage result, report any accepted detail marked as placed that has no corresponding Candidate semantics, any unresolved pending decision affecting the target, and any Candidate obligation based only on an unconfirmed suggestion or unsupported claim. Check that the selected decomposition guidance is applied consistently and that the same sibling set does not mix responsibility, lifecycle, deployment, or implementation dimensions. Check that recovered legacy/formal content matches current behavior and does not resurrect retired vocabulary or recorded exclusions. Any Candidate modification invalidates the review.
    - Require one structured result with this exact contract:

```json
{
  "result": "PASS | FAIL",
  "findings": [
    {
      "severity": "BLOCKER | HIGH",
      "identity": "element-or-entry-identity",
      "issue": "problem",
      "authorityEvidence": ["path:line"],
      "correction": "required correction"
    }
  ],
  "coverage": {
    "metamodel": true,
    "elements": true,
    "relationships": true,
    "views": true,
    "build": true,
    "authority": true
  }
}
```

    - Only `BLOCKER` and `HIGH` findings fail the gate. If a review finding requires a semantic correction, follow the Semantic correction gate.
    - Any Candidate modification invalidates the review. Rerun `xirang candidate validate --details --json` to refresh the comparison and digest, and delegate another new clean-context subagent; never resume or reuse the previous review context.
    - If a clean-context subagent is unavailable, fail closed. Do not substitute author self-review or use `xirang-reviewer`.
13. After independent review passes, re-run `xirang candidate validate --json`.
    - When the digest differs from the reviewed version or a Candidate edit is known, or when validation fails, do not request confirmation. Return to Step 11 under the Semantic correction gate for applicable provenance and validation; repeat Step 12 with a fresh reviewer before requesting confirmation. Apply this gate even without a Record.
    - Before requesting digest confirmation, if the Candidate has Record provenance, read the filename from `record-coverage.json`, resolve that active `.xirang/records/<filename>` by exact name, and compare its exact bytes with Candidate `record-source.md`. Do not infer unchanged active bytes from Candidate validation.
    - A missing, unreadable, or different source invalidates the review and any prior digest confirmation. Do not request confirmation for that version. Reconcile the active source or the no-Record decision, then restart at Step 11 under the Semantic correction gate for applicable coverage, exact copy, validation, and independent review before requesting confirmation again.
    - Only after validation and the applicable source check pass, present the Project Root, Metamodel, hierarchy, Element Definitions, Element Contracts, Relationships, Authored Views, important confirmed decisions, Formal comparison, semantic-review result, and returned `reviewDigest` directly to the user, and ask the user to confirm that exact digest.

## Output and handoff

For a Candidate, record coverage against the active Build record, then copy its exact bytes to the Candidate's `record-source.md` beside `record-coverage.json`. Before copying, use `lstat` on the Candidate ancestors and on `record-source.md`: require real directories and an absent or regular-file destination. Reject symlinks (including dangling links) and non-regular files without following, replacing, or removing them, even on a resumed Candidate. Copy the raw bytes via an exclusively created temporary file in the verified Candidate directory and rename it into place; never write through the destination. Preserve the active record; do not rewrite the snapshot from CLI output. Validate the Candidate after copying, and use that version for review and confirmation. The source and receipt must both exist when using a Record. Recording coverage before the copy is allowed, but a receipt alone cannot produce a review digest. If validation reports changed bytes, stale coverage, or mismatched structure, reconcile the affected source or Candidate and repeat coverage and copying. Promotion retains both files in Build history, outside the formal partitions, and cleans up the active Build record only after success and only if its bytes match the promoted snapshot.

Read `.xirang/references/build/promotion.md` only after the user confirms promotion.
