import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getBuildSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('build');
}
