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

/** Preserve the entire literal path; exclude the documented artifact placeholders and directory examples. */
export function projectReferenceRoutes(text: string): string[] {
  return [...text.matchAll(/`(\.xirang\/references\/[^`\n]+)`|(\.xirang\/references\/[^\s`"'()[\]{}|,:;!?]+)/g)]
    .map(([, code, bare]) => code ?? bare.replace(/\.$/, ''))
    .filter(route => !/^\.xirang\/references\/artifacts\/<(?:artifact-id|id)>\.md$/.test(route));
}

/** Assembled stage and shared guidance, including the full set of reference bodies. */
export function guidanceSurfaces(template: SkillTemplate): Map<string, string> {
  const common = getCommonSkillTemplate();
  return new Map([
    ['stage skill', template.instructions],
    ['common skill', common.instructions],
    ...[...(template.referenceFiles ?? []), ...(common.referenceFiles ?? [])].map(({ path, content }) => [path, content] as const),
  ]);
}

/** Find phase routes anywhere the stage or its shared prerequisites can introduce them. */
export function phaseReferenceMentions(template: SkillTemplate, name: string) {
  return [...guidanceSurfaces(template)].flatMap(([source, text]) => text.split(/(?<=\.)\s+|\n/).map(clause => clause.trim())
    .filter(clause => clause.includes(`${name}.md`)).map(clause => ({ source, clause })));
}

/** Common's on-demand index is not a stage action; retain all other mentions to catch early routes. */
export function stageCoverageMentions(template: SkillTemplate) {
  return phaseReferenceMentions(template, 'records/coverage').filter(({ source, clause }) =>
    source !== 'common skill' || !/^\|\s*Check (?:design )?record coverage\s*\|\s*`?\.xirang\/references\/records\/coverage\.md`?\s*\|$/i.test(clause));
}
