import { z } from 'zod';

export const FileDefinitionSchema = z.object({
  purpose: z.string().trim().min(1),
  compilationRole: z.string().trim().min(1),
  content: z.object({
    includes: z.array(z.string().trim().min(1)).min(1),
    excludes: z.array(z.string().trim().min(1)).min(1),
  }),
  writePolicy: z.enum([
    'agent-authored',
    'cli-generated',
    'review-controlled',
    'workflow-managed',
  ]),
  validation: z.array(z.string().trim().min(1)).min(1),
});

// Runtime state types (not Zod - internal only)

// Slice 1: Simple completion tracking via filesystem
export type CompletedSet = Set<string>;

// Return type for blocked query
export interface BlockedArtifacts {
  [artifactId: string]: string[];
}

