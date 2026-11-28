# tasks

## Definition

```yaml
purpose: Decompose implementation into executable, evidence-gated work units.
compilationRole: Goal-level implementation objectives and verification
  directions; goal checkboxes are progress markers, not file inventories or
  executable checks.
content:
  includes:
    - Goal-level implementation objectives, Contract references, verification
      directions, and target-level completion state.
  excludes:
    - New observable behavior, architecture semantics, repeated design
      rationale, and non-verifiable narration.
writePolicy: agent-authored
validation:
  - xirang validate --change <name> --json
```

## Guidance

Create a goal-level task list for Apply. Each goal identifies an intended outcome and references the Contract Sections it delivers. Do not prescribe files, tests, test actions, commands, implementation steps, or ordinary technical ordering; Apply derives these from current repository evidence.

**Required structure:**
- Use one `## Goals` section with one or more `- [ ] G<n>: <goal>` entries.
- Each goal MUST include one or more nested `Contract: `<identity>` / Section "<title>"` references and one `Verify:` line stating what the referenced Sections leave open — which part this goal delivers, results of the change itself (removal, migration, behavior that must stay unchanged), or combined and environment-specific results. Do not restate the Contract.
- Every ADDED, MODIFIED or REMOVED Delta Section that needs implementation MUST be referenced by some goal. For a removed Element with a Formal Contract, a goal MUST reference at least one of its Formal Sections. A goal that references a removed Section or Element MUST state in its Verify that the removed behavior no longer occurs.
- Use goal checkboxes as the only ordinary progress markers. Keep Required Corrections in their separate section.
- Encode ordering only when explicitly confirmed by the user; ordinary technical dependency order belongs to Apply.
- Do not include Files, Sections, Checks, test actions, test layers, commands, or execution logs.
- If target behavior is absent from the Contract, repair the Contract before adding or changing a goal.
- Keep `proposal.md`, `design.md`, and `tasks.md` distinct: scope, key decisions, and goals with verification directions respectively.

**Conversion rules:**
- Goal prose follows `proseLanguage` when configured; structural labels remain canonical.
- Derive goals from the confirmed target semantics. Draw goal boundaries by observable outcome, not by Section or Acceptance Case count; one goal may deliver several Sections.
- Apply chooses and records no specific test arrangement in tasks.md. Evidence is evaluated during Apply and independent Review.

Example:
```
## Goals

- [ ] G1: Show bulk-validation progress only in interactive runs
  - Contract: `validation-commands` / Section "选择、输出与预览"
  - Contract: `cli` / Section "保持非交互输出简洁"
  - Verify: Covers bulk validation only; validation results and exit codes stay unchanged in both modes.
```


## Template

## Goals

- [ ] G1: <!-- outcome-oriented implementation goal -->
  - Contract: `<!-- element identity -->` / Section "<!-- section title; repeat this line for each Delta Section the goal delivers -->"
  - Verify: <!-- see Required structure -->

## Required Corrections

- [ ] [code_fix] <!-- concrete implementation correction -->
- [ ] [artifact_fix] <!-- concrete Change artifact correction -->
