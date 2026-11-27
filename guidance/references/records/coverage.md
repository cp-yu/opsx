---
{}
---
## Coverage gate

Before closing coverage, reload the complete latest record and check it against the complete target model: the Change's Expected Semantic Model, or the active Candidate. Classify by nature, decision, and applicability to this target:
- For each accepted normative entry requiring implementation in this target, submit `result: covered` and nonempty `details`. Split it into atomic details: conditions, numbers, examples, counterexamples, timing, exceptions. Give each detail one exact location: an Element identity plus its Declaration, a Section, or an Acceptance Case in that Section; or a Relationship, Element Kind, Relationship Kind, or Authored View. For an Element location, add a `quote`: the excerpt at that location that carries the detail, copied from the current target file, never from memory or paraphrased. If the excerpt states only a general rule without the example's concrete inputs and outcomes, the example is uncovered. Unchanged current semantics may serve as a no-op location. A rule placed without its aligning example leaves the example uncovered: an example without a location counts as uncovered.
- For an accepted normative entry outside the current target, submit `result: not-applicable` and a nonempty `reason`. Judge the reason against the confirmed scope; this declaration must not evade an accepted commitment.
- For every pending entry, submit `result: pending` with `affectsTarget`. `true` blocks handoff until resolved; `false` requires a nonempty `reason`. This check also applies to informative pending entries; evidence alone does not resolve a pending design decision.
- Excluded entries and non-pending informative entries require no target commitment locations. Read their necessary context and retain it in Plan or provenance; do not force them into Contracts.
A summary claim such as "checked item by item" is not a coverage result.

Submit the result as JSON through `xirang record coverage <filename> (--change "<name>" | --candidate) --from <file> --json`:

```json
{ "entries": [
  { "identity": "retry-window", "result": "covered", "details": [
    { "detail": "at most 3 retries", "location": { "element": "retry-policy", "section": "Business Logic" }, "quote": "Retry at most 3 times within 30 seconds, except after cancellation." },
    { "detail": "within 30 seconds", "location": { "element": "retry-policy", "section": "Business Logic" }, "quote": "Retry at most 3 times within 30 seconds, except after cancellation." },
    { "detail": "no retry after cancellation", "location": { "element": "retry-policy", "section": "Business Logic" }, "quote": "Retry at most 3 times within 30 seconds, except after cancellation." },
    { "detail": "cancelled at second 10 is not retried", "location": { "element": "retry-policy", "section": "Key Acceptance Cases", "acceptanceCase": "Cancelled request is not retried" }, "quote": "a request cancelled at second 10 is not retried" }
  ] },
  { "identity": "candidate-parent", "result": "pending", "affectsTarget": false, "reason": "The reporting hierarchy is outside this retry-policy target and has no dependency on its behavior." },
  { "identity": "report-export", "result": "not-applicable", "reason": "The accepted CSV obligation belongs to the separate reporting change; this target covers retry-policy only." }
] }
```

The CLI rejects unknown entries, missing required results, result types inconsistent with nature or decision, empty or uncovered details, a location absent from the target, a missing quote or one that does not appear at its location (matching ignores whitespace and GFM formatting delimiters, preserves literal punctuation in links and code, and accepts an exact excerpt inside an inline code span), not-applicable results without a reason, and pending results that affect the target or omit the required reason when they do not. For a Change, it also compares the record's `structure` with the Expected Semantic Model field by field before writing coverage; Candidate structure is checked by `xirang candidate validate`. A rejected submission records nothing. Resolve a pending decision with the user, correct an unsupported classification, or write a missing accepted detail into the target as appropriate; then recheck and resubmit. The CLI proves the check ran, each location exists, and each quote appears there, not that the quote expresses the detail or that the user authorized it; the semantic judgment remains the checker's. The `structure` part is not split into details. The CLI binds exact source bytes and the target fingerprint; callers do not supply or copy hashes or versions. For a Change, the fingerprint covers only its Semantic Delta, and relevant drift is reported separately for the record's associated semantic objects and coverage locations. For a Candidate, the fingerprint covers exact paths and bytes of its four semantic partitions. Plan-only edits do not change coverage. An exempted or normative-free source with no record has no entries to check; state that explicitly and skip coverage. If a record exists, still classify its pending entries and perform the applicable gates.
