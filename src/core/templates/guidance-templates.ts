import path from 'node:path';
import { z } from 'zod';
import { renderQualityCommands, renderQualityReferenceInputs, renderQualityUsage, renderReviewerOpinionSchema } from '../quality/protocol.js';
import { reviewKindSchema } from '../quality/command-schema.js';
import { WorkflowManifestRegistry } from './manifest/registry.js';
import { assembleGuidance, readGuidanceSource } from './guidance-source.js';
import type { SkillTemplate, SkillReferenceFile } from './types.js';
import type { SubagentTemplate } from '../shared/subagent-generation.js';

function fragment(name: string) {
  return () => {
    const { body, sourcePath } = readGuidanceSource('fragments.md');
    const parts = body.split(/^## /m).slice(1);
    const matches = parts.filter(part => part.startsWith(`${name}\n`));
    if (matches.length !== 1) throw new Error(`Expected one '${name}' fragment in '${sourcePath}'`);
    return { body: matches[0].slice(name.length + 1).trimEnd(), sourcePath };
  };
}

export const guidancePlaceholders = {
  'common-prerequisite': fragment('common-prerequisite'),
  'decomposition-entry': fragment('decomposition-entry'),
  'internal-common-prerequisite': fragment('internal-common-prerequisite'),
  'model-context-entry': fragment('model-context-entry'),
  'semantic-authoring-entry': fragment('semantic-authoring-entry'),
  'test-quality-entry': fragment('test-quality-entry'),
  'business-specification-standard-root': fragment('business-specification-standard-root'),
  'contract-behavior-guidance': fragment('contract-behavior-guidance'),
  'open-ended-coverage': fragment('open-ended-coverage'),
  'artifact-doc-language-contract': fragment('artifact-doc-language-contract'),
  'workflow-stages': () => WorkflowManifestRegistry.entries.map(entry =>
    `| ${entry.workflowId} | ${entry.skillDirName} | ${entry.promptMeta.description} |`
  ).join('\n'),
  'quality-commands': renderQualityCommands,
  'quality-review-usage': () => renderQualityUsage('review'),
  'quality-review-inputs': () => renderQualityReferenceInputs('review'),
  'quality-opt-usage': () => renderQualityUsage('opt'),
  'quality-opt-inputs': () => renderQualityReferenceInputs('opt'),
  'quality-seal-usage': () => renderQualityUsage('seal'),
  'quality-seal-inputs': () => renderQualityReferenceInputs('seal'),
  'reviewer-opinion-schema': renderReviewerOpinionSchema,
  'reviewer-kind-check': () => `  if (!${JSON.stringify([...reviewKindSchema.options, 'partial'])}.includes(reviewKind)) return false;`,
};

const metadata = {
  name: z.string().min(1),
  description: z.string().min(1),
  metadata: z.record(z.string(), z.string()).optional(),
};
const skillMetadata = z.strictObject({
  ...metadata,
  license: z.string().optional(),
  compatibility: z.string().optional(),
  references: z.array(z.string()).optional(),
});
const agentMetadata = z.strictObject({
  ...metadata,
  tools: z.array(z.string()).optional(),
  disallowedTools: z.array(z.string()).optional(),
  model: z.string().optional(),
  mode: z.string().optional(),
  referenceDependencies: z.array(z.string()).optional(),
});

function readMetadata<T>(source: ReturnType<typeof readGuidanceSource>, schema: z.ZodType<T>): T {
  const parsed = schema.safeParse(source.frontmatter);
  if (!parsed.success) throw new Error(`Invalid frontmatter in '${source.sourcePath}': ${parsed.error.message}`);
  return parsed.data;
}

export function loadSkillGuidance(name: string): SkillTemplate {
  const source = readGuidanceSource(path.join('skills', `${name}.md`));
  const { references, ...fields } = readMetadata(source, skillMetadata);
  return {
    ...fields,
    instructions: assembleGuidance(source, guidancePlaceholders),
    ...(references ? { referenceFiles: references.map(loadReferenceGuidance) } : {}),
  };
}

export function loadAgentGuidance(name: string): SubagentTemplate {
  const source = readGuidanceSource(path.join('agents', `${name}.md`));
  const { referenceDependencies, ...fields } = readMetadata(source, agentMetadata);
  return {
    ...fields,
    prompt: assembleGuidance(source, guidancePlaceholders),
    ...(referenceDependencies ? { referenceDependencies: referenceDependencies.map(loadReferenceGuidance) } : {}),
  };
}

function loadReferenceGuidance(relativePath: string): SkillReferenceFile {
  const source = readGuidanceSource(relativePath);
  return { path: relativePath, content: assembleGuidance(source, guidancePlaceholders) };
}
