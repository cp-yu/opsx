import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { splitFrontmatter } from '../model/frontmatter.js';
import { canonicalJson } from '../semantic-diff.js';
import { captureRelevantBaseline } from './baseline.js';
import { normalizeRecordPayload, parseDesignRecord, renderDesignRecord } from './document.js';
import {
  assertChangeDirectory,
  assertContainedPath,
  recordRoot,
  projectRelativePosix,
  validateRecordFilename,
} from './paths.js';
import { applyRecordPatch, assertRecordStructure, compareStructure, diffStructure, summarizeRecord } from './structure.js';
import type { DerivedStructureObject, DesignRecordDocument, DesignRecordInput, DesignRecordPayload, RecordPayloadDiff, RecordSummary } from './types.js';
import type { SemanticModel } from '../model/types.js';

export type RecordWorkspaceErrorCode =
  | 'RECORD_NOT_FOUND'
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
  await fs.mkdir(target);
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
    const header = splitFrontmatter(record.bytes.toString('utf8'));
    if (header.ok && header.data.entity === 'confirmed-design-record' && header.data.change === change) bound.push(record);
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
  const payload = normalizeRecordPayload(input);
  assertRecordStructure(payload.structure, context.model);
  const changesRoot = await ensureRecordRoot(projectRoot);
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
}

export async function updateRecord(
  projectRoot: string,
  explorationId: string,
  patch: unknown,
  context: RecordSemanticContext,
): Promise<RecordUpdateResult> {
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
}

export async function renameRecord(
  projectRoot: string,
  explorationId: string,
  filename: string,
): Promise<RecordWorkspaceRecord> {
  validateRecordFilename(filename);
  const current = await showRecord(projectRoot, explorationId);
  const target = assertContainedPath(recordRoot(projectRoot), path.join(recordRoot(projectRoot), filename));
  if (target !== current.absolutePath) {
    if (await lstat(target)) workspaceError('MANAGED_PATH_CONFLICT', `Record already exists: ${filename}`);
    await fs.rename(current.absolutePath, target);
  }
  return showRecord(projectRoot, filename);
}

export async function discardRecord(projectRoot: string, explorationId: string): Promise<void> {
  const current = await showRecord(projectRoot, explorationId);
  await fs.rm(current.absolutePath);
}

export async function bindRecord(projectRoot: string, filename: string, change: string): Promise<void> {
  await assertChangeDirectory(projectRoot, change);
  const record = await showRecord(projectRoot, filename);
  if (record.document.payload.context !== 'change') workspaceError('CONTEXT_MISMATCH', 'Only Change records can be bound to a Change');
  const bound = record.document.metadata.change;
  if (bound === change) return;
  if (bound) workspaceError('RECORD_ALREADY_BOUND', `${filename} is already bound to ${bound}`);
  record.document.metadata.change = change;
  await atomicWrite(record.absolutePath, renderDesignRecord(record.document));
}

export async function removeRecordIfIdentical(projectRoot: string, filename: string, snapshot: Buffer): Promise<'removed' | 'changed' | 'missing'> {
  validateRecordFilename(filename);
  const root = await inspectRecordRoot(projectRoot);
  if (!root || !(await fs.readdir(root)).includes(filename)) return 'missing';
  const file = path.join(root, filename);
  if (!await lstat(file)) return 'missing';
  await assertRegularFile(file);
  if (!(await fs.readFile(file)).equals(snapshot)) return 'changed';
  await fs.unlink(file);
  return 'removed';
}
