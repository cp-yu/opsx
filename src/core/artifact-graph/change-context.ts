import * as fs from 'node:fs';
import * as path from 'node:path';
import { loadChangeArtifactsDefinition } from './definition.js';
import { ArtifactGraph } from './graph.js';
import { detectCompleted } from './state.js';
import { readProjectConfig } from '../project-config.js';
import { FileSystemUtils } from '../../utils/file-system.js';
import { XIRANG_DIR_NAME } from '../config.js';
import type { CompletedSet } from './types.js';

/**
 * Change context containing graph, completion state, and metadata.
 */
export interface ChangeContext {
  /** The artifact dependency graph */
  graph: ArtifactGraph;
  /** Set of completed artifact IDs */
  completed: CompletedSet;
  /** Schema name being used */
  schemaName: string;
  /** Change name */
  changeName: string;
  /** Path to the change directory */
  changeDir: string;
}

/**
 * Status of a single artifact in the workflow.
 */
export interface ArtifactStatus {
  /** Artifact ID */
  id: string;
  /** Output path pattern */
  outputPath: string;
  /** Status: done, ready, or blocked */
  status: 'done' | 'ready' | 'blocked';
  /** Missing dependencies (only for blocked) */
  missingDeps?: string[];
}

/**
 * Formatted change status.
 */
export interface ChangeStatus {
  /** Change name */
  changeName: string;
  /** Schema name */
  schemaName: string;
  /** Whether all artifacts are complete */
  isComplete: boolean;
  /** Status of each artifact */
  artifacts: ArtifactStatus[];
}

/** Loads the fixed artifact graph and completion state for a Change. */
export function loadChangeContext(projectRoot: string, changeName: string): ChangeContext {
  const changePath = path.join(projectRoot, XIRANG_DIR_NAME, 'changes', changeName);
  const stat = fs.lstatSync(changePath, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) {
    throw new Error(`INVALID_CHANGE_DIRECTORY: ${changePath} must be a directory, not a file or symbolic link.`);
  }

  const changeDir = FileSystemUtils.canonicalizeExistingPath(changePath);
  const graph = new ArtifactGraph(loadChangeArtifactsDefinition());
  const completed = detectCompleted(graph, changeDir);
  // This field reports the effective project value; it does not choose a graph.
  const schemaName = readProjectConfig(projectRoot, () => {})?.schema ?? 'semantic-model';

  return { graph, completed, schemaName, changeName, changeDir };
}

/**
 * Formats the status of all artifacts in a change.
 *
 * @param context - Change context
 * @returns Formatted change status
 */
export function formatChangeStatus(context: ChangeContext): ChangeStatus {
  const artifacts = context.graph.getAllArtifacts();
  const ready = new Set(context.graph.getNextArtifacts(context.completed));
  const blocked = context.graph.getBlocked(context.completed);

  const artifactStatuses: ArtifactStatus[] = artifacts.map(artifact => {
    if (context.completed.has(artifact.id)) {
      return {
        id: artifact.id,
        outputPath: artifact.generates,
        status: 'done' as const,
      };
    }

    if (ready.has(artifact.id)) {
      return {
        id: artifact.id,
        outputPath: artifact.generates,
        status: 'ready' as const,
      };
    }

    return {
      id: artifact.id,
      outputPath: artifact.generates,
      status: 'blocked' as const,
      missingDeps: blocked[artifact.id] ?? [],
    };
  });

  // Sort by build order for consistent output
  const buildOrder = context.graph.getBuildOrder();
  const orderMap = new Map(buildOrder.map((id, idx) => [id, idx]));
  artifactStatuses.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));

  return {
    changeName: context.changeName,
    schemaName: context.schemaName,
    isComplete: context.graph.isComplete(context.completed),
    artifacts: artifactStatuses,
  };
}
