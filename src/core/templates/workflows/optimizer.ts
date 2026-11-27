import { loadAgentGuidance } from '../guidance-templates.js';
import type { SubagentTemplate } from '../../shared/subagent-generation.js';

export function getOptimizerSubagentTemplate(): SubagentTemplate {
  return loadAgentGuidance('optimizer');
}
