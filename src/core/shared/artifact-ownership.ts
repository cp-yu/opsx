import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const RELEASE_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function managedVersion(content: string, authors: readonly string[]): string | null {
  const frontmatter = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!frontmatter) return null;
  try {
    const data = parse(frontmatter[1]) as { metadata?: { author?: string; generatedBy?: unknown } } | null;
    const { author, generatedBy } = data?.metadata ?? {};
    return author !== undefined && authors.includes(author) && typeof generatedBy === 'string' && RELEASE_VERSION.test(generatedBy) ? generatedBy : null;
  } catch {
    return null;
  }
}

export function generatedSkillVersion(content: string): string | null {
  return managedVersion(content, ['xirang']);
}

/** Previous generator names are evidence only at explicitly retired paths. */
export function hasRetiredArtifactOwnership(content: string): boolean {
  return managedVersion(content, ['xirang', 'opsx', 'openspec']) !== null;
}

export function hasGeneratedSkillOwnership(content: string): boolean {
  return generatedSkillVersion(content) !== null;
}

/** Find the first existing ancestor that is not a real workspace directory. */
export function blockedArtifactParent(projectPath: string, file: string): string | undefined {
  const parent = path.dirname(file);
  const directories = path.relative(projectPath, parent).split(path.sep).filter(Boolean);
  if (directories[0] === '..') return parent;
  let directory = projectPath;
  for (const part of directories) {
    directory = path.join(directory, part);
    try {
      if (!fs.lstatSync(directory).isDirectory()) return directory;
    } catch (error) {
      // An absent branch can be created; all subsequent directories are absent too.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
      throw error;
    }
  }
  return undefined;
}

export function hasRealArtifactParents(projectPath: string, file: string): boolean {
  return blockedArtifactParent(projectPath, file) === undefined;
}
