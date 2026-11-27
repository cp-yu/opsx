import { artifactReferences } from '../fragments/artifact-references.js';
import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export const COMMON_SKILL_NAME = 'xirang-common';

export function getCommonSkillTemplate(): SkillTemplate {
  const template = loadSkillGuidance('common');
  return { ...template, referenceFiles: [...artifactReferences(), ...template.referenceFiles ?? []] };
}
