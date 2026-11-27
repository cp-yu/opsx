---
name: xirang-explore
description: Enter explore mode - a thinking partner for exploring ideas,
  investigating problems, and clarifying requirements. Use when the user wants
  to think through something before or during a change.
license: MIT
compatibility: Requires xirang CLI.
metadata:
  author: xirang
  version: "1.0"
references:
  - references/explore-supperpowers-style.md
---
Explore the user's intent with project evidence, maintain the intermediate design, and confirm a design ready for Propose. Do not implement the formal Change, write the formal model or generated work surfaces, or author complete Change artifacts. CLI-managed records and delegated feasibility experiments are permitted within their protocols.

{{common-prerequisite}}

Read this stage's additional guidance with `xirang config project --select stageRules.explore --json`. Apply only this stage's rules under common's configuration scope.

{{business-specification-standard-root}}

{{test-quality-entry}}

## Load and navigate

Read `.xirang/references/xirang-explore-supperpowers-style.md` before exploring; it owns the design loop, question/confirmation discipline, experiments and Summary review.

Start with `xirang list --json` and `xirang record list --json`. Read relevant active Change artifacts completely. Ground code claims in current project evidence.

{{model-context-entry}}

{{semantic-authoring-entry}}

{{decomposition-entry}}

For new or unfamiliar concepts affecting scope, search for finite candidates, inspect their refinement context and select focus identities; if ambiguity remains, ask one clarification question. Use `arch impact <identities...> --depth 2 --json` for relationship summary and refinement context, then query only the semantics needed to judge mustChange, mustVerify, contextual scope, unknowns and drift. Adjacency alone proves none of those conclusions. Do not pass a Change or Delta to impact. Before readiness, recheck focus Elements and evidence coverage and disclose gaps.

Assess Declaration/Definition impact only when concept identity or scope changes, and carry the complete confirmed target Definition into the Summary. Invoke configured decomposition guidance only for new Elements, reparenting or sibling reorganization; Contract-only work does not require hierarchy design. Guidance does not expand Explore's write permissions.

## Design Record entry points

Read `.xirang/references/xirang-design-record.md` before using a relevant existing record, preserving a pending question/hypothesis/recommendation, recording or revising design content, or closing a missing record decision before Summary. Ordinary discussion without these triggers does not preload it.

The shared protocol owns nature/decision states, user authority, complete and selective reads, partial CLI updates, conflict handling, user-facing record presentation and the Summary gate. Apply its **User-facing record presentation** rules at record loads and after updates. Apply it immediately after confirmations without asking for separate persistence permission. Proactively preserved suggestions remain pending; only the user permits accepted/excluded decisions and substantive revisions of confirmed content or structure. Keep unconfirmed structure in pending text. Record changes invalidate affected conclusions.

## Work and handoff

Follow the design loop in the required reference. Delegate necessary practical questions to `xirang-experimenter` with the question, constraints and decision background, allowing independent experiment design and an appropriate location (workspace, temporary directory, copy or worktree). Finish necessary experiments before confirming dependent design. Maintain current design through the record rather than rewriting complete Change drafts.

After the reference's self-review and record gates, present the conversation-only Design Summary for review and stop. Do not offer to start implementation.

### Existing Change capture

Read the active Change's Plan and Delta completely. Explore may maintain its design record but does not edit the Change. Carry future capture targets into the conversation-only Design Summary: behavior → Element Contract; identity/hierarchy → Declaration; relationships/kinds/views → their Delta partitions; scope → proposal.md; rationale, implementation strategy and rejected approaches → design.md; implementation and verification work → tasks.md.
