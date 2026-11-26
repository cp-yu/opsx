import { z } from 'zod';
import { commandSchemas, qualityOptionMetadata, reviewerOpinionSchema, type ReviewPayload, type OptPayload, type SealPayload } from './command-schema.js';
import { clarificationDiagnostics, optSequenceDiagnostic } from './diagnostics.js';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);

function renderExamples(label: string, ...examples: Array<ReviewPayload | OptPayload | SealPayload>): string {
  return [`${label} (replace sample Git IDs with real full commit IDs):`,
    ...examples.map(example => `\`\`\`json\n${JSON.stringify(example, null, 2)}\n\`\`\``),
  ].join('\n\n');
}

export const QUALITY_SUBCOMMANDS = ['review', 'opt', 'seal', 'status'] as const;
export const QUALITY_EXIT_CODES = [
  { code: 0, meaning: 'the opinion was recorded or status was read successfully' },
  { code: 1, meaning: 'a workflow prerequisite or referenced Git commit is missing' },
  { code: 2, meaning: 'the payload, revision, path or stored format was rejected' },
];

type SchemaName = keyof typeof commandSchemas;
type OptionName = keyof typeof qualityOptionMetadata;

function option(name: OptionName): string { return qualityOptionMetadata[name].flags; }

export function renderQualityPayloadSchema(name: SchemaName, schema: z.ZodType = commandSchemas[name]): string {
  const jsonSchema = z.toJSONSchema(schema, { io: 'input' });
  return `**${name}**\n\n\`\`\`json\n${JSON.stringify(jsonSchema)}\n\`\`\``;
}

export function renderReviewerOpinionSchema(): string {
  return renderQualityPayloadSchema('review', reviewerOpinionSchema);
}

export function renderQualityOverview(command = 'xirang quality'): string {
  return [
    'Quality stores commit-bound Review opinions and wording clarification records by reviewKind, an explicit Opt disposition and a main-agent Seal in one .quality.json record (schemaVersion 5).',
    'The CLI assigns each opinion recordedRevision from its atomic CAS write revision. Multiple Opt opinions in one transaction share that revision and retain array order. It validates structure, write ordering, Git commits and post-Opt Review ancestry. Callers do not supply opinion revisions. It does not run tests, compare HEAD/workspace freshness, edit tasks.md or choose whether Opt is needed.',
    `Subcommands: ${QUALITY_SUBCOMMANDS.map(name => `${command} ${name}`).join(', ')}`,
    ...Object.values(qualityOptionMetadata).map(item => `${item.flags}: ${item.label}`),
    ...QUALITY_EXIT_CODES.map(item => `Exit ${item.code}: ${item.meaning}`),
  ].join('\n');
}

export function renderQualityErrorRecovery(): string {
  return 'Read the reported revision and diagnostic. Reconcile concurrent changes before retrying. A .quality.json with schemaVersion 4 or older is unsupported: preserve its bytes and ask the user how to proceed. Preserve other unsupported legacy files unchanged; the new protocol never imports their contents.';
}

export function renderReviewHelp(): string {
  return [
    `xirang quality review <change-name> ${option('version')} ${option('input')}|${option('from')}`,
    'Record one commit-bound Reviewer opinion or a main-Agent clarification. A clarification must reference the latest full-change PASS with a QUESTION, bind its distinct Git descendant, and precede any Opt disposition. The commit diff may only touch this Change directory or add or update Design Records bound to it in the commits. Clarification is not an independent Review. Revisions are compare-and-swap tokens.',
    renderExamples('Example Reviewer and main-Agent payloads',
      { reviewKind: 'full-change', commit: A, result: 'PASS', summary: 'Reviewed required inputs.', findings: ['QUESTION [design D1: supported inputs] Are optional inputs included?'] },
      { reviewKind: 'clarification', commit: B, basedOn: A, result: 'PASS', summary: 'Clarified the reviewed input scope.', findings: [] }),
    ...Object.values(clarificationDiagnostics).map(({ code, message }) => `${code}: ${message}`),
    renderQualityPayloadSchema('review'),
  ].join('\n\n');
}

export function renderOptHelp(): string {
  return [
    `xirang quality opt <change-name> ${option('version')} ${option('input')}|${option('from')}`,
    'Record actual delivered Opt opinions bound to baseCommit/resultCommit, including inspections with equal commits; not_performed means Opt did not run and cannot replace delivered history. The first base is the latest effective clarification commit, or the latest full-change PASS commit if none. Each subsequent base follows the prior delivery or a later passing Review on its result or descendant; within a batch, follow the preceding result. The coordinator commits retained changes first. The CLI does not select the disposition or run tests.',
    renderExamples('Example no-change inspection and not-run payloads',
      { disposition: 'delivered', opinions: [{ opinionId: 'inspection-1', baseCommit: B, resultCommit: B, summary: 'No changes retained.', findings: [] }] },
      { disposition: 'not_performed', reason: 'No further efficiency work was warranted.' }),
    `${optSequenceDiagnostic.code}: ${optSequenceDiagnostic.message}`,
    renderQualityPayloadSchema('opt'),
  ].join('\n\n');
}

export function renderSealHelp(): string {
  return [
    `xirang quality seal <change-name> ${option('version')} ${option('input')}|${option('from')}`,
    'The main Agent declares canRun, testsExpectedToPass, testScope and assessment for an existing commit. After the last changed Opt delivery, require a later full-change/incremental PASS on its result or Git descendant and bind Seal to that reviewed commit. A later no-change Opt does not clear the obligation; neither supplemental nor clarification satisfies it. Unresolved failures still block Seal. POST_OPT_REVIEW_REQUIRED means obtain the missing independent Review; SEAL_REVIEW_COMMIT_MISMATCH means use the reviewed commit. Seal does not compare that commit to HEAD or the workspace.',
    renderExamples('Example Seal payload',
      { commit: B, canRun: true, testsExpectedToPass: true, testScope: 'Required input cases', assessment: 'Verified the committed state.' }),
    renderQualityPayloadSchema('seal'),
  ].join('\n\n');
}

export function renderQualityCliReference(): string {
  return ['# Quality CLI', renderQualityOverview(), renderReviewHelp(), renderOptHelp(), renderSealHelp()].join('\n\n');
}
