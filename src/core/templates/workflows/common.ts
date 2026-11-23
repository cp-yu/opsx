import { artifactReferences } from '../fragments/artifact-references.js';
import { CONFIGURATION_USE_GUIDANCE } from '../fragments/configuration-use.js';
import { CONFIGURATION_EDIT_GUIDANCE } from '../fragments/configuration-edit.js';
import { BUSINESS_SPECIFICATION_STANDARD_REFERENCE } from '../fragments/business-specification-standard.js';
import { DESIGN_RECORD_REFERENCE } from './explore.js';
import type { SkillTemplate } from '../types.js';
import { getWorkflowSurfaces } from '../../workflow-surface.js';
import { COMMON_SKILL_NAME } from '../fragments/guidance-loading.js';
import {
  DECOMPOSITION_AUTHORING_REFERENCE,
  ELEMENT_CONTRACT_SEMANTICS,
  ELEMENT_DEFINITION_SEMANTICS,
  SEMANTIC_MODEL_EVOLUTION_GUIDANCE,
  SEMANTIC_MODEL_UNIT_NOTATION,
  SEMANTIC_REFINEMENT_REFERENCE,
  TEST_QUALITY_GUIDANCE,
  XIRANG_PHILOSOPHY,
  XIRANG_SHARED_CONTEXT,
} from '../fragments/xirang-fragments.js';

const DESIGN_RECORD_COMPILATION_REFERENCE = `# Design Record Compilation

## Writing rules

Compile only accepted normative content applicable to the current target into commitments. Write confirmed examples as Acceptance Cases when compiling from a record (a Key Acceptance Case in business-specification Contracts, a concrete case in the host Section otherwise), verbatim or in an equally concrete form with the same inputs and outcomes. Keep A and C with events ABC, ACD, and AB and their results; a generic "all tags versus some tags" case is not equivalent. Do not generalize numbers, timing, or exceptions; state them in the host Contract's business logic or exception handling. If the confirmed per-source candidate limit K is configurable with default 32, write default 32, not just "a configurable limit". Compile each confirmed \`structure\` object into the matching Delta or Candidate entry, or leave it as a no-op when the target already matches. Pending suggestions do not become settled design. Excluded alternatives and informative entries retain necessary reasons or evidence in Plan, \`build.md\`, or provenance; do not invent Contract obligations for them.

## Coverage gate

Before closing coverage, reload the complete latest record and check it against the complete target model: the Change's Expected Semantic Model, or the active Candidate. Classify by nature, decision, and applicability to this target:
- For each accepted normative entry requiring implementation in this target, submit \`result: covered\` and nonempty \`details\`. Split it into atomic details: conditions, numbers, examples, counterexamples, timing, exceptions. Give each detail one exact location: an Element identity plus its Declaration, a Section, or an Acceptance Case in that Section; or a Relationship, Element Kind, Relationship Kind, or Authored View. For an Element location, add a \`quote\`: the excerpt at that location that carries the detail, copied from the current target file, never from memory or paraphrased. If the excerpt states only a general rule without the example's concrete inputs and outcomes, the example is uncovered. Unchanged current semantics may serve as a no-op location. A rule placed without its aligning example leaves the example uncovered: an example without a location counts as uncovered.
- For an accepted normative entry outside the current target, submit \`result: not-applicable\` and a nonempty \`reason\`. Judge the reason against the confirmed scope; this declaration must not evade an accepted commitment.
- For every pending entry, submit \`result: pending\` with \`affectsTarget\`. \`true\` blocks handoff until resolved; \`false\` requires a nonempty \`reason\`. This check also applies to informative pending entries; evidence alone does not resolve a pending design decision.
- Excluded entries and non-pending informative entries require no target commitment locations. Read their necessary context and retain it in Plan or provenance; do not force them into Contracts.
A summary claim such as "checked item by item" is not a coverage result.

Submit the result as JSON through \`xirang record coverage <filename> (--change "<name>" | --candidate) --from <file> --json\`:

\`\`\`json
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
\`\`\`

The CLI rejects unknown entries, missing required results, result types inconsistent with nature or decision, empty or uncovered details, a location absent from the target, a missing quote or one that does not appear at its location (matching ignores whitespace and GFM formatting delimiters, preserves literal punctuation in links and code, and accepts an exact excerpt inside an inline code span), not-applicable results without a reason, and pending results that affect the target or omit the required reason when they do not. For a Change, it also compares the record's \`structure\` with the Expected Semantic Model field by field before writing coverage; Candidate structure is checked by \`xirang candidate validate\`. A rejected submission records nothing. Resolve a pending decision with the user, correct an unsupported classification, or write a missing accepted detail into the target as appropriate; then recheck and resubmit. The CLI proves the check ran, each location exists, and each quote appears there, not that the quote expresses the detail or that the user authorized it; the semantic judgment remains the checker's. The \`structure\` part is not split into details. The CLI binds exact source bytes and the target fingerprint; callers do not supply or copy hashes or versions. For a Change, the fingerprint covers only its Semantic Delta, and relevant drift is reported separately for the record's associated semantic objects and coverage locations. For a Candidate, the fingerprint covers exact paths and bytes of its four semantic partitions. Plan-only edits do not change coverage. An exempted or normative-free source with no record has no entries to check; state that explicitly and skip coverage. If a record exists, still classify its pending entries and perform the applicable gates.

## Output and handoff

Consumers explicitly select the named Change or active Candidate; never infer a target from cwd.

For a Change, use the records bound to it plus applicable unbound Change-context records; a record bound to another Change does not apply. Once the Change identity is resolved, bind each selected unbound record with \`xirang record bind <filename> --change "<name>"\`. A Change may bind several records; a record belongs to one Change. Binding fixes ownership only: the record stays active and may still be updated. Submit coverage for each bound record; whenever a bound record or the Delta changes, recheck and resubmit the affected coverage before presenting that complete version for review. An interim mechanism draft in interactive drafting is not a complete version. On every entry to Apply, \`xirang status --change "<name>"\` reports whether each bound record's coverage is current. Archive moves bound records with the Change and performs no record check.

For a Candidate, record coverage against the active Build record, then copy its exact bytes to the Candidate's \`record-source.md\` beside \`record-coverage.json\`. Before copying, use \`lstat\` on the Candidate ancestors and on \`record-source.md\`: require real directories and an absent or regular-file destination. Reject symlinks (including dangling links) and non-regular files without following, replacing, or removing them, even on a resumed Candidate. Copy the raw bytes via an exclusively created temporary file in the verified Candidate directory and rename it into place; never write through the destination. Preserve the active record; do not rewrite the snapshot from CLI output. Validate the Candidate after copying, and use that version for review and confirmation. The source and receipt must both exist when using a Record. Recording coverage before the copy is allowed, but a receipt alone cannot produce a review digest. If validation reports changed bytes, stale coverage, or mismatched structure, reconcile the affected source or Candidate and repeat coverage and copying. Promotion retains both files in Build history, outside the formal partitions, and cleans up the active Build record only after success and only if its bytes match the promoted snapshot.`;

