/**
 * Tool Profile Registry.
 *
 * Maps every AI tool to its skill generation capabilities.
 * Skills-only workflow surface: command adapter metadata is no longer tracked.
 */

import { AI_TOOLS } from '../../config.js';
import type { ToolProfile } from './types.js';

function buildProfiles(): ToolProfile[] {
  return AI_TOOLS
    .filter((t) => t.available)
    .map((t) => ({
      toolId: t.value,
      name: t.name,
      skillsDir: t.skillsDir,
      ...(t.agentsDir ? { agentsDir: t.agentsDir } : {}),
      ...(t.agentFormat ? { agentFormat: t.agentFormat } : {}),
    }));
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const PROFILES = buildProfiles();
const BY_ID = new Map<string, ToolProfile>(PROFILES.map((p) => [p.toolId, p]));

export const ToolProfileRegistry = {
  profiles: PROFILES,

  get(toolId: string): ToolProfile | undefined {
    return BY_ID.get(toolId);
  },

  has(toolId: string): boolean {
    return BY_ID.has(toolId);
  },

  getToolsWithSkills(): string[] {
    return PROFILES.filter((p) => p.skillsDir).map((p) => p.toolId);
  },

  getToolsWithSubagents(): string[] {
    return PROFILES.filter((p) => p.agentsDir && p.agentFormat).map((p) => p.toolId);
  },

  supportsSkills(toolId: string): boolean {
    const profile = BY_ID.get(toolId);
    return profile?.skillsDir !== undefined;
  },

  supportsSubagents(toolId: string): boolean {
    const profile = BY_ID.get(toolId);
    return profile?.agentsDir !== undefined && profile.agentFormat !== undefined;
  },
} as const;
