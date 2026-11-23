---
name: "xirang-build"
description: "Build or rebuild the project Xirang Semantic Model as one reviewed Candidate."
license: "MIT"
compatibility: "Requires xirang CLI with candidate commands."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Build the project Xirang Semantic Model from user-authorized intent and evidence.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.build --json`. Apply only this stage's rules under common's configuration scope.

A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/xirang-business-specification-standard.md`.

Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/xirang-semantic-authoring.md`.

Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

Before writing Candidate model units, read project-root file `.xirang/references/xirang-model-notation.md`.

Before authoring, follow common’s configuration-use rules and query the effective configuration fields needed for this Build. Reuse current guidance and configuration.

## Confirmed design inputs

MUST read `.xirang/references/xirang-design-record.md` before using or creating a design record or checking the source's record decision, and `.xirang/references/xirang-design-record-compilation.md` before compiling a record into the Candidate. Apply the maintenance reference’s **User-facing record presentation** rules when reading or updating a record. Build uses its own instance of the shared schemaVersion 4 record: pending material is not confirmation, and only the user decides accepted/excluded or permits substantive revisions to confirmed entries and structure. Record confirmed decisions immediately and follow the shared user-facing delta report. A Build record may exist before Candidate initialization; this does not authorize Candidate writes or add a Design Summary stage. With no record, require the declared exemption or absence of normative content on `build.md`; an undeclared absence blocks promotion readiness.

## Workflow

1. Run `xirang record list --json`. For an applicable Build record, follow the shared **Inputs and authority** protocol. If the active Candidate already holds `record-source.md` and `record-coverage.json`, read them as provenance only after confirming real Candidate directories and regular non-symlink files; stop on an unsafe path. A later change to the active record requires renewed coverage and a fresh copy. Confirm that the project has been prepared with `xirang setup`, then run `xirang candidate status --json`.
2. If a Candidate is active, use `xirang candidate status --details --json` when inventory is needed and present its current baseline and status. Ask the user to choose either to continue the active Candidate or explicitly authorize discarding it and initialize a replacement. If the user chooses to continue, preserve the active Candidate and skip Candidate initialization. Build MUST NOT silently continue, discard, or replace an active Candidate.
3. Ask the user to choose the exploration scope: whole project, code and tests, documentation and current Xirang, or custom paths and rules.
4. Detect whether subagents are available in the current environment. If they are, ask the user which model the subagent should use for the work ahead; content placement and rewriting are semantic choices that need agent support, not mechanical copying.
5. Only initialize when no Candidate is active or the user explicitly authorizes replacement. Resolve the Candidate baseline before authoring any Build file, summarize the Semantic Model when it exists, ask the user to choose the starting point, then run exactly one applicable command:
   - `xirang candidate init --from current`
   - `xirang candidate init --from clean`
   - `xirang candidate init --from-path <path>`
6. After initialization succeeds or active-Candidate continuation is confirmed, write `.xirang/candidate/build.md` with the authorized scope, authority order, current requirements, and explicit exclusions. Current user requirements have highest priority.
7. Explore the authorized scope in any useful order. Code, tests, documents, configuration, Git history, and current Xirang are evidence only unless the user explicitly designates them as source of truth. Subagents MAY accelerate read-only exploration.
8. Run the conditional Modeling Decision Gate after exploration and before the first Candidate hierarchy write. Apply the Structural Decomposition Guidance before choosing or confirming a hierarchy dimension.
   - Ask only when multiple reasonable choices would change identity, hierarchy, Contract, Kind, Relationship, or Authored View semantics. Do not block on implementation details or wording preferences that cannot change the target Semantic Model.
   - Resolve decisions in dependency order: authority conflicts → Element identity and boundaries → hierarchy → Metamodel → Contracts → Relationships → Authored Views.
   - Present bounded options with trade-offs and ask one decision at a time. If no semantic choice remains, continue without asking.
   - For decisions made at this gate, append only exception provenance to `build.md`: user rulings, authority-conflict resolutions, non-obvious evidence choices, and explicit exclusions. Record each decision, evidence, and affected scope; do not create a Section provenance matrix. This limits decision logging, not the scope, source summaries, or informative notes required by other steps.
9. Author the Candidate breadth-first across the whole model: Metamodel → Element Declarations, hierarchy, and Element Definitions → Element Contracts → Relationships → Authored Views. Compile only accepted normative record content applicable to this Candidate; preserve concrete examples, numbers, exceptions, and timing under the shared Writing rules. Resolve pending decisions affecting this target before treating dependent design as settled; excluded and informative material supplies necessary context, not invented obligations.
   - Write `.xirang/candidate/{metamodel,elements,relationships,views}/` in the unit notation above. Complete and review each Definition independently before authoring its Contract; reject a Definition when its concept boundary conflicts with its parent, children, or siblings. An Element Contract is the body of its Element unit, so one Element has at most one Contract; whether a Contract is required comes from the `contract` field of its Element Kind.
   - Element Kind is a project-defined semantic label, not a hierarchy constraint: prefer the most specific existing Kind that accurately expresses the Element; when none does, add or refine a Kind through the Metamodel instead of weakening the Element's meaning. Do not default to a generic Kind merely because it validates. Any Kind may appear at any depth, and a parent's Kind does not restrict its children's Kinds. Hierarchy expresses abstraction→refinement only.
   - Check each completed layer with focused Agent inspection. Do not require full `candidate validate` for an intentionally incomplete intermediate layer.
   - If a later layer exposes an earlier defect, correct the affected layer and recheck every dependent later layer without rewriting unrelated layers.
10. When legacy documents or the formal model contain still-current behavior missing from the Candidate, recover it as authored semantic content. Deciding where each piece belongs (which Element, which hierarchy level, which Contract Section) is a semantic choice that requires model understanding: an Agent selects the placement, it is not derived by file name, heading match, or programmatic mapping. Copying content verbatim MAY be done directly; any rewriting or migration (including vocabulary migration: `spec` → `contract`, `architecture-delta.c4` → four-partition Semantic Delta, `.opsx` → `.xirang`) MUST go through a subagent when one is available, using the model the user selected when subagents were confirmed. Keep already-covered content, never resurrect retired behavior (for example: architecture-delta.c4 persistence, Spec store/registry/frontmatter, `xirang change/spec/diff` command groups, standalone Delta sync or `--no-sync`, impact-sweeper, scenario operation-label acceptance), and record which sources were covered, added, and retired in `build.md`.
11. After all five layers exist, reload the complete latest record under **Inputs and authority**, reconcile conflicts, and apply the shared **Coverage gate** to current record → complete Candidate. Classify nature, decision, and applicability; resolve target-affecting pending issues and justify non-applicability or no effect. Excluded and informative material belongs in `build.md` or provenance, not invented Contract obligations. Coverage must pass before source handoff.
    - When both provenance files are absent, run preliminary `xirang candidate validate --json` and fix errors. When either provenance file already exists and an applicable Build Record is available, renew coverage and the exact copy before final validation. A receipt without its source is an intermediate state and cannot supply a review digest. If provenance is incomplete and no applicable active Build Record is available, stop and reconcile its source or the documented no-Record decision before validation. The CLI is read-only and must not author or normalize semantics.
    - When an active Build record exists, apply the shared **Coverage gate** to the complete latest record and Candidate, then run `xirang record coverage <filename> --candidate --from <file> --json`. Resolve rejection before continuing; any source or Candidate change requires renewed coverage.
    - After coverage is recorded, copy the exact active record bytes to the Candidate's `record-source.md` under the compilation reference's **Output and handoff**, including its required pre-copy path check on both fresh and resumed Candidates; `xirang candidate validate` checks coverage freshness and structure. Any failure blocks promotion readiness.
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

    - Only `BLOCKER` and `HIGH` findings fail the gate. Correct a finding or return to the Modeling Decision Gate as appropriate.
    - Any Candidate modification invalidates the review. Rerun `xirang candidate validate --details --json` to refresh the comparison and digest, and delegate another new clean-context subagent; never resume or reuse the previous review context.
    - If a clean-context subagent is unavailable, fail closed. Do not substitute author self-review or use `xirang-reviewer`.
13. Present the Project Root, Metamodel, hierarchy, Element Definitions, Element Contracts, Relationships, Authored Views, important confirmed decisions, Formal comparison, semantic-review result, and returned `reviewDigest` directly to the user.
14. Before promotion, if the Candidate has Record provenance, read the filename from its `record-coverage.json`, resolve that active `.xirang/records/<filename>` by exact name, and compare its exact bytes with Candidate `record-source.md`. Do not infer that the active Record is unchanged from Candidate validation. A missing, unreadable, or different source blocks promotion: reconcile the active source or its absence, then restart coverage, exact copy, validation, independent review, and digest confirmation as applicable. Repeat the applicable coverage steps after a source or target revision. Re-run `xirang candidate validate --json`. Any Candidate edit, by the user or the Agent, invalidates the prior independent review and digest confirmation. The digest includes `candidate.yaml` as well as the Candidate content and any provenance. When the digest differs from the reviewed version or a Candidate edit is known, refresh the comparison with `xirang candidate validate --details --json`, then repeat Step 12 with a fresh reviewer before asking for confirmation. Apply this gate even without a Record; editing the Candidate is not approval of its new digest. Present the fresh independently reviewed digest for confirmation. Only after the user confirms that exact version, repeat the active-source byte comparison immediately before calling `xirang candidate promote --digest <reviewDigest>`. If that comparison fails, take the same restart path; the prior confirmation is no longer usable. Promotion replaces `.xirang/model/` with the Candidate as a whole; a unit absent from the Candidate is not retained. Treat multiple review rounds and re-validation as the expected flow.
15. After promotion succeeds, verify these postconditions in order:
    - Run `xirang candidate status --json` and require `active === false`.
    - Verify `.xirang/model/metamodel`, `.xirang/model/elements`, `.xirang/model/relationships`, and `.xirang/model/views` are real directories, even when a partition is empty.
    - Run `xirang arch validate --json` and require success. Report warnings without failing the postcondition.
    - If a Build record was copied, confirm that the active record was removed only when byte-identical to the promoted snapshot and is otherwise retained; report which.
    - Report Build complete only after all checks pass. On failure, report whether promotion succeeded, the failed condition, and current Formal/Candidate state; MUST NOT retry promotion automatically.

## Guardrails

- The Candidate is one complete Semantic Model, authored and reviewed as a whole.
- `build.md` is temporary compilation scaffolding, not durable semantic source. The exact `record-source.md` and `record-coverage.json` are retained in Build history, never promoted into formal partitions.
- The breadth-first authoring order does not impose a fixed evidence scan order.
- Do not infer hierarchy, behavior, or relationships from paths, imports, calls, passing tests, or implementation existence alone.
- Do not modify formal `.xirang/model/` before digest-confirmed promotion.
- Build and promotion provide no guarantee that Git status or index remain unchanged.
- Preserve canonical identities, paths, commands, and schema keys.
