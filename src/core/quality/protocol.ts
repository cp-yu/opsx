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

export function renderQualityCommands(): string {
  return [
    `Subcommands: ${QUALITY_SUBCOMMANDS.map(name => `xirang quality ${name}`).join(', ')}`,
    ...Object.values(qualityOptionMetadata).map(item => `${item.flags}: ${item.label}`),
    ...QUALITY_EXIT_CODES.map(item => `Exit ${item.code}: ${item.meaning}`),
  ].join('\n');
}

export function renderQualityUsage(name: SchemaName): string {
  return `xirang quality ${name} <change-name> ${option('version')} ${option('input')}|${option('from')}`;
}

const examples = {
  review: () => renderExamples('Example Reviewer and main-Agent payloads',
      { reviewKind: 'full-change', commit: A, result: 'PASS', summary: 'Reviewed required inputs.', findings: ['QUESTION [design D1: supported inputs] Are optional inputs included?'] },
      { reviewKind: 'clarification', commit: B, basedOn: A, result: 'PASS', summary: 'Clarified the reviewed input scope.', findings: [] }),
  opt: () => renderExamples('Example no-change inspection and not-run payloads',
      { disposition: 'delivered', opinions: [{ opinionId: 'inspection-1', baseCommit: B, resultCommit: B, summary: 'No changes retained.', findings: [] }] },
      { disposition: 'not_performed', reason: 'No further efficiency work was warranted.' }),
  seal: () => renderExamples('Example Seal payload',
      { commit: B, canRun: true, testsExpectedToPass: true, testScope: 'Required input cases', assessment: 'Verified the committed state.' }),
};

const diagnostics = { review: Object.values(clarificationDiagnostics), opt: [optSequenceDiagnostic], seal: [] };

export function renderQualityReferenceInputs(name: SchemaName): string {
  return [examples[name](), ...diagnostics[name].map(({ code, message }) => `${code}: ${message}`), renderQualityPayloadSchema(name)].join('\n\n');
}

const inputConditions: Record<SchemaName, string> = {
  review: 'Requires an existing Git commit. A clarification additionally requires basedOn to name the latest full-change PASS with a QUESTION, an allowed Change/Record-only descendant diff and no Opt disposition.',
  opt: 'Delivered opinions require existing Git commits. The first base must match the effective full-change Review or clarification; subsequent deliveries must follow the preceding result or a later passing Review of its result or descendant.',
  seal: 'Requires an existing Git commit, a passing full-change Review, an Opt disposition and no unresolved failures. After changed Opt work, the commit must match a later full-change or incremental PASS on the result or a descendant.',
};

export function renderQualityCommandHelp(name: SchemaName): string {
  return [
    renderQualityUsage(name),
    'Input is a JSON payload. --input and --from are mutually exclusive; stdin is used when neither is supplied. --version is the non-negative compare-and-swap revision.',
    inputConditions[name],
    examples[name](),
    renderQualityPayloadSchema(name),
    ...QUALITY_EXIT_CODES.map(({ code, meaning }) => `Exit ${code}: ${meaning}`),
    ...diagnostics[name].map(({ code }) => code),
    ...(name === 'seal' ? ['POST_OPT_REVIEW_REQUIRED', 'SEAL_REVIEW_COMMIT_MISMATCH'] : []),
  ].join('\n\n');
}
