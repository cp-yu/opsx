import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getExploreSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('explore');
}
