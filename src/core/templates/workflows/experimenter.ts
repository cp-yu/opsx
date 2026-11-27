import { loadAgentGuidance } from '../guidance-templates.js';
import type { SubagentTemplate } from '../../shared/subagent-generation.js';

export function getExperimenterSubagentTemplate(): SubagentTemplate {
  return loadAgentGuidance('experimenter');
}
