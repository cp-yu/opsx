---
name: "xirang-common"
description: "Shared Xirang foundation and entry point. Load before any Xirang stage; use natural-language intent to select and load a stage skill. Reuse current guidance across stages."
license: "MIT"
compatibility: "Requires Xirang CLI and the installed Xirang stage skills."
metadata:
  author: "xirang"
  version: "1.0"
  generatedBy: "0.2.11"
---

Use this shared foundation before Xirang work. If a stage is already selected, return to that stage after filling missing guidance; do not dispatch it again. If you are a delegated internal Agent, retain your assigned role, permissions and scope and skip user-stage routing.

**Xirang Philosophy**

1. Xirang is a structured representation of human intent that an Agent can compile.
2. One Xirang Semantic Model is persisted as a single whole in the four partitions `metamodel/`, `elements/`, `relationships/`, and `views/`; a Semantic Delta uses the same four partitions and adds `operation`.
3. A change reconciles a Semantic Delta toward the target steady state. `proposal.md`, `design.md`, and `tasks.md` are compilation scaffolding, not competing sources of truth.
4. The Xirang Semantic Model is complete only when an Agent need not guess decisions that affect element hierarchy, contracts, or relationships.
5. The Agent acts like a compiler and faithfully translates authorized human intent. Existing code is current implementation evidence and MUST NOT silently override the Xirang Semantic Model.

## Semantic foundation

Semantic objects are referenced only by identity. Paths, directories, syntax positions and derived names do not determine identity or hierarchy. Element Declaration and its at-most-one Contract jointly express the Element; the Kind declares whether its Contract is required. Current implementation is evidence, not authority to override confirmed intent or model semantics. Read the selected current semantic content when a decision needs it; do not guess from a name or an old summary.

## Stage entry

A user may load only this skill and then state a stage or working intent in natural language. Select the matching stage below and read that skill before stage work. For example, “探索一下这个需求” or “进入 Explore” selects xirang-explore. A request to form the agreed Change selects xirang-propose. If intent leaves a consequential stage choice unclear, clarify it rather than guessing implementation or closure authority.

| Stage | Skill | Purpose |
|---|---|---|
| propose | xirang-propose | Create proposal, design, and tasks from a request |
| explore | xirang-explore | Investigate a problem before implementation |
| apply | xirang-apply-change | Implement tasks from the current change |
| archive | xirang-archive-change | Deliver or abandon a Change |
| build | xirang-build | Build or rebuild one reviewed Architecture and Specs Candidate |
| snack | xirang-snack | Reconcile implemented code with the complete Semantic Delta |

Locate the skill using this tool's discovered skill location, or the explicit skill name as a sibling directory of this skill: ../<skill-name>/SKILL.md. Use the declared mapping; do not derive names from titles or invent tool command syntax. A missing required skill or reference is a concrete blocker; report it instead of proceeding without its guidance.

Users can also load a stage skill directly. That stage fills missing common guidance and continues its already selected stage. Do not loop between common and the stage, or require the user to invoke either skill again. The user may switch to any stage at any time with a natural-language request; switching does not require the current stage to finish or its output to be accepted. Load the selected stage's missing guidance and retain all its preparation, confirmation, validation and authorization gates. When one user request covers several stages, carry it through them in order without asking the user to invoke each. Recognizing or loading a stage does not authorize skipping them or automatically advancing to another stage.

## Load and reuse

Load guidance on first applicable use, not every stage entry. Every instruction in Xirang skills and references to read or load a reference means having its complete current content available, not rereading it. In the same Agent and project, reuse complete guidance that remains available and current; stage changes alone do not invalidate it. After guidance changes, necessary context loss, a project switch or a new Agent context, obtain the needed guidance again. An old “already read” receipt without the needed content is insufficient. No persistent load ledger or cross-Agent shared-context assumption is required.

Static guidance reuse never replaces current Record, model, configuration, Git or Quality checks. Follow their applicable reload, revision and handoff gates. Keep each complete rule in its single skill or reference; consumers retain only triggers and necessary short reminders.

# Configuration Use

