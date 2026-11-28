---
{}
---
# Design Record Compilation

## Writing rules

Compile only accepted normative content applicable to the current target into commitments. Write confirmed examples as Acceptance Cases when compiling from a record (a Key Acceptance Case in business-specification Contracts, a concrete case in the host Section otherwise), verbatim or in an equally concrete form with the same inputs and outcomes. Keep A and C with events ABC, ACD, and AB and their results; a generic "all tags versus some tags" case is not equivalent. Do not generalize numbers, timing, or exceptions; state them in the host Contract's business logic or exception handling. If the confirmed per-source candidate limit K is configurable with default 32, write default 32, not just "a configurable limit". Compile each confirmed `structure` object into the matching Delta or Candidate entry, or leave it as a no-op when the target already matches. Pending suggestions do not become settled design. Excluded alternatives and informative entries retain necessary reasons or evidence in Plan, `build.md`, or provenance; do not invent Contract obligations for them.

## Output and handoff

Consumers explicitly select the named Change or active Candidate; never infer a target from cwd.

For a Change, use the records bound to it plus applicable unbound Change-context records; a record bound to another Change does not apply. Once the Change identity is resolved, bind each selected unbound record with `xirang record bind <filename> --change "<name>"`. A Change may bind several records; a record belongs to one Change. Binding fixes ownership only: the record stays active and may still be updated. Submit coverage for each bound record; whenever a bound record or the Delta changes, recheck and resubmit the affected coverage before presenting that complete version for review. An interim mechanism draft in interactive drafting is not a complete version. On every entry to Apply, `xirang status --change "<name>"` reports whether each bound record's coverage is current. Archive moves bound records with the Change and performs no record check.
