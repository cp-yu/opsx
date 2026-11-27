---
{}
---
# Design Record Protocol

Design Record is the shared method Build, Explore, and Propose use to maintain the current design and its decision basis. Entries may be pending, accepted, or excluded; an entry is not itself a confirmed obligation. Normative confirmations MUST reach the record before handoff unless the user explicitly grants an exemption. A record may hold only part of the design, and no record is needed to start discussion. Structure formation belongs to the configured decomposition guidance, not to this protocol. This protocol owns recording, conflict handling, reload, and the record decision.

## Inputs and authority

- Load the Semantic Model, user-authorized scope, project evidence, and any current record. An absent formal model is valid for initial Build; a damaged existing model is an error, never an empty starting point.
- Run `xirang record list --json`. If a relevant record exists, select it by its contained filename. Build and Change use independent instances; never reuse a record across contexts.
- At first takeover, after context loss, and before Summary, run `xirang record show <filename> --json` and read the complete latest record. Never reconstruct missing detail from conversation or Summary.
- During a phase, read only needed entries: `xirang record show <filename> --entry A --entry C --json`. Reuse known content. Unknown entry identities remain errors.
- Use `record status` for relevant model drift and `record validate` when format or references are uncertain. Do not routinely run show/status/validate together. Reconcile relevant drift and unknown details before relying on affected conclusions.
- The CLI checks format, identity, paths, structure references, and explicit related context. `semanticCoverage: not-evaluated` is not approval. Agents assess natural-language conflicts and coverage; users decide unresolved intent. Treat relevant drift as a re-review gate: distinguish authorized evolution from unresolved contradictions and resolve them before continuing. Records require `schemaVersion: 4` and explicit `nature` and `decision` on every entry. Older formats or missing states are unsupported: never default to accepted, migrate, delete, or create a compatibility copy. Leave the source unchanged and report the diagnostic for user handling.

## User-facing record presentation

Build, Explore, and Propose SHALL apply these presentation rules after reading the shared record:

- On the first complete load in a new conversation, present a concise natural-language baseline of all accepted and excluded design decisions and confirmed structure, plus every pending question or assumption. Summarize the content rather than reproducing entries. Do not announce successful loading or expose the record filename, valid status, or mechanical counts.
- In the same conversation, an ordinary reload does not repeat the full baseline. After a record write, report only the content added, changed, removed, or reclassified by that write; separately identify modifications to confirmed content. Do not repeat unchanged content or report mechanical counts.
- If load, status, or validation reports invalid data, relevant drift, or a context conflict, tell the user what is inconsistent and what reconciliation is needed. Do not stay silent or present a bare version.
- With no applicable record, do not announce a successful load. Do not emit mechanical CLI receipts.

The conversation baseline is presentation state, not durable record state. After context loss or when the Agent cannot establish that the current record baseline was already presented in this conversation, reload and present it before relying on the record.

## Record decision and Summary gate

When the confirmed design contains at least one normative confirmation, confirm exactly one record decision before handoff: a record, an explicit user-granted exemption, or a statement that the design carries no normative content. Never end formation with normative confirmations and none of the three. An exemption is user-granted, deliberate, and recorded; do not offer exemption as the default. Record the exemption and its reason in the Design Summary (Explore) or `build.md` (Build) and carry it into provenance. A silent skip is never an exemption, and no empty record is created. Re-open the decision when later confirmations add normative content.

Before Explore outputs a Design Summary, reload the complete latest record and compare it with the confirmed conversation: every normative confirmation must be recorded or explicitly exempted; a valid partial record does not prove capture is complete. Record missing confirmations first, reload, and check internal conflicts, conflicts with the proposed design, and pending questions affecting the current target. Unresolved conflicts or target-affecting pending decisions block Design Summary. Resolve them with the user, save the ruling, and recheck affected conclusions. When record-backed, the Summary MUST carry `filename` for Propose to rediscover the source, not a copy of the record or `sourceVersion`. A later record change invalidates affected Summary conclusions until rechecked. Propose must also obtain an undeclared record decision before compiling; a missing decision is not an implicit exemption and does not itself require returning to Explore.
