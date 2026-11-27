import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export function generatedSkillVersion(content: string): string | null {
  const frontmatter = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!frontmatter) return null;
  try {
    const data = parse(frontmatter[1]) as { metadata?: { generatedBy?: unknown } } | null;
    const version = data?.metadata?.generatedBy;
    return typeof version === 'string' ? version : null;
  } catch {
    return null;
  }
}

export function hasGeneratedSkillOwnership(content: string): boolean {
  return generatedSkillVersion(content) !== null;
}

/** Only workspace directories, not links or user files, can contain managed artifacts. */
export function hasRealArtifactParents(projectPath: string, file: string): boolean {
  const directories = path.relative(projectPath, path.dirname(file)).split(path.sep).filter(Boolean);
  let directory = projectPath;
  for (const part of directories) {
    if (part === '..') return false;
    directory = path.join(directory, part);
    try {
      if (!fs.lstatSync(directory).isDirectory()) return false;
    } catch (error) {
      // An absent branch can be created; all subsequent directories are absent too.
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true;
      throw error;
    }
  }
  return true;
}