export function getCommonSkillTemplate(): SkillTemplate {
  const stages = getWorkflowSurfaces().map(entry =>
    `| ${entry.workflowId} | ${entry.skillName} | ${entry.promptMeta.description} |`
  ).join('\n');
  return {
    name: COMMON_SKILL_NAME,
    description: 'Shared Xirang foundation and entry point. Load before any Xirang stage; use natural-language intent to select and load a stage skill. Reuse current guidance across stages.',
    instructions: `Use this shared foundation before Xirang work. If a stage is already selected, return to that stage after filling missing guidance; do not dispatch it again. If you are a delegated internal Agent, retain your assigned role, permissions and scope and skip user-stage routing.

${XIRANG_PHILOSOPHY}

## Semantic foundation

Semantic objects are referenced only by identity. Paths, directories, syntax positions and derived names do not determine identity or hierarchy. Element Declaration and its at-most-one Contract jointly express the Element; the Kind declares whether its Contract is required. Current implementation is evidence, not authority to override confirmed intent or model semantics. Read the selected current semantic content when a decision needs it; do not guess from a name or an old summary.

## Stage entry

A user may load only this skill and then state a stage or working intent in natural language. Select the matching stage below and read that skill before stage work. For example, “探索一下这个需求” or “进入 Explore” selects xirang-explore. A request to form the agreed Change selects xirang-propose. If intent leaves a consequential stage choice unclear, clarify it rather than guessing implementation or closure authority.

| Stage | Skill | Purpose |
|---|---|---|
${stages}

Locate the skill using this tool's discovered skill location, or the explicit skill name as a sibling directory of this skill: ../<skill-name>/SKILL.md. Use the declared mapping; do not derive names from titles or invent tool command syntax. A missing required skill or reference is a concrete blocker; report it instead of proceeding without its guidance.

Users can also load a stage skill directly. That stage fills missing common guidance and continues its already selected stage. Do not loop between common and the stage, or require the user to invoke either skill again. The user may switch to any stage at any time with a natural-language request; switching does not require the current stage to finish or its output to be accepted. Load the selected stage's missing guidance and retain all its preparation, confirmation, validation and authorization gates. When one user request covers several stages, carry it through them in order without asking the user to invoke each. Recognizing or loading a stage does not authorize skipping them or automatically advancing to another stage.

## Load and reuse

Load guidance on first applicable use, not every stage entry. Every instruction in Xirang skills and references to read or load a reference means having its complete current content available, not rereading it. In the same Agent and project, reuse complete guidance that remains available and current; stage changes alone do not invalidate it. After guidance changes, necessary context loss, a project switch or a new Agent context, obtain the needed guidance again. An old “already read” receipt without the needed content is insufficient. No persistent load ledger or cross-Agent shared-context assumption is required.

Static guidance reuse never replaces current Record, model, configuration, Git or Quality checks. Follow their applicable reload, revision and handoff gates. Keep each complete rule in its single skill or reference; consumers retain only triggers and necessary short reminders.

${CONFIGURATION_USE_GUIDANCE}

## On-demand guidance

All paths below are project-root files. Read only what the current action requires and reuse it while available and current; do not preload this table.

| Trigger | Reference |
|---|---|
| Navigate or interpret the Semantic Model | .xirang/references/xirang-model-context.md |
| Explore or write Element Definitions and Contracts | .xirang/references/xirang-semantic-authoring.md |
| Explore or author a business-specification Contract | .xirang/references/xirang-business-specification-standard.md |
| Form or reorganize a hierarchy | Follow the stage's resolved decomposition guidance |
| Create or revise project decomposition guidance | .xirang/references/xirang-decomposition-authoring.md |
| Write Candidate model units | .xirang/references/xirang-model-notation.md |
| Author a Change artifact or Delta | .xirang/references/xirang-artifact-<artifact-id>.md, Definition before Guidance and Template |
| Design verification, change tests, or judge test evidence | .xirang/references/xirang-test-quality.md |
| User requests a project configuration edit | .xirang/references/xirang-configuration-edit.md |
| Use or maintain a design record, or close its record decision | .xirang/references/xirang-design-record.md |
| Compile a design record into a Change or Candidate | .xirang/references/xirang-design-record-compilation.md |
| Execute Quality operations, recover interrupted Quality work | .xirang/references/xirang-quality-cli.md; recovery only when applicable: .xirang/references/xirang-quality-recovery.md |

Stage-specific flow and gates remain in the selected skill and its references. Read them at their applicable steps. tasks.md carries goals, Contract references and verification directions; Apply chooses concrete implementation and test actions from current project evidence.`,
    referenceFiles: [
      ...artifactReferences(),
      { path: 'references/configuration-edit.md', content: CONFIGURATION_EDIT_GUIDANCE },
      { path: 'references/business-specification-standard.md', content: BUSINESS_SPECIFICATION_STANDARD_REFERENCE },
      { path: 'references/design-record.md', content: DESIGN_RECORD_REFERENCE },
      { path: 'references/design-record-compilation.md', content: DESIGN_RECORD_COMPILATION_REFERENCE },
      { path: 'references/semantic-refinement.md', content: SEMANTIC_REFINEMENT_REFERENCE },
      { path: 'references/model-context.md', content: XIRANG_SHARED_CONTEXT },
      { path: 'references/semantic-authoring.md', content: `${SEMANTIC_MODEL_EVOLUTION_GUIDANCE}\n\n${ELEMENT_DEFINITION_SEMANTICS}\n\n${ELEMENT_CONTRACT_SEMANTICS}` },
      { path: 'references/test-quality.md', content: TEST_QUALITY_GUIDANCE },
      { path: 'references/decomposition-authoring.md', content: DECOMPOSITION_AUTHORING_REFERENCE },
      { path: 'references/model-notation.md', content: SEMANTIC_MODEL_UNIT_NOTATION },
    ],
    license: 'MIT',
    compatibility: 'Requires Xirang CLI and the installed Xirang stage skills.',
    metadata: { author: 'xirang', version: '1.0' },
  };
}
