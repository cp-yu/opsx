import { isUtf8 } from 'node:buffer';
import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { describeError, diagnostic } from '../../utils/output.js';
import { canonicalJson } from '../semantic-diff.js';
import { captureRelevantBaseline } from './baseline.js';
import { insertRecordBinding, normalizeRecordPayload, parseDesignRecord, parseRecordRouting, renderDesignRecord } from './document.js';
import {
  assertChangeDirectory,
  assertContainedPath,
  changeCoveragePath,
  projectRelativePosix,
  validateRecordFilename,
} from './paths.js';
import { applyRecordPatch, assertRecordStructure, compareStructure, diffStructure, summarizeRecord } from './structure.js';
import type { DerivedStructureObject, DesignRecordDocument, DesignRecordInput, DesignRecordPayload, RecordPayloadDiff, RecordSummary } from './types.js';
import type { SemanticModel } from '../model/types.js';

export type RecordWorkspaceErrorCode =
  | 'RECORD_WRITE_BUSY'
  | 'RECORD_NOT_FOUND'
  | 'INVALID_RECORD_ROUTING'
  | 'RECORD_ALREADY_BOUND'
  | 'CONTEXT_MISMATCH'
  | 'EMPTY_PAYLOAD'
  | 'UNSAFE_MANAGED_PATH'
  | 'MANAGED_PATH_CONFLICT'
  | 'UNSUPPORTED_RECORD_VERSION'
  ;

export class RecordWorkspaceError extends Error {
  constructor(public readonly code: RecordWorkspaceErrorCode, message: string, public readonly details?: Record<string, unknown>) {
    super(message);
    this.name = 'RecordWorkspaceError';
  }
}

export interface RecordSemanticContext {
  model: SemanticModel | null;
  semanticModelFingerprint: string;
}

export interface RecordWorkspaceRecord {
  path: string;
  absolutePath: string;
  sourceVersion: string;
  bytes: Buffer;
  document: DesignRecordDocument;
}

export interface RecordUpdateResult {
  record: RecordWorkspaceRecord;
  diff: RecordPayloadDiff;
  derived: DerivedStructureObject[];
  summary: RecordSummary;
}

function workspaceError(code: RecordWorkspaceErrorCode, message: string, details?: Record<string, unknown>): never {
  throw new RecordWorkspaceError(code, message, details);
}

async function lstat(target: string): Promise<Awaited<ReturnType<typeof fs.lstat>> | undefined> {
  return fs.lstat(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
}

async function ensureDirectory(target: string): Promise<void> {
  const stat = await lstat(target);
  if (stat) {
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      workspaceError('UNSAFE_MANAGED_PATH', `Managed directory is not a regular directory: ${target}`);
    }
    return;
  }
  await fs.mkdir(target).catch(async (error: NodeJS.ErrnoException) => {
    if (error.code !== 'EEXIST' || !await inspectDirectory(target)) throw error;
  });
}

async function assertProjectRoot(projectRoot: string): Promise<string> {
  const root = path.resolve(projectRoot);
  const rootStat = await lstat(root);
  if (!rootStat?.isDirectory() || rootStat.isSymbolicLink()) {
    workspaceError('UNSAFE_MANAGED_PATH', `Project root is not a regular directory: ${root}`);
  }
  return root;
}

async function inspectDirectory(target: string): Promise<string | undefined> {
  const stat = await lstat(target);
  if (!stat) return undefined;
  if (stat.isSymbolicLink() || !stat.isDirectory()) {
    workspaceError('UNSAFE_MANAGED_PATH', `Managed directory is not a regular directory: ${target}`);
  }
  return target;
}

async function inspectRecordRoot(projectRoot: string): Promise<string | undefined> {
  const root = await assertProjectRoot(projectRoot);
  const xirang = await inspectDirectory(path.join(root, '.xirang'));
  if (!xirang) return undefined;
  return inspectDirectory(path.join(xirang, 'records'));
}

async function ensureRecordRoot(projectRoot: string): Promise<string> {
  const root = await assertProjectRoot(projectRoot);
  const xirang = path.join(root, '.xirang');
  await ensureDirectory(xirang);
  const changes = path.join(xirang, 'records');
  await ensureDirectory(changes);
  return changes;
}

