/**
 * Canonical Workflow Manifest Registry.
 *
 * Single source of truth for all workflow artifact definitions.
 * Projections (skill names and workflow IDs) are derived from this registry.
 */

import {
  getExploreSkillTemplate,
  getApplyChangeSkillTemplate,
  getArchiveChangeSkillTemplate,
  getXirangProposeSkillTemplate,
  getBuildSkillTemplate,
  getSnackSkillTemplate,
} from '../skill-templates.js';

import type { WorkflowManifestEntry } from './types.js';

// ---------------------------------------------------------------------------
// Manifest entries
// ---------------------------------------------------------------------------

const MANIFEST_ENTRIES: readonly WorkflowManifestEntry[] = [
  {
    workflowId: 'propose',
    skillDirName: 'xirang-propose',
    promptMeta: {
      description: 'Create proposal, design, and tasks from a request',
    },
    getSkillTemplate: getXirangProposeSkillTemplate,
  },
  {
    workflowId: 'explore',
    skillDirName: 'xirang-explore',
    promptMeta: {
      description: 'Investigate a problem before implementation',
    },
    getSkillTemplate: getExploreSkillTemplate,
  },
  {
    workflowId: 'apply',
    skillDirName: 'xirang-apply-change',
    promptMeta: {
      description: 'Implement tasks from the current change',
    },
    getSkillTemplate: getApplyChangeSkillTemplate,
  },
  {
    workflowId: 'archive',
    skillDirName: 'xirang-archive-change',
    promptMeta: {
      description: 'Deliver or abandon a Change',
    },
    getSkillTemplate: getArchiveChangeSkillTemplate,
  },
  {
    workflowId: 'build',
    skillDirName: 'xirang-build',
    promptMeta: {
      description: 'Build or rebuild one reviewed Architecture and Specs Candidate',
    },
    getSkillTemplate: getBuildSkillTemplate,
  },
  {
    workflowId: 'snack',
    skillDirName: 'xirang-snack',
    promptMeta: {
      description: 'Reconcile implemented code with the complete Semantic Delta',
    },
    getSkillTemplate: getSnackSkillTemplate,
  },
];

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

const BY_ID = new Map<string, WorkflowManifestEntry>(
  MANIFEST_ENTRIES.map((e) => [e.workflowId, e])
);

export const WorkflowManifestRegistry = {
  entries: MANIFEST_ENTRIES,

  get(workflowId: string): WorkflowManifestEntry | undefined {
    return BY_ID.get(workflowId);
  },

  getAllWorkflowIds(): readonly string[] {
    return MANIFEST_ENTRIES.map((e) => e.workflowId);
  },

  getSkillNames(): readonly string[] {
    return MANIFEST_ENTRIES.map((e) => e.skillDirName);
  },

  getSkillDirMap(): Record<string, string> {
    return Object.fromEntries(MANIFEST_ENTRIES.map((e) => [e.workflowId, e.skillDirName]));
  },

  filterByWorkflowIds(workflowFilter?: readonly string[]): readonly WorkflowManifestEntry[] {
    if (!workflowFilter || workflowFilter.length === 0) {
      return MANIFEST_ENTRIES;
    }
    const filter = new Set(workflowFilter);
    return MANIFEST_ENTRIES.filter((e) => filter.has(e.workflowId));
  },
} as const;
