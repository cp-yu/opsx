---
name: "xirang-archive-change"
description: "Deliver or abandon a Change in the Xirang change workflow. Use when the user wants to deliver a change or explicitly abandon it without applying its Delta."
license: "MIT"
compatibility: "Requires xirang CLI."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Deliver or abandon a Change in the Xirang change workflow.

Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

Read this stage's additional guidance with `xirang config project --select stageRules.archive --json`. Apply only this stage's rules under common's configuration scope.

For workflow-managed writes, read the resolved file definition before its instruction and template, and MUST NOT copy definitions, config projections, or reasoning into artifacts.

**Input**: Change name (optional). Follow the selection rules for the requested mode below.

**Steps**

1. **Select change and mode**
   Default to delivery with Quality. Select quick or abandon only on explicit user instruction; the modes are mutually exclusive. Dispatch abandon to step 2 before any delivery checks. If the delivery name cannot be inferred, ask for the exact Change name; do not run `xirang list --json` because it reads Quality. Do not guess. If the explicitly named Change is no longer active, ask the CLI for its existing archive location and stop; do not resume Git handoff.

2. **Abandon without delivery**
   Only when the user explicitly requests abandonment, read `.xirang/references/archive/abandon.md`.

3. **Prepare delivery**
   In a Git repository, read `.apply-isolation.json` before running the archive CLI and retain its validated `method`, `branchName`, `originalBranch`, `worktreePath`, and `sourceRoot` values. Also identify already deleted tracked active Record paths under `.xirang/records/` (including renames after isolation). Compare the workspace against HEAD and the index with Git deletion detection and renames disabled. Count a path only if it is absent and its last tracked routing header binds it to this Change: use its index version when present, otherwise its HEAD version. Do not read coverage or guess from filenames; stop for clarification if ownership of a potentially related removal cannot be established. Keep the confirmed path list for the archive commit. Use `schemaName` and `artifacts` from `xirang status --change "<name>" --no-quality --no-records --json` for this artifact check. List incomplete artifacts and confirm before proceeding if any artifact is not `done`. The CLI handles incomplete goals; do not pass `--yes` to bypass that confirmation without user authorization.

4. **Run archive CLI**
   Run `xirang archive "<change-name>" --json` for default delivery or `xirang archive "<change-name>" --quick --json` for quick delivery. In default mode the CLI is the only Quality gate: the recorded Seal must be valid and its Seal commit must exist in Git. Do not preflight Quality, recheck Review or Opt eligibility, or compare the Seal to HEAD or the working tree. If the CLI rejects the Seal, relay its diagnostic and return to Apply; do not repair Quality in Archive. Quick skips the Seal check; do not create a Seal or report Quality as passed. Every mode moves bound records with the Change; do not check record coverage.

   A single call validates and applies the Delta before moving the Change. MUST NOT write Formal manually. If the CLI did not complete a new delivery, including cancellation, failure, or `alreadyArchived`, report the result and stop before Git handoff. Do not treat the presence of an old archive as a new delivery.

5–6. **Git handoff and agent git flow**
   After the CLI completes a new delivery in a Git repository, read `.xirang/references/archive/git-handoff.md`. If this is not a Git repository, report the result and stop before Git handoff.

7. **Display summary**
   Include change, schema, archive location, quality gate result, Semantic Model sync result, agent-owned git follow-up status, Merge Strategy and cleanup responsibility. If reporting Review, Opt or Seal evidence, use the preserved archive record and previously observed evidence; never run a new Quality gate. Disclose known abandoned optimization attempts and remaining warnings. Do not report that CLI created an archive commit, performed a merge or deleted a feature branch.

**Output On Success**

```
## Archive Complete

**Change:** <change-name>
**Schema:** <schema-name>
**Archived to:** .xirang/changes/archive/YYYY-MM-DD-<name>/
**Quality Gate:** <valid Seal commit / skipped by explicit quick request>
**Semantic Model:** <Delta applied or no model writes needed>
**Agent Git Follow-up:** <completed / pending with reason>
**Merge Strategy:** <git.merge.strategy>
**Cleanup Responsibility:** <agent>
```

**Guardrails**
- Keep the selected Change, archive destination, and Formal files it writes exclusive to Archive until the command returns; do not edit or move those paths concurrently.
- Show Review and test evidence only when observed; CLI does not run tests or make Git commits.
- Do not attempt cross-process recovery. If an interrupted execution left local changes, inspect Git diff and the actual model and Change paths before any corrective action; protect unrelated edits.
