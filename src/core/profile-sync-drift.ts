import path from 'path';
import * as fs from 'fs';
import { AI_TOOLS } from './config.js';
import { ArtifactSyncEngine } from './templates/sync-engine.js';
import { getConfiguredTools } from './shared/index.js';
import {
  ALL_WORKFLOWS,
  WORKFLOW_TO_SKILL_DIR,
  normalizeWorkflowIds,
  type WorkflowId,
} from './workflow-surface.js';

export { WORKFLOW_TO_SKILL_DIR } from './workflow-surface.js';

function toKnownWorkflows(workflows: readonly string[]): WorkflowId[] {
  return normalizeWorkflowIds(workflows);
}

/**
 * Returns tools that are configured via generated skill files.
 * Skills-only surface: tools with only command files are NOT configured.
 */
export function getConfiguredToolsForProfileSync(projectPath: string): string[] {
  return getConfiguredTools(projectPath);
}

/** Check complete generated content and ignore user-owned objects. */
export function hasToolProfileOrDeliveryDrift(
  projectPath: string,
  toolId: string,
  desiredWorkflows: readonly string[],
  version: string,
): boolean {
  return ArtifactSyncEngine.hasToolDrift({ projectPath, toolId, workflows: toKnownWorkflows(desiredWorkflows), version });
}

/**
 * Returns configured tools that currently need a profile sync.
 */
export function getToolsNeedingProfileSync(
  projectPath: string,
  desiredWorkflows: readonly string[],
  version: string,
  configuredTools?: readonly string[]
): string[] {
  const tools = configuredTools ? [...new Set(configuredTools)] : getConfiguredToolsForProfileSync(projectPath);
  return tools.filter((toolId) =>
    hasToolProfileOrDeliveryDrift(projectPath, toolId, desiredWorkflows, version)
  );
}

function getInstalledWorkflowsForTool(
  projectPath: string,
  toolId: string
): WorkflowId[] {
  const tool = AI_TOOLS.find((t) => t.value === toolId);
  if (!tool?.skillsDir) return [];

  const installed = new Set<WorkflowId>();
  const skillsDir = path.join(projectPath, tool.skillsDir, 'skills');

  for (const workflow of ALL_WORKFLOWS) {
    const dirName = WORKFLOW_TO_SKILL_DIR[workflow];
    const skillFile = path.join(skillsDir, dirName, 'SKILL.md');
    if (fs.existsSync(skillFile)) {
      installed.add(workflow);
    }
  }

  return [...installed];
}

/**
 * Detects whether the current project has any profile drift.
 * Skills-only surface: command files are ignored.
 */
export function hasProjectConfigDrift(
  projectPath: string,
  desiredWorkflows: readonly string[],
  version: string,
): boolean {
  const configuredTools = getConfiguredToolsForProfileSync(projectPath);
  if (getToolsNeedingProfileSync(projectPath, desiredWorkflows, version, configuredTools).length > 0) {
    return true;
  }

  const desiredSet = new Set(toKnownWorkflows(desiredWorkflows));

  for (const toolId of configuredTools) {
    const installed = getInstalledWorkflowsForTool(projectPath, toolId);
    if (installed.some((workflow) => !desiredSet.has(workflow))) {
      return true;
    }
  }

  return false;
}
