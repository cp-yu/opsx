import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { validateChangeName } from '../../utils/change-utils.js';
import path from 'node:path';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_FILENAME_LENGTH = 255;
const EXPLORATION_ID = /^\d{8}T\d{6}Z-[a-f0-9]{8}$/;

export function validateRecordSlug(slug: string): string {
  if (!SLUG.test(slug)) throw new Error(`Invalid record slug: ${slug}`);
  return slug;
}

export function validateExplorationId(identity: string): string {
  if (!EXPLORATION_ID.test(identity)) throw new Error(`Invalid exploration identity: ${identity}`);
  return identity;
}

export function validateRecordFilename(filename: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.md$/.test(filename) || filename.length > MAX_FILENAME_LENGTH || /^(con|prn|aux|nul|com[0-9]|lpt[0-9])\./i.test(filename)) throw new Error(`Invalid record filename: ${filename}`);
  return filename;
}

export function assertContainedPath(
  root: string,
  target: string,
  pathApi: path.PlatformPath = path,
): string {
  const resolvedRoot = pathApi.resolve(root);
  const resolvedTarget = pathApi.resolve(target);
  const relative = pathApi.relative(resolvedRoot, resolvedTarget);
  if (relative === '..' || relative.startsWith(`..${pathApi.sep}`) || pathApi.isAbsolute(relative)) {
    throw new Error(`Managed path is outside its root: ${target}`);
  }
  return target;
}

export function projectRelativePosix(
  projectRoot: string,
  target: string,
  pathApi: path.PlatformPath = path,
): string {
  assertContainedPath(projectRoot, target, pathApi);
  return pathApi.relative(pathApi.resolve(projectRoot), pathApi.resolve(target)).split(pathApi.sep).join('/');
}

export const RECORD_SOURCE_FILE = 'record-source.md';
export const RECORD_COVERAGE_FILE = 'record-coverage.json';

async function checkRegularDirectories(directories: string[], code: string, label: string, allowMissing = false): Promise<boolean> {
  for (const directory of directories) {
    const stat = await fs.lstat(directory).catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return undefined;
      throw error;
    });
    if (!stat && allowMissing) return false;
    if (!stat?.isDirectory()) throw Object.assign(new Error(`${label} ancestor is not a regular directory: ${directory}`), { code });
  }
  return true;
}

export async function assertRegularDirectories(directories: string[], code: string, label: string): Promise<void> {
  await checkRegularDirectories(directories, code, label);
}

export function assertChangeDirectory(projectRoot: string, changeName: string): Promise<string>;
export function assertChangeDirectory(projectRoot: string, changeName: string, allowMissing: true): Promise<string | undefined>;
export async function assertChangeDirectory(projectRoot: string, changeName: string, allowMissing = false): Promise<string | undefined> {
  const validation = validateChangeName(changeName);
  if (!validation.valid || changeName === 'archive') throw Object.assign(new Error(validation.error ?? 'The archive is not an active Change'), { code: 'INVALID_CHANGE_NAME' });
  const root = path.resolve(projectRoot);
  const changesRoot = path.join(root, '.xirang', 'changes');
  const changeDir = path.resolve(changesRoot, changeName);
  const relative = path.relative(changesRoot, changeDir);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) throw Object.assign(new Error(`Invalid Change path: ${changeName}`), { code: 'INVALID_CHANGE_PATH' });
  if (await checkRegularDirectories([root, path.join(root, '.xirang'), changesRoot, changeDir], 'INVALID_CHANGE_PATH', 'Managed Change', allowMissing)) return changeDir;
}


export function changeCoveragePath(directory: string, filename: string): string {
  const readable = `${validateRecordFilename(filename).slice(0, -3)}.coverage.json`;
  // '@' separates encoded names; encoding case variants avoids aliases on case-insensitive filesystems.
  const name = filename === filename.toLowerCase() && readable.length <= MAX_FILENAME_LENGTH ? readable : `@${createHash('sha256').update(filename).digest('hex')}.coverage.json`;
  return path.join(directory, 'records', name);
}
