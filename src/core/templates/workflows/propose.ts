import { loadSkillGuidance } from '../guidance-templates.js';
import type { SkillTemplate } from '../types.js';

export function getXirangProposeSkillTemplate(): SkillTemplate {
  return loadSkillGuidance('propose');
}
