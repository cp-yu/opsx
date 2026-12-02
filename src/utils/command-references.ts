/**
 * Workflow Reference Utilities
 *
 * Utilities for rendering workflow references to tool-specific invocation formats.
 * Skills-only workflow surface: tools without precise skill invocation metadata
 * receive a neutral skill invocation phrase rather than command syntax.
 */

import { WorkflowManifestRegistry } from '../core/templates/manifest/registry.js';
import type { WorkflowId } from '../core/workflow-surface.js';

interface RegisteredWorkflowReference {
  workflowId: WorkflowId;
  source: string;
}

const REGISTERED_WORKFLOW_REFERENCES: readonly RegisteredWorkflowReference[] = WorkflowManifestRegistry.entries.map(
  (entry) => ({
    workflowId: entry.workflowId,
    source: `/xirang:${entry.workflowId}`,
  })
);

/**
 * Render a workflow invocation for a specific tool.
 *
 * - Codex uses `$<skillDirName>` (precise skill invocation metadata).
 * - Claude uses `/<skillDirName>`.
 * - Pi uses `/skill:<skillDirName>`.
 * - OpenCode uses `/xirang-<workflowId>`.
 * - Other tools use a neutral skill invocation phrase.
 */
export function renderWorkflowInvocation(toolId: string, workflowId: WorkflowId): string {
  const workflow = WorkflowManifestRegistry.get(workflowId)!;

  if (toolId === 'codex') {
    return `$${workflow.skillDirName}`;
  }
  if (toolId === 'claude') {
    return `/${workflow.skillDirName}`;
  }
  if (toolId === 'pi') {
    return `/skill:${workflow.skillDirName}`;
  }
  if (toolId === 'opencode') {
    return `/xirang-${workflow.workflowId}`;
  }

  return `invoke the ${workflow.skillDirName} skill`;
}

export function transformWorkflowReferences(text: string, toolId: string): string {
  let transformed = text;

  for (const reference of REGISTERED_WORKFLOW_REFERENCES) {
    const target = renderWorkflowInvocation(toolId, reference.workflowId);
    if (target === reference.source) {
      continue;
    }
    transformed = transformed.split(reference.source).join(target);
  }

  return transformed;
}

export function transformToHyphenCommands(text: string): string {
  return transformWorkflowReferences(text, 'opencode');
}
