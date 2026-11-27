import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getSnackSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('snack');
}
