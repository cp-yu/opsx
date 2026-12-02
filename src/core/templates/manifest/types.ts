/**
 * Workflow manifest types.
 * Canonical source-of-truth types for workflow artifact generation.
 */

import type { SkillTemplate } from '../types.js';

export interface WorkflowPromptMeta {
  description: string;
}

export interface WorkflowManifestEntry {
  workflowId: string;
  skillDirName: string;
  promptMeta: WorkflowPromptMeta;
  getSkillTemplate: () => SkillTemplate;
}
