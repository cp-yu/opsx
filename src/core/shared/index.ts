/**
 * Shared Utilities
 *
 * Common code shared between setup and update commands.
 */

export {
  type ToolSkillStatus,
  type ToolVersionStatus,
  getToolsWithSkillsDir,
  getToolSkillStatus,
  getToolStates,
  extractGeneratedByVersion,
  getToolVersionStatus,
  getConfiguredTools,
  getAllToolVersionStatus,
} from './tool-detection.js';

export {
  type SkillTemplateEntry,
  getSkillTemplates,
  generateSkillContent,
} from './skill-generation.js';
