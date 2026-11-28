import { lstatSync } from 'node:fs';
import path from 'node:path';
import { XIRANG_DIR_NAME } from './config.js';

function presentOrInaccessible(file: string): boolean {
  try {
    lstatSync(file);
    return true;
  } catch (error) {
    // Only a missing entry permits fallback. Report access errors from the
    // selected file's read; a dangling link is present even if its read fails.
    return (error as NodeJS.ErrnoException).code !== 'ENOENT';
  }
}

export function projectConfigPath(projectRoot: string) {
  const yaml = path.join(projectRoot, XIRANG_DIR_NAME, 'config.yaml');
  const yml = path.join(projectRoot, XIRANG_DIR_NAME, 'config.yml');
  const yamlPresent = presentOrInaccessible(yaml);
  const ymlPresent = presentOrInaccessible(yml);
  return {
    path: yamlPresent || !ymlPresent ? yaml : yml,
    present: yamlPresent || ymlPresent,
    ignoredPaths: yamlPresent && ymlPresent ? [yml] : [],
  };
}
