import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getArchiveChangeSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('archive-change');
}
