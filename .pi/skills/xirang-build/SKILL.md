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

A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/model/business-specification.md`.

Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/model/authoring.md`.

Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

Before authoring, follow common’s configuration-use rules and query the effective configuration fields needed for this Build. Reuse current guidance and configuration.

## Confirmed design inputs

At entry, read `.xirang/references/records/use.md`. Before writing or revising a record, read `.xirang/references/records/write.md`. Follow **User-facing record presentation** in `.xirang/references/records/use.md` when reading or updating a record. Build uses its own instance of the shared schemaVersion 4 record: pending material is not confirmation, and only the user decides accepted/excluded or permits substantive revisions to confirmed entries and structure. Record confirmed decisions immediately and follow the shared user-facing delta report. A Build record may exist before Candidate initialization; this does not authorize Candidate writes or add a Design Summary stage. With no record, require the declared exemption or absence of normative content on `build.md`; an undeclared absence blocks promotion readiness.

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

On resume, determine the current phase first. Continue preparation here if needed; otherwise load only the applicable reference. After preparation, read `.xirang/references/build/authoring.md` to author the Candidate. If resuming validation and review, read `.xirang/references/build/review.md`. For promotion after user confirmation, read `.xirang/references/build/promotion.md`.

## Guardrails

- The Candidate is one complete Semantic Model, authored and reviewed as a whole.
- `build.md` is temporary compilation scaffolding, not durable semantic source. The exact `record-source.md` and `record-coverage.json` are retained in Build history, never promoted into formal partitions.
- The breadth-first authoring order does not impose a fixed evidence scan order.
- Do not infer hierarchy, behavior, or relationships from paths, imports, calls, passing tests, or implementation existence alone.
- Do not modify formal `.xirang/model/` before digest-confirmed promotion.
- Build and promotion provide no guarantee that Git status or index remain unchanged.
- Preserve canonical identities, paths, commands, and schema keys.
