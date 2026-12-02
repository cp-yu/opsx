---
name: "xirang-propose"
description: "Create or update a complete Change with the user: organize the actual draft, resolve local gaps, and review it according to complexity before implementation."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Propose a new change or update an existing change by organizing the actual draft with the user. Reuse the confirmed design, discuss ideas and gaps discovered while writing, and complete the Semantic Delta and Change Plan for implementation. Explore maintains the intermediate design and feasibility evidence; Propose writes and reviews the complete Change without inventing material decisions.

## Readiness boundary

Before creating or updating Change artifacts, apply Documentation and gap handling to identify decisions requiring user judgment. Complete the necessary read-only discovery and permitted record maintenance, then stop for any unresolved material decision requiring user judgment that affects this target.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.propose --json`. Apply only this stage's rules under common's configuration scope.

A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/model/business-specification.md`.

When designing verification, changing tests or reviewing test evidence, read project-root file `.xirang/references/testing/test-quality.md`.

Before navigating or interpreting the Semantic Model, read project-root file `.xirang/references/model/context.md`.

Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/model/authoring.md`.

Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

## Workflow Stage

| Aspect | Value |
|--------|-------|
| **Stage** | `PROPOSE` - Artifact generation (no implementation) |
| **Allowed** | Generate proposal, design, tasks, and four-partition Semantic Delta units in .xirang/changes/<name>/; maintain the shared design record through `xirang record` under its confirmation rules; bind applicable records to the selected Change and record their coverage |
| **Forbidden** | Implement code, modify the formal model, or write project files outside the selected Change except CLI-managed Design Record maintenance, binding and coverage |

## Confirmed design inputs

Load `.xirang/references/records/use.md` at entry. It owns record discovery, confirmation authority, reload/selective reads and user-facing presentation. When selecting or binding an applicable Change-context record, load `.xirang/references/records/compile.md`. Before writing or revising a record, load `.xirang/references/records/write.md`. Follow **User-facing record presentation** in `.xirang/references/records/use.md` at record loads and after updates. A record is formation evidence, not a complete Delta.

## Documentation and gap handling

- **Evidence and judgment**: Reuse confirmed decisions and still-applicable evidence. Before recommending an approach or treating it as ready, independently assess whether it is feasible and can achieve the intended outcome within the constraints. Obtain missing evidence and check its reliability and applicability; state your assessment and key reasons.
- **Local detail and faithful writing**: independently resolve local model organization from confirmed intent and modeling rules, handle minor details within the agreed scope and approach, organize cases, and correct expression or derivation errors; preserve the user's clear wording when it remains appropriate in the target model. Before presenting a draft and after a local revision, compare authored branch outcomes, defaults, error results, and restrictions with the confirmed source: check the triggering condition, action, affected operation or state, time boundary, and result. If the wording requires or forbids an outcome the source leaves open, identify that difference instead of treating it as a paraphrase. Remove unintended strengthening; use Decision gap when completing the target requires a substantive choice. A ruling limited to one local edit does not confirm other draft additions. Do not ask the user to fix an Agent writing error when the confirmed design already determines the answer. When a guarantee's reach depends on entry points, input forms or environments, state in its Contract or design decision which it covers and which it excludes, so Apply and Review need not guess its reach.

  A guarantee's coverage is open-ended when covering it would require enumerating combinations of an external format's or natural language's features rather than a finite set of entry points, input forms, states and environments. Open-ended coverage cannot be handled completely: bound it instead of enumerating cases.

  Bound it in the Contract or design decision yourself; when bounding would change a confirmed commitment or the user's intent is unclear, treat it as a Decision gap.
- **Decision gap**: when completion would change a confirmed commitment, expand scope, or settle a material business or architecture trade-off, explain the gap and alternatives, recommend with reasons, then ask one focused question and wait before writing the choice as settled. Discuss and confirm small content or approach adjustments within Propose and update the shared record under its permission rules; a design discussion or record revision alone does not require changing workflow. For a gap needing a stage decision, use **Stage handoff** below. A direct-Propose request, a request not to ask questions, or a readiness override does not supply a missing decision; report the blocker instead of guessing.
- **Propagation and disclosure**: after confirmation, record the decision through the shared protocol. Once the target Change is selected, load the compilation reference if not available and bind the newly applicable Record to the selected Change before continuing, including the first Record created during drafting or review. Then reconcile the affected Delta and Plan together. Do not hide new observable behavior solely in design or tasks. Reconcile permitted minor observable details into the Contract and Plan and disclose their basis and locations, without labeling them as user confirmations; if retained for later discussion, they remain pending. Track Propose’s own additions as it drafts or revises the Change, for review disclosure; do not create a supplement ledger or add authorship/confirmation status to normative Contract text. Disclosure does not replace prior confirmation for material decisions.

## Stage handoff

Use this decision table for design gaps in Propose. Feasibility experiments, a direction that needs reconsideration, and substantial redesign are `substantial-gap`. While a material decision is unresolved, do not write dependent content. Independent user requests to change stages follow common's stage entry rule.

| Design gap | Explore authorization | Action |
| --- | --- | --- |
| `isolated-gap` | `any-authorization` | `confirm-in-propose` — resolve the gap in the current stage. |
| `substantial-gap` | `explore-not-authorized` | `recommend-explore-and-pause` — stay in Propose and wait for the user's decision. |
| `substantial-gap` | `explore-authorized` | `enter-explore` — switch with the user's authorization and apply the Explore entry rules. |

Examples for the readiness summary (not new routing rules): confirm an isolated decision here or recommend `/skill:xirang-explore` for substantial design work.

## Flow

1. Resolve a provisional kebab-case change ID. Ask one focused question when the requested change itself is unclear. Report status only at readiness, blocker, and final-summary points; do not emit per-artifact progress updates. Discuss decision gaps under **Documentation and gap handling**.
2. Gather read-only evidence before any write.
   - Run `xirang list --json` and inspect relevant existing change artifacts when present.
   - Run `xirang record list --json`. Select records under the compilation reference and apply the shared **Inputs and authority** protocol to each complete latest record, Summary, and current context. Unresolved conflicts and pending decisions affecting the target block Formation. With no record, check for an explicit user exemption or a statement that this design has no normative content; obtain an undeclared record decision here before compiling. Do not infer exemption or create an empty record.
   - Load the formal Xirang Semantic Model through the shared context above.
   - Follow shared Semantic Model context: search finite candidates, use outline and impact for navigation, then query selected Declarations and needed Contracts. Do not expand every impact result. Recover global understanding with markdown outline and selected reads; use snapshot only when those are insufficient or model diagnostics require it.
   - Use implementation evidence only where needed to resolve current behavior or lowering constraints.
3. Assess semantic readiness.
   - Reuse a confirmed, still-current `Design Summary` when the conversation contains one, and state that it is being reused. Route architecture decisions to proposal Architecture Source, `design.md`, and the Declaration, Relationship, Metamodel, and View Delta units; route testing strategy to `design.md` and goal-level verification directions to `tasks.md`; Apply chooses concrete test work; route risk and trade-off decisions to `design.md`.
   - Otherwise establish the problem, intended outcome, constraints, impact scope, approach and verification method through project evidence and focused questions, without treating a supplied approach as complete intent. Resolve material gaps, including Semantic Delta decisions across Definition, Contract and structural scope. Multi-subsystem scope is evidence, not an automatic Explore requirement; report a gap only when it cannot form one coherent change scope.
   - If readiness is incomplete, list the concrete missing items and use **Stage handoff**. Apply the Readiness boundary before any Change artifact write; CLI-managed record maintenance follows the shared confirmation rules.
   - If the user explicitly overrides the readiness recommendation, continue within that authorization, but the override does not authorize guessing source decisions. Ask one focused question at a time for every unresolved material behavior or architecture decision before authoring dependent content.
   - For an existing change, assess readiness from existing artifacts, current input, the confirmed Design Summary, formal source, and implementation evidence together.
   - Keep readiness, missing-item, and override state in the conversation only; do not copy it into change artifacts.
4. Resolve change identity after readiness passes or is explicitly overridden.
   - If the user explicitly requests a new change and the ID is unused, run `xirang new change "<name>"`.
   - If the user explicitly requests a new change and the ID already exists, stop and ask for a different ID. Do not overwrite, continue, or synthesize an alternative ID.
   - If the user explicitly requests an existing change, update that change in place without asking for another ID.
   - If intent is ambiguous and the ID exists, ask whether to update the existing change or create an independent new change; in non-interactive mode, fail and request an explicit choice.
   - Run `xirang status --change "<name>" --json` for `applyRequires`, artifact order, dependencies, and schema.
   - Bind the selected records under the compilation reference.

Once preparation passes, read `.xirang/references/propose/drafting.md`. When all artifacts are complete, read `.xirang/references/propose/closing.md`.

## Artifact Contract

Before authoring, follow common’s effective configuration and document-language rules.

Tasks use a single goal-level checklist. Each goal states the intended outcome and references its target Contract Sections. Apply determines files, tests, commands, and technical ordering from repository evidence. Only explicit user-required ordering is encoded in goal order.