Query effective configuration through `xirang config project`, selecting the fields needed now. Do not reinterpret raw YAML. After loading common, obtain and read project background with `xirang config project --select context --json`. Reuse it within the same Agent and project while the loaded content remains available and unchanged; reload after project switches, context loss or your own relevant edits. Missing context adds no obligation. Report query failures; they do not prevent reading diagnostic/edit guidance. External edits have no watcher or automatic session refresh.

- `proseLanguage` and `context` apply to all applicable artifacts. Follow context as supplied, preserving its meaning, Markdown, special characters and multiline content. Missing context creates no obligation.
- `rules[artifactId]` applies only to the matching artifact. Rules are additive: follow them alongside the built-in Definition, Guidance and Template, never as replacements. For example, a proposal rule requiring a rollback plan adds that requirement to the built-in proposal contract; it does not change design rules. Missing, empty or unmatched rules create no obligation. Preserve each rule's original meaning and multiline content.
- `stageRules[stage]` applies only to its matching user stage: explore, propose, apply, archive, build or snack. Entering a stage, query only its `stageRules.<stage>`; missing or empty rules add no obligation. Do not preload other stages' rules. On a stage change, select the new stage's guidance and stop treating the previous rules as instructions for subsequent work; this does not clear conversation memory. Reuse unchanged data only within the same stage and project while still available; report failed queries. Rules are additive to built-in guidance, preserve their original multiline content, and do not automatically become Semantic Model or artifact content; confirmed design decisions still hand off. Internal Optimizer, Reviewer and Experimenter have no stage keys and do not automatically inherit Apply rules; pass only task-relevant project constraints in the delegation. Keep stage guidance separate from common `context` and artifact `rules`.
- Apply `proseLanguage` to newly authored or rewritten natural-language prose, including titles, descriptions, rationale, goals, risks and summaries. Examples do not override it. Preserve canonical tokens: SHALL/MUST, template and structural headings, IDs, schema keys, relation types, paths, commands and code identifiers. Keep the four business-specification Section headings in English; a MODIFIED Section must use its exact existing title. With no language override, retain default writing behavior.
- Read only surface-relevant operational fields: Apply uses `apply.defaultIsolation`; Archive uses `git.merge.strategy`, `git.branch.deleteAfterArchive` and `git.commitMessage.*`. Non-structural work does not load decomposition guidance. Data selection does not change any configuration scope or obligation.

When the user requests a configuration edit, read project-root file `.xirang/references/configuration/edit.md` on demand. Reading common does not grant a read-only role write authority.

Keep configuration and guidance out of authored artifacts unless they independently describe the target's intended semantics. Query `--artifact <id>` to limit rules before selecting fields; reuse known global context rather than rereading it for each artifact.


## On-demand guidance

All paths below are project-root files. Read only what the current action requires and reuse it while available and current; do not preload this table.

| Trigger | Reference |
|---|---|
| Navigate or interpret the Semantic Model | .xirang/references/model/context.md |
| Explore or write Element Definitions and Contracts | .xirang/references/model/authoring.md |
| Explore or author a business-specification Contract | .xirang/references/model/business-specification.md |
| Form or reorganize a hierarchy | Follow the stage's resolved decomposition guidance (default: `.xirang/references/model/decomposition.md`) |
| Create or revise project decomposition guidance | .xirang/references/model/decomposition-authoring.md |
| Write Candidate model units | Follow the Build authoring reference |
| Author a Change artifact or Delta | .xirang/references/artifacts/<artifact-id>.md, Definition before Guidance and Template |
| Design verification, change tests, or judge test evidence | .xirang/references/testing/test-quality.md |
| User requests a project configuration edit | .xirang/references/configuration/edit.md |
| Use or maintain a design record, or close its record decision | .xirang/references/records/use.md |
| Write or revise a design record | .xirang/references/records/write.md |
| Compile a design record into a Change or Candidate | .xirang/references/records/compile.md |
| Check design record coverage | .xirang/references/records/coverage.md |
| Execute Quality operations, recover interrupted Quality work | .xirang/references/quality/cli.md; recovery only when applicable: .xirang/references/quality/recovery.md |

Stage-specific flow and gates remain in the selected skill and its references. Read them at their applicable steps. tasks.md carries goals, Contract references and verification directions; Apply chooses concrete implementation and test actions from current project evidence.
