import { WorkflowManifestRegistry } from './templates/manifest/registry.js';

export type WorkflowId = (typeof WorkflowManifestRegistry.entries)[number]['workflowId'];

export const ALL_WORKFLOWS = WorkflowManifestRegistry.getAllWorkflowIds();
export const SKILL_NAMES = WorkflowManifestRegistry.getSkillNames();
export const WORKFLOW_TO_SKILL_DIR = WorkflowManifestRegistry.getSkillDirMap();

export function normalizeWorkflowIds(workflows?: readonly string[]): WorkflowId[] {
  const selected = new Set(workflows);
  return ALL_WORKFLOWS.filter(workflowId => selected.has(workflowId));
}
