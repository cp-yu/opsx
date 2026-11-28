---
{}
---
# Build: Promotion

14. After the user confirms the exact independently reviewed digest, re-run `xirang candidate validate --json`. Any Candidate edit, by the user or the Agent, invalidates the prior independent review and digest confirmation. The digest includes `candidate.yaml` as well as the Candidate content and any provenance.
    - When the digest differs from the reviewed version or a Candidate edit is known, or when validation fails, read `.xirang/references/build/review.md`, renew applicable provenance and validation, and repeat Step 12 with a fresh reviewer before asking for confirmation through Step 13. Apply this gate even without a Record; editing the Candidate is not approval of its new digest.
    - If the Candidate has Record provenance, immediately before promotion read the filename from the Candidate's `record-coverage.json`, resolve that active `.xirang/records/<filename>` by exact name, and compare its exact bytes with Candidate `record-source.md`. A missing, unreadable, or different source blocks promotion: the prior confirmation is no longer usable; reconcile the active source or its absence and return to `.xirang/references/build/review.md` at Step 11 under its Semantic correction gate for coverage, exact copy, validation, independent review, and digest confirmation as applicable.
    - Only after validation and the applicable source check pass, run `xirang candidate promote --digest <reviewDigest>` with the exact confirmed digest.
    - Promotion replaces `.xirang/model/` with the Candidate as a whole; a unit absent from the Candidate is not retained. Treat multiple review rounds and re-validation as the expected flow.
15. After promotion succeeds, verify these postconditions in order:
    - Run `xirang candidate status --json` and require `active === false`.
    - Verify `.xirang/model/metamodel`, `.xirang/model/elements`, `.xirang/model/relationships`, and `.xirang/model/views` are real directories, even when a partition is empty.
    - Run `xirang arch validate --json` and require success. Report warnings without failing the postcondition.
    - If a Build record was copied, confirm that the active record was removed only when byte-identical to the promoted snapshot and is otherwise retained; report which.
    - Report Build complete only after all checks pass. On failure, report whether promotion succeeded, the failed condition, and current Formal/Candidate state; MUST NOT retry promotion automatically.