/** CLI Record mutations share a workspace lock. A competing operation fails without writing. */
export async function withRecordWriteLock<T>(projectRoot: string, action: () => Promise<T>, json?: boolean): Promise<T> {
  const root = path.join(await assertProjectRoot(projectRoot), '.xirang');
  if (!await inspectDirectory(root)) workspaceError('RECORD_NOT_FOUND', 'Xirang workspace does not exist');
  const lock = path.join(root, '.record-write-lock');
  try {
    await fs.mkdir(lock);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    workspaceError('RECORD_WRITE_BUSY', `Record write lock exists: ${lock}. Retry after the other Xirang command finishes; remove it only after verifying no writer is active.`);
  }
  try { return await action(); }
  finally {
    try { await fs.rmdir(lock); }
    catch (error) {
      diagnostic(`Could not release Record write lock ${lock}: ${describeError(error)}. Keep the operation result; remove the lock only after verifying no writer is active.`, 'RECORD_LOCK_CLEANUP', json);
    }
  }
}

export function diffRecordPayloads(
  previous: DesignRecordPayload,
  next: DesignRecordPayload,
): RecordPayloadDiff {
  const before = new Map(previous.entries.map(item => [item.identity, item]));
  const after = new Map(next.entries.map(item => [item.identity, item]));
  return {
    entries: {
      added: next.entries.filter(item => !before.has(item.identity)),
      modified: previous.entries.flatMap(item => {
        const updated = after.get(item.identity);
        return updated && canonicalJson(item) !== canonicalJson(updated)
          ? [{ identity: item.identity, before: item, after: updated }] : [];
      }),
      removed: previous.entries.filter(item => !after.has(item.identity)),
    },
    structure: diffStructure(previous.structure, next.structure),
  };
}

async function assertRegularFile(target: string): Promise<void> {
  const stat = await lstat(target);
  if (!stat || stat.isSymbolicLink() || !stat.isFile()) {
    workspaceError('UNSAFE_MANAGED_PATH', `Managed path is not a regular file: ${target}`);
  }
}

async function readRecordFile(root: string, filename: string) {
  const absolutePath = path.join(root, validateRecordFilename(filename));
  await assertRegularFile(absolutePath);
  return { filename, absolutePath, bytes: await fs.readFile(absolutePath) };
}

async function readRecord(projectRoot: string, changesRoot: string, filename: string): Promise<RecordWorkspaceRecord> {
  const { absolutePath, bytes } = await readRecordFile(changesRoot, filename);
  if (!isUtf8(bytes)) workspaceError('INVALID_RECORD_ROUTING', `${filename}: Record must be valid UTF-8`);
  const document = parseDesignRecord(bytes.toString('utf8'));
  return { path: projectRelativePosix(projectRoot, absolutePath), absolutePath, bytes, document, sourceVersion: createHash('sha256').update(bytes).digest('hex') };
}

