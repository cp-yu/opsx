/**
 * Tool Detection Utilities
 *
 * Shared utilities for detecting tool configurations and version status.
 */

import path from 'path';
import fs from 'node:fs';
import { ToolProfileRegistry } from '../templates/tool-profile/index.js';
import { SKILL_NAMES } from '../workflow-surface.js';
import { COMMON_SKILL_NAME } from '../templates/workflows/common.js';
import { generatedSkillVersion, hasRealArtifactParents } from './artifact-ownership.js';

export {
  SKILL_NAMES,
  COMMAND_IDS,
  WORKFLOW_TO_COMMAND_SLUG,
  getCommandSlug,
} from '../workflow-surface.js';
export type { SkillName, CommandId } from '../workflow-surface.js';

/**
 * Status of skill configuration for a tool.
 */
export interface ToolSkillStatus {
  /** Whether the tool has any skills configured */
  configured: boolean;
  /** Whether all skills are configured */
  fullyConfigured: boolean;
  /** Number of skills currently configured */
  skillCount: number;
}

/**
 * Version information for a tool's skills.
 */
export interface ToolVersionStatus {
  /** The tool ID */
  toolId: string;
  /** The tool's display name */
  toolName: string;
  /** Whether the tool has any skills configured */
  configured: boolean;
  /** The generatedBy version found in the skill files, or null if not found */
  generatedByVersion: string | null;
  /** Whether the tool needs updating (version mismatch or missing) */
  needsUpdate: boolean;
}

/**
 * Gets the list of tools with skillsDir configured.
 * Derives from ToolProfileRegistry.
 */
export function getToolsWithSkillsDir(): string[] {
  return ToolProfileRegistry.getToolsWithSkills();
}

function readToolSkillVersion(projectRoot: string, skillsDir: string, skillName: string): string | null {
  const file = path.join(projectRoot, skillsDir, 'skills', skillName, 'SKILL.md');
  return hasRealArtifactParents(projectRoot, file) ? extractGeneratedByVersion(file) : null;
}

/** Checks which configured workflow skills are actually managed by Xirang. */
export function getToolSkillStatus(projectRoot: string, toolId: string): ToolSkillStatus {
  const profile = ToolProfileRegistry.get(toolId);
  if (!profile?.skillsDir) {
    return { configured: false, fullyConfigured: false, skillCount: 0 };
  }

  const { skillsDir } = profile;
  const skillCount = SKILL_NAMES.filter(name => readToolSkillVersion(projectRoot, skillsDir, name) !== null).length;
  const commonInstalled = readToolSkillVersion(projectRoot, skillsDir, COMMON_SKILL_NAME) !== null;
  return {
    configured: skillCount > 0 || commonInstalled,
    fullyConfigured: skillCount === SKILL_NAMES.length,
    skillCount,
  };
}

/**
 * Gets the skill status for all tools with skillsDir configured.
 */
export function getToolStates(projectRoot: string): Map<string, ToolSkillStatus> {
  const states = new Map<string, ToolSkillStatus>();
  const toolIds = ToolProfileRegistry.getToolsWithSkills();

  for (const toolId of toolIds) {
    states.set(toolId, getToolSkillStatus(projectRoot, toolId));
  }

  return states;
}

/**
 * Extracts the generatedBy version from a skill file's YAML frontmatter.
 * Missing or unmanaged files return null; inspection failures must reach the caller.
 */
export function extractGeneratedByVersion(skillFilePath: string): string | null {
  try {
    return fs.lstatSync(skillFilePath).isFile() ? generatedSkillVersion(fs.readFileSync(skillFilePath, 'utf8')) : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new Error(`Cannot inspect skill ${skillFilePath}: ${(error as Error).message}`, { cause: error });
  }
}

/**
 * Gets version status for a tool by reading the first managed skill.
 */
export function getToolVersionStatus(
  projectRoot: string,
  toolId: string,
  currentVersion: string
): ToolVersionStatus {
  const profile = ToolProfileRegistry.get(toolId);
  if (!profile?.skillsDir) {
    return {
      toolId,
      toolName: toolId,
      configured: false,
      generatedByVersion: null,
      needsUpdate: false,
    };
  }

  let generatedByVersion: string | null = null;
  for (const skillName of [...SKILL_NAMES, COMMON_SKILL_NAME]) {
    generatedByVersion = readToolSkillVersion(projectRoot, profile.skillsDir, skillName);
    if (generatedByVersion !== null) break;
  }
  const configured = generatedByVersion !== null;
  const needsUpdate = configured && generatedByVersion !== currentVersion;

  return {
    toolId,
    toolName: profile.name,
    configured,
    generatedByVersion,
    needsUpdate,
  };
}

/**
 * Gets all configured tools in the project.
 */
export function getConfiguredTools(projectRoot: string): string[] {
  return ToolProfileRegistry.getToolsWithSkills().filter(
    (toolId) => getToolSkillStatus(projectRoot, toolId).configured
  );
}

/**
 * Gets version status for all configured tools.
 */
export function getAllToolVersionStatus(
  projectRoot: string,
  currentVersion: string
): ToolVersionStatus[] {
  const configuredTools = getConfiguredTools(projectRoot);
  return configuredTools.map((toolId) =>
    getToolVersionStatus(projectRoot, toolId, currentVersion)
  );
}
