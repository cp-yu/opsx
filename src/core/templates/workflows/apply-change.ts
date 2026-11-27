import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getApplyChangeSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('apply-change');
}
