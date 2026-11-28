---
{}
---
## Record on confirmation

A user's design confirmation authorizes recording that content. Record it right after the user confirms a design section. Do not ask for a separate persistence confirmation, and do not show the complete proposed record before writing. Build, Explore, and Propose may proactively capture and maintain questions, assumptions, and recommendations as `pending`. Only the user's decision permits `accepted` or `excluded`; an experiment succeeding establishes evidence, not adoption. Obtain user permission before substantively revising, deleting, or changing the decision state of accepted or excluded content, or revising confirmed structure fields, including withdrawal. Do not first downgrade confirmed content to pending to bypass that permission. Agent derivations must not be labeled as user confirmations. With no record, the first design content needing preservation may create a nonempty record; an empty record list is a starting state, not an exemption.

After each write, report only this write's content delta and decision-state changes; separately flag every modification of already-confirmed content. Do not re-present unchanged content or announce mechanical counts. When a new statement conflicts with recorded content, explain the conflict and its impact and let the user rule; MUST NOT treat the latest statement as overriding earlier confirmation. After the ruling, write the result.

## Entry writing standard

Each entry has stable `identity`, `nature` (`normative` or `informative`), `decision` (`pending`, `accepted`, or `excluded`), and free-text `content`. Nature and decision are independent. Pending entries preserve the question, assumption, or recommendation; accepted normative entries must pass this test: Could a downstream author write the Contract and Acceptance Cases from this entry without the conversation? Keep confirmed conditions, numbers, exceptions, timing, and the positive and negative examples used to align. Record user examples verbatim; do not rewrite them into a general rule. For example, keep "When the current profile is A and C, events ABC and ACD qualify; event AB does not (missing C)" instead of only "tags must be covered". Rationale and experiment observations are `informative`, not obligations; do not infer acceptance from a successful experiment. Keep only the necessary content and reasons for excluded alternatives, not the full discussion transcript. Material the user asks to record takes precedence over the Agent's importance filter. Keep details in multiline content, without fixed examples, counterexamples, or timing subfields.

Confirmed component structure goes into `structure`, not only into entry text. Inclusion confirms the object and the fields supplied. Keep an unconfirmed parent, kind, or other structural proposal in a pending entry as free text until the user confirms it; do not create a second identity scheme or require a complete target model. `structure` states the confirmed target state in Semantic Model shape, keyed by semantic identity: `elements` (`kind`, `parent`, `title`, `definition`), `relationships` (`source`, `kind`, `target`), `elementKinds` (`contract`, `contractFormat`, `root`, `parents`, `children`), and `relationshipKinds` (`sourceKinds`, `targetKinds`). Record only confirmed fields; a partial declaration is valid. `removed: true` states a confirmed deletion; an unmentioned object is unconfirmed, not deleted. `parent: null` means Project Root. The CLI derives added, modified, removed, or unchanged against the current model; do not write Delta operations into the record.

```yaml
schemaVersion: 4
context: change
relatedIdentities: [service]
entries:
  - identity: retry-window
    nature: normative
    decision: accepted
    content: |
      Retry at most 3 times within 30 seconds, except after cancellation.
      Example the user confirmed: a cancelled request at second 10 is not retried.
  - identity: retry-rationale
    nature: informative
    decision: excluded
    content: The user rejected unbounded retries because they could outlive cancellation.
  - identity: candidate-parent
    nature: normative
    decision: pending
    content: Should the unrelated reporting Element belong under analytics?
  - identity: report-export
    nature: normative
    decision: accepted
    content: The separate reporting change must export CSV.
structure:
  elements:
    - identity: retry-policy
      kind: capability
      parent: service
  relationships:
    - { source: retry-policy, kind: depends-on, target: clock }
    - { source: service, kind: depends-on, target: legacy-queue, removed: true }
```

Use `context: build` for a separate Build instance, including before Candidate init. `relatedIdentities` adds explicit context hints beyond the identities `structure` already references. Entry identities stay stable through revisions; the filename is the record identity.

## Write protocol

Build, Explore, and Propose share this record maintenance protocol. Create or update pending content proactively; accepted/excluded decisions and substantive revisions to confirmed content require the user's permission as above. A small record revision does not require returning from Propose to Explore. Return to Explore when the proposal needs feasibility experiments, a direction choice reconsidered through experimentation, or substantial redesign. Record maintenance never authorizes formal model, implementation, or unrelated project writes.

1. Create with the complete first content on stdin: `xirang record create <filename> --json`.
2. Update with only this write's changes on stdin: `xirang record update <filename> --json`. The patch holds `entries.upsert` / `entries.remove`, `structure.upsert.<type>` (fields merge; list fields to drop under `clear`), `structure.withdraw.<type>` (object returns to unconfirmed; distinct from `removed: true`), and `relatedIdentities.add` / `remove`. Each upsert supplies the complete entry target, including `identity`, `nature`, `decision`, and `content`; removals use identity. Unmentioned entries and objects stay unchanged. `parent: null` sets Project Root, not a cleared field.
3. Agent writes MUST use `xirang record` structured operations; do not directly edit managed Record files. Successful updates are silent. Add `--diff` only when differences are needed to verify a complex change.
4. When differences are requested, compare entry before/after and structure added, changed, cleared or withdrawn fields with intent. An unintended change requires reconciliation. Report only the content changed, separately flagging revisions to confirmed content.
5. Use `xirang record rename <filename> <new-filename> --json` or `xirang record discard <filename> --json` only with explicit user authorization for that action.

When a record changes, inspect known related entries for present-tense assertions about the changed decision, using selective CLI reads when needed. In pending entries, reconcile only stale dependent status text through a partial CLI update; preserve experiment inputs, observed results, limitations, and statements that describe a past state. Do not change an entry's decision merely because a related entry was accepted or excluded. Substantive revisions of accepted or excluded content still require user permission under Record on confirmation. Then invalidate affected design, Summary, and coverage conclusions and recheck them; keep unrelated entries and conclusions intact.
