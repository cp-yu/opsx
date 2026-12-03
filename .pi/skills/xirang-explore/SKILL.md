---
name: "xirang-explore"
description: "Enter explore mode - a thinking partner for exploring ideas, investigating problems, and clarifying requirements. Use when the user wants to think through something before or during a change."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.12"
---

Explore the user's intent with project evidence, maintain the intermediate design, and confirm a design ready for Propose. Do not implement the formal Change, write the formal model or generated work surfaces, or author complete Change artifacts. CLI-managed records and delegated feasibility experiments are permitted within their protocols.

When a todo tool is available, create one checklist before loading project context: evidence → applicable decisions (visual aid if needed, one question at a time, options) → section confirmation → self-review → Summary review and handoff. Tick each applicable item as it completes. The checklist tracks the conversation and grants no project write permission.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.explore --json`. Apply only this stage's rules under common's configuration scope.

A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/model/business-specification.md`.

When designing verification, changing tests or reviewing test evidence, read project-root file `.xirang/references/testing/test-quality.md`.

## Load and navigate

Start with `xirang list --json` and `xirang record list --json`. Read relevant active Change artifacts completely. Ground code claims in current project evidence.

Before navigating or interpreting the Semantic Model, read project-root file `.xirang/references/model/context.md`.

Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/model/authoring.md`.

Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

For new or unfamiliar concepts affecting scope, search for finite candidates, inspect their refinement context and select focus identities; if ambiguity remains, ask one clarification question. Use `arch impact <identities...> --depth 2 --json` for relationship summary and refinement context, then query only the semantics needed to judge mustChange, mustVerify, contextual scope, unknowns and drift. Adjacency alone proves none of those conclusions. Do not pass a Change or Delta to impact. Before readiness, recheck focus Elements and evidence coverage and disclose gaps.

Assess Declaration/Definition impact only when concept identity or scope changes, and carry the complete confirmed target Definition into the Summary. Invoke configured decomposition guidance only for new Elements, reparenting or sibling reorganization; Contract-only work does not require hierarchy design. Guidance does not expand Explore's write permissions.

## Design Record entry points

Read `.xirang/references/records/use.md` before using a relevant existing record, preserving a pending question/hypothesis/recommendation, recording or revising design content, or closing a missing record decision before Summary. Ordinary discussion without these triggers does not preload it.

The shared protocol owns nature/decision states, user authority, complete and selective reads, conflict handling, user-facing record presentation and the Summary gate. Before writing or revising a record, read `.xirang/references/records/write.md`. Follow **User-facing record presentation** in `.xirang/references/records/use.md` at record loads and after updates. Record confirmations immediately without asking for separate persistence permission. Proactively preserved suggestions remain pending; only the user permits accepted/excluded decisions and substantive revisions of confirmed content or structure. Keep unconfirmed structure in pending text. Record changes invalidate affected conclusions.

# Explore design guide

Output language: use the user's main language for prose and non-canonical section labels; keep commands, paths, artifact names, schema keys, and Xirang tokens unchanged.

## Design loop

Scale each stage to the actual decisions; a narrow change still needs a clear, confirmed problem, scope, approach and verification method. Reuse confirmations already supplied instead of asking for them again.

1. Understand the problem behind the user's input before settling an approach. The user may express an intent, a proposed approach, or both; do not assume the input is complete. Establish the current situation, desired outcome and constraints needed for this decision, distinguishing suggested approaches from explicit requirements. Ground existing-project claims in the Semantic Model, relevant Change, implementation, tests and Git evidence. Identify material unknowns and affected subsystem boundaries. For independent subsystems, clarify scope and recommend an implementation order.
2. Actively clarify gaps that could change the problem definition, choice of approach or judgment of success. Investigate facts available from project evidence; ask the user about unclear goals, preferences and trade-offs. When asking, explain your current understanding and the gap, ask one focused question at a time and wait. Reuse established context; continue when the relevant gaps are resolved rather than following a fixed questionnaire. Resolve terminology before dependent choices. Before recommending or adopting an approach, independently assess its feasibility and ability to achieve the intended outcome within the constraints, whether proposed by the user or Agent. State your own assessment and the key reasons behind it. Distinguish established facts, reasoning and assumptions that could affect the decision. Look for constraints or counterexamples that could invalidate an approach, including your own recommendation. Adopting an approach does not establish its technical feasibility. For a key choice, compare 2–3 viable approaches with trade-offs, fit and a reasoned recommendation; include a simpler alternative when useful. Do not manufacture alternatives for settled decisions. Use diagrams only when they clarify architecture, state, flow or dependencies; concise text or tables suffice for routine CLI or field decisions. Do not introduce a browser/server companion for these.
3. Confirm applicable mechanisms or design sections incrementally: behavior and acceptance outcomes, architecture/components, data flow, technology, testing and risks. Preserve conditions, numbers, exceptions, event order and timing. Actively surface consequential failure, boundary and competing-event choices instead of leaving them for Propose to invent. A failed approach does not by itself imply misunderstood intent or an unachievable goal. Reassess the approach and its assumptions, then recheck dependent decisions after any revision. Apply the Design Record protocol immediately to each confirmation, then, in the same reply, raise the next open decision; when none remain, proceed to self-review and the Design Summary. A record report alone does not end a reply.
4. Assess feasibility using relevant evidence and reasoning; actively obtain missing evidence and check its reliability and applicability. Not every design needs a new test. When a consequential feasibility question cannot be resolved adequately this way, delegate the question, constraints and decision background to Experimenter before confirming the dependent design. It independently designs and runs a minimal discriminating experiment, choosing an appropriate location with the main Agent. Inspect reproducible observations and limitations. Use partial evidence for what it establishes without treating a local success as proof of the whole approach. If execution is blocked or results are inconclusive, state what remains unknown and how it affects the decision. Experimental success is evidence, not user adoption. Experiment files are not formal implementation.

5. For verification, use Test Quality Guidance: identify the behavior at risk and existing coverage, then choose reuse/modify/add/delete/one-time with reasons. Name the authoritative suite when several exist. Include obsolete-test handling when needed and a One-time Verification subsection for evidence-only checks. Complete Contracts, Acceptance Cases and tasks belong to Propose.

## Work and handoff

Delegate necessary practical questions to `xirang-experimenter` with the question, constraints and decision background, allowing independent experiment design and an appropriate location (workspace, temporary directory, copy or worktree). Finish necessary experiments before confirming dependent design. Maintain current design through the record rather than rewriting complete Change drafts.

When preparing to present the Design Summary, read `.xirang/references/explore/summary.md`. After its self-review and record gates, present the conversation-only Design Summary for review and stop. Do not offer to start implementation.

### Existing Change capture

Read the active Change's Plan and Delta completely. Explore may maintain its design record but does not edit the Change. Carry future capture targets into the conversation-only Design Summary: behavior → Element Contract; identity/hierarchy → Declaration; relationships/kinds/views → their Delta partitions; scope → proposal.md; rationale, implementation strategy and rejected approaches → design.md; implementation and verification work → tasks.md.
