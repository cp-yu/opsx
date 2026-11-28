import type { SkillTemplate } from '../../src/core/templates/types.js';
import { getCommonSkillTemplate } from '../../src/core/templates/workflows/common.js';

/** Resolve the common dependency when inspecting a stage's applicable guidance. */
export function withCommonGuidance(template: SkillTemplate): SkillTemplate {
  const common = getCommonSkillTemplate();
  return {
    ...template,
    instructions: [template.instructions, common.instructions, ...(common.referenceFiles ?? []).filter(file => !file.path.startsWith('references/artifacts/') && file.path !== 'references/records/use.md').map(file => file.content)].join('\n'),
    referenceFiles: [...(template.referenceFiles ?? []), ...(common.referenceFiles ?? [])],
  };
}

export function commonReference(name: string): string {
  const reference = getCommonSkillTemplate().referenceFiles?.find(file => file.path === `references/${name}.md`);
  if (!reference) throw new Error(`Common did not deliver ${name}.md`);
  return reference.content;
}

export function workflowReference(template: SkillTemplate, name: string): string {
  const reference = template.referenceFiles?.find(file => file.path === `references/${name}.md`);
  if (!reference) throw new Error(`Workflow did not deliver ${name}.md`);
  return reference.content;
}

export function withPhaseGuidance(template: SkillTemplate, ...phases: string[]): SkillTemplate {
  return {
    ...template,
    instructions: [template.instructions, ...phases.map(phase => workflowReference(template, phase))].join('\n'),
  };
}

/** Concrete paths, not examples such as artifacts/<id>.md. Keep suffixes such as .md.bak. */
export function projectReferenceRoutes(text: string): string[] {
  return [...text.matchAll(/\.xirang\/references\/[\w./\\-]+/g)]
    .map(([token]) => token.replace(/\.+$/, ''))
    .filter(token => !token.endsWith('/'));
}

/** Find phase routes anywhere the stage or its shared prerequisites can introduce them. */
export function phaseReferenceMentions(template: SkillTemplate, name: string) {
  const common = getCommonSkillTemplate();
  const sources = new Map<string, string>([
    ['stage skill', template.instructions],
    ['common skill', common.instructions],
    ...[...(template.referenceFiles ?? []), ...(common.referenceFiles ?? [])].map(({ path, content }) => [path, content] as const),
  ]);
  return [...sources].flatMap(([source, text]) => text.split(/(?<=\.)\s+|\n/).map(clause => clause.trim())
    .filter(clause => clause.includes(`${name}.md`)).map(clause => ({ source, clause })));
}