async function atomicWrite(target: string, content: string): Promise<void> {
  const temporary = path.join(path.dirname(target), `.record-${process.pid}-${randomBytes(4).toString('hex')}.tmp`);
  assertContainedPath(path.dirname(target), temporary);
  try {
    await fs.writeFile(temporary, content, { encoding: 'utf8', flag: 'wx' });
    await fs.rename(temporary, target);
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

export async function listRecords(projectRoot: string): Promise<RecordWorkspaceRecord[]> {
  const root = await assertProjectRoot(projectRoot);
  const xirang = await inspectDirectory(path.join(root, '.xirang'));
  if (xirang) {
    const legacy = await inspectDirectory(path.join(xirang, 'changes'));
    if (legacy && (await fs.readdir(legacy)).some(name => name.startsWith('.explore-'))) {
      workspaceError('UNSUPPORTED_RECORD_VERSION', 'Legacy structural records require explicit user handling; no files were migrated or deleted');
    }
  }
  const records = await activeRecordNames(projectRoot);
  if (!records) return [];
  return Promise.all(records.names.map(filename => readRecord(projectRoot, records.root, filename)));
}

async function activeRecordNames(projectRoot: string) {
  const root = await inspectRecordRoot(projectRoot);
  if (!root) return undefined;
  const names = (await fs.readdir(root)).filter(name => name.endsWith('.md')).sort((a, b) => a.localeCompare(b));
  return { root, names };
}

/** Binding is routing metadata. Status and Archive do not validate the Record payload. */
export async function listBoundRecords(projectRoot: string, change: string) {
  const records = await activeRecordNames(projectRoot);
  if (!records) return [];
  const bound: Array<Awaited<ReturnType<typeof readRecordFile>>> = [];
  for (const filename of records.names) {
    const record = await readRecordFile(records.root, filename);
    try {
      if (parseRecordRouting(record.bytes).change === change) bound.push(record);
    } catch (error) {
      workspaceError('INVALID_RECORD_ROUTING', `${filename}: ${(error as Error).message}`);
    }
  }
  return bound;
}

export async function showRecord(projectRoot: string, filename: string): Promise<RecordWorkspaceRecord> {
  validateRecordFilename(filename);
  const root = await inspectRecordRoot(projectRoot);
  if (!root || !(await fs.readdir(root)).includes(filename)) workspaceError('RECORD_NOT_FOUND', `Record not found: ${filename} (use its exact filename)`);
  return readRecord(path.resolve(projectRoot), root, filename);
}

export async function createRecord(
  projectRoot: string,
  filename: string,
  input: DesignRecordInput,
  context: RecordSemanticContext,
): Promise<RecordWorkspaceRecord> {
  validateRecordFilename(filename);
  const changesRoot = await ensureRecordRoot(projectRoot);
  return withRecordWriteLock(projectRoot, async () => {
    const payload = normalizeRecordPayload(input);
    assertRecordStructure(payload.structure, context.model);
    const absolutePath = assertContainedPath(changesRoot, path.join(changesRoot, filename));
    if (await lstat(absolutePath)) workspaceError('MANAGED_PATH_CONFLICT', `Record already exists: ${filename}`);
    const document: DesignRecordDocument = {
      metadata: {
        entity: 'confirmed-design-record',
        semanticModelFingerprint: context.semanticModelFingerprint,
      },
      payload,
      baseline: captureRelevantBaseline(context.model, payload),
    };
    await atomicWrite(absolutePath, renderDesignRecord(document));
    return readRecord(path.resolve(projectRoot), changesRoot, filename);
  });
}

export async function updateRecord(
  projectRoot: string,
  explorationId: string,
  patch: unknown,
  context: RecordSemanticContext,
): Promise<RecordUpdateResult> {
  return withRecordWriteLock(projectRoot, async () => {
    const current = await showRecord(projectRoot, explorationId);
    const payload = applyRecordPatch(current.document.payload, patch);
    assertRecordStructure(payload.structure, context.model);
    const document: DesignRecordDocument = {
      metadata: { ...current.document.metadata, semanticModelFingerprint: context.semanticModelFingerprint },
      payload,
      baseline: captureRelevantBaseline(context.model, payload),
    };
    await atomicWrite(current.absolutePath, renderDesignRecord(document));
    return {
      record: await showRecord(projectRoot, explorationId),
      diff: diffRecordPayloads(current.document.payload, payload),
      derived: compareStructure(payload.structure, context.model),
      summary: summarizeRecord(payload),
    };
  });
}

/** Invalidate any old destination receipt before publication, but keep the source receipt visible until publication. */
async function maintainCoverage(
  projectRoot: string, change: string | undefined, filename: string, destination: string | undefined,
  publish: () => Promise<void>, rollback: () => Promise<void>,
): Promise<void> {
  const directory = change && await assertChangeDirectory(projectRoot, change, true);
  if (!directory) return publish();
  const receiptDirectory = path.join(directory, 'records');
  if (!await inspectDirectory(receiptDirectory)) return publish();
  const exactNames = new Set(await fs.readdir(receiptDirectory));
  const find = (name: string | undefined) => {
    if (!name) return;
    const receipt = changeCoveragePath(directory, name);
    if (exactNames.has(path.basename(receipt))) return receipt;
  };
  const targetReceipt = find(destination);
  const sourceReceipt = find(filename);
  if (!targetReceipt && !sourceReceipt) return publish();
  if (targetReceipt) await assertRegularFile(targetReceipt);
  if (sourceReceipt) await assertRegularFile(sourceReceipt);

  const temporary = await fs.mkdtemp(path.join(receiptDirectory, '.record-coverage-'));
  let published = false;
  let replacement: string | undefined;
  try {
    if (targetReceipt) {
      const backup = path.join(temporary, path.basename(targetReceipt));
      await fs.rename(targetReceipt, backup);
      replacement = backup;
    }
    await publish();
    published = true;
    if (sourceReceipt) await fs.rename(sourceReceipt, path.join(temporary, path.basename(sourceReceipt)));
  } catch (error) {
    const failures: unknown[] = [];
    if (published) await rollback().catch(cause => failures.push(cause));
    if (targetReceipt && replacement && !failures.length) await fs.rename(replacement, targetReceipt).catch(cause => failures.push(cause));
    if (failures.length) throw new AggregateError([error, ...failures], `Could not restore Record or coverage; backups retained at ${temporary}`);
    await fs.rmdir(temporary).catch(() => undefined);
    throw error;
  }
  // Hidden backups are not active evidence after publication, even if private cleanup fails.
  await fs.rm(temporary, { recursive: true }).catch(() => undefined);
}

export async function renameRecord(
  projectRoot: string,
  explorationId: string,
  filename: string,
): Promise<RecordWorkspaceRecord> {
  validateRecordFilename(filename);
  return withRecordWriteLock(projectRoot, async () => {
    const current = await showRecord(projectRoot, explorationId);
    if (filename === explorationId) return current;
    const root = path.dirname(current.absolutePath);
    const target = path.join(root, filename);
    const aliased = !!await lstat(target);
    if (aliased && (filename.toLowerCase() !== explorationId.toLowerCase() || (await fs.readdir(root)).includes(filename))) {
      workspaceError('MANAGED_PATH_CONFLICT', `Record already exists: ${filename}`);
    }
    await maintainCoverage(projectRoot, current.document.metadata.change, explorationId, filename,
      () => fs.rename(current.absolutePath, target), () => fs.rename(target, current.absolutePath));
    return showRecord(projectRoot, filename);
  });
}

export async function discardRecord(projectRoot: string, explorationId: string): Promise<void> {
  await withRecordWriteLock(projectRoot, async () => {
    const current = await showRecord(projectRoot, explorationId);
    const privateDirectory = await fs.mkdtemp(path.join(path.dirname(current.absolutePath), '.record-discard-'));
    const saved = path.join(privateDirectory, explorationId);
    try {
      await maintainCoverage(projectRoot, current.document.metadata.change, explorationId, undefined,
        () => fs.rename(current.absolutePath, saved), () => fs.rename(saved, current.absolutePath));
    } catch (error) {
      // Preserve the staged Record if its rollback failed.
      await fs.rmdir(privateDirectory).catch(() => undefined);
      throw error;
    }
    await fs.rm(privateDirectory, { recursive: true }).catch(() => undefined);
  });
}

export async function bindRecord(projectRoot: string, filename: string, change: string): Promise<void> {
  return withRecordWriteLock(projectRoot, async () => {
    await assertChangeDirectory(projectRoot, change);
    const record = await showRecord(projectRoot, filename);
    if (record.document.payload.context !== 'change') workspaceError('CONTEXT_MISMATCH', 'Only Change records can be bound to a Change');
    const bound = record.document.metadata.change;
    if (bound === change) return;
    if (bound) workspaceError('RECORD_ALREADY_BOUND', `${filename} is already bound to ${bound}`);
    const content = insertRecordBinding(record.bytes.toString('utf8'), change);
    if (parseDesignRecord(content).metadata.change !== change) workspaceError('INVALID_RECORD_ROUTING', `Cannot set binding for ${filename}`);
    await atomicWrite(record.absolutePath, content);
  });
}

export async function removeRecordIfIdentical(projectRoot: string, filename: string, snapshot: Buffer): Promise<'removed' | 'changed' | 'missing'> {
  validateRecordFilename(filename);
  return withRecordWriteLock(projectRoot, async () => {
    const root = await inspectRecordRoot(projectRoot);
    if (!root || !(await fs.readdir(root)).includes(filename)) return 'missing';
    const { absolutePath, bytes } = await readRecordFile(root, filename);
    if (!bytes.equals(snapshot)) return 'changed';
    await fs.unlink(absolutePath);
    return 'removed';
  });
}
