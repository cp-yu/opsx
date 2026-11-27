import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';
import { DELTA_NOOP_MARKER } from '../model/paths.js';
import { PARTITIONS } from '../model/types.js';

const ArtifactDefinitionSchema = z.strictObject({
  id: z.string().min(1),
  generates: z.string().min(1),
  completionMarker: z.string().min(1).optional(),
  requires: z.array(z.string()),
  guidance: z.string().min(1),
});

const ChangeArtifactsDefinitionSchema = z.strictObject({
  artifacts: z.array(ArtifactDefinitionSchema).min(1),
});

export type ArtifactDefinition = z.infer<typeof ArtifactDefinitionSchema>;
export type ChangeArtifactsDefinition = z.infer<typeof ChangeArtifactsDefinitionSchema>;

const definitionPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'definitions', 'change-artifacts.yaml');

export function parseChangeArtifactsDefinition(content: string): ChangeArtifactsDefinition {
  const input = parseYaml(content);
  const result = ChangeArtifactsDefinitionSchema.safeParse(input);
  if (!result.success) {
    const issues = result.error.issues.map(({ path, message }) => {
      const [collection, index, ...field] = path;
      const id = collection === 'artifacts' && typeof index === 'number' ? input?.artifacts?.[index]?.id : undefined;
      return `${typeof id === 'string' ? `artifact '${id}'.${field.join('.')}` : path.join('.')}: ${message}`;
    });
    throw new Error(issues.join(', '));
  }
  const { artifacts } = result.data;
  validateNoDuplicateIds(artifacts);
  validateRequiresReferences(artifacts);
  validateNoCycles(artifacts);
  return result.data;
}

// Validate the fixed Change lifecycle after checking the generic YAML shape.
// These checks constrain the package data; the returned graph still comes from YAML.
const builtInDependencies = {
  proposal: [],
  'semantic-delta': ['proposal'],
  design: ['proposal'],
  tasks: ['semantic-delta', 'design'],
} satisfies Record<string, string[]>;

function validateBuiltInGraph({ artifacts }: ChangeArtifactsDefinition): void {
  for (const artifact of artifacts) {
    if (!Object.hasOwn(builtInDependencies, artifact.id)) throw new Error(`Unexpected built-in artifact '${artifact.id}'`);
    const expected: readonly string[] = builtInDependencies[artifact.id as keyof typeof builtInDependencies];
    if (artifact.requires.length !== expected.length || expected.some(id => !artifact.requires.includes(id))) {
      throw new Error(`Artifact '${artifact.id}' must require [${expected.join(', ')}]`);
    }
    const isDelta = artifact.id === 'semantic-delta';
    const generates = isDelta ? `{${PARTITIONS.join(',')}}/**/*` : `${artifact.id}.md`;
    const completionMarker = isDelta ? DELTA_NOOP_MARKER : undefined;
    if (artifact.generates !== generates) throw new Error(`Artifact '${artifact.id}'.generates must be '${generates}'`);
    if (artifact.completionMarker !== completionMarker) {
      throw new Error(`Artifact '${artifact.id}'.completionMarker must ${completionMarker ? `be '${completionMarker}'` : 'be omitted'}`);
    }
  }
  for (const id of Object.keys(builtInDependencies)) {
    if (!artifacts.some(artifact => artifact.id === id)) throw new Error(`Missing built-in artifact '${id}'`);
  }
}

export function loadChangeArtifactsDefinition(): ChangeArtifactsDefinition {
  try {
    const definition = parseChangeArtifactsDefinition(readFileSync(definitionPath, 'utf8'));
    validateBuiltInGraph(definition);
    return definition;
  } catch (error) {
    throw new Error(`Cannot load Change artifacts definition '${definitionPath}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

/**
 * Validates that there are no duplicate artifact IDs.
 */
function validateNoDuplicateIds(artifacts: ArtifactDefinition[]): void {
  const seen = new Set<string>();
  for (const artifact of artifacts) {
    if (seen.has(artifact.id)) {
      throw new Error(`Duplicate artifact ID: ${artifact.id}`);
    }
    seen.add(artifact.id);
  }
}

/**
 * Validates that all `requires` references point to valid artifact IDs.
 */
function validateRequiresReferences(artifacts: ArtifactDefinition[]): void {
  const validIds = new Set(artifacts.map(a => a.id));

  for (const artifact of artifacts) {
    for (const req of artifact.requires) {
      if (!validIds.has(req)) {
        throw new Error(
          `Invalid dependency reference in artifact '${artifact.id}': '${req}' does not exist`
        );
      }
    }
  }
}

/**
 * Validates that there are no cyclic dependencies.
 * Uses DFS to detect cycles and reports the full cycle path.
 */
function validateNoCycles(artifacts: ArtifactDefinition[]): void {
  const artifactMap = new Map(artifacts.map(a => [a.id, a]));
  const visited = new Set<string>();
  const inStack = new Set<string>();
  const parent = new Map<string, string>();

  function dfs(id: string): string | null {
    visited.add(id);
    inStack.add(id);

    const artifact = artifactMap.get(id);
    if (!artifact) return null;

    for (const dep of artifact.requires) {
      if (!visited.has(dep)) {
        parent.set(dep, id);
        const cycle = dfs(dep);
        if (cycle) return cycle;
      } else if (inStack.has(dep)) {
        // Found a cycle - reconstruct the path
        const cyclePath = [dep];
        let current = id;
        while (current !== dep) {
          cyclePath.unshift(current);
          current = parent.get(current)!;
        }
        cyclePath.unshift(dep);
        return cyclePath.join(' → ');
      }
    }

    inStack.delete(id);
    return null;
  }

  for (const artifact of artifacts) {
    if (!visited.has(artifact.id)) {
      const cycle = dfs(artifact.id);
      if (cycle) {
        throw new Error(`Cyclic dependency detected: ${cycle}`);
      }
    }
  }
}
