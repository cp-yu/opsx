import { isUtf8 } from 'node:buffer';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import { reviewSchema, reviewerOpinionSchema, clarificationSchema, optSchema, affirmativeSealSchema, type ReviewPayload, type Clarification, type OptPayload } from './command-schema.js';
import { clarificationDiagnostics, optSequenceDiagnostic, optReviewRequired, optAlreadyDelivered, sealAssertionRequired, staleQualityRevision, reviewCommitNotAdvanced, duplicateOptId, sealReviewRequired, sealOptRequired, sealReviewDiagnostics, qualityStorageDiagnostics, qualityGitDiagnostics, type qualityStatusDescriptions, type qualityStatusGapDescriptions } from './diagnostics.js';
import { parseDesignRecord } from '../record/document.js';
import { validateRecordFilename, projectRelativePosix } from '../record/paths.js';

const execFileAsync = promisify(execFile);
export const QUALITY_FILE = '.quality.json';

export type QualityReviewOpinion = ReviewPayload & { recordedRevision: number };

export interface QualityOptOpinion {
  recordedRevision: number;
  opinionId: string;
  baseCommit: string;
  resultCommit: string;
  summary: string;
  findings: string[];
}

export interface QualitySeal {
  commit: string;
  canRun: boolean;
  testsExpectedToPass: boolean;
  testScope: string;
  assessment: string;
}

export type QualityStatus = keyof typeof qualityStatusDescriptions;
type QualityStatusGap = keyof typeof qualityStatusGapDescriptions;

export interface QualityRecord {
  schemaVersion: 5;
  changeId: string;
  revision: number;
  reviews: QualityReviewOpinion[];
  opt: null | { disposition: 'not_performed'; reason: string } | { disposition: 'delivered'; opinions: QualityOptOpinion[] };
  seal: QualitySeal | null;
}

export interface QualityDiagnostic {
  code: string; path?: string; message: string;
  expected?: string; actual?: string; fix?: string;
}

export class QualityEngineError extends Error {
  readonly code: string;
  readonly diagnostics: QualityDiagnostic[];

  constructor(code: string, message: string, details?: string | QualityDiagnostic[]) {
    super(message);
    this.name = 'QualityEngineError';
    this.code = code;
    this.diagnostics = typeof details === 'object' ? details : [{ code, ...(details ? { path: details } : {}), message }];
  }
}

export interface QualityRecordWriteOptions {
  beforeReplace?: (temporaryFile: string, targetFile: string) => Promise<void>;
}

const recordedRevision = z.number().int().positive();
const storedReviewSchema = z.union([
  reviewerOpinionSchema.extend({ recordedRevision }),
  clarificationSchema.extend({ recordedRevision }),
]);
const optOpinionSchema = optSchema.options[1].shape.opinions.element.extend({ recordedRevision });
const qualityRecordSchema = z.object({
  schemaVersion: z.literal(5), changeId: z.string().min(1), revision: z.number().int().nonnegative(),
  reviews: z.array(storedReviewSchema),
  opt: z.union([
    z.null(),
    z.object({ disposition: z.literal('not_performed'), reason: z.string().trim().min(1) }).strict(),
    z.object({ disposition: z.literal('delivered'), opinions: z.array(optOpinionSchema).min(1) }).strict(),
  ]),
  seal: affirmativeSealSchema.nullable(),
}).strict().superRefine((record, ctx) => {
  const reviews = record.reviews.map(opinion => opinion.recordedRevision);
  const opts = record.opt?.disposition === 'delivered' ? record.opt.opinions.map(opinion => opinion.recordedRevision) : [];
  for (const [name, revisions] of [['reviews', reviews], ['opt', opts]] as const) {
    revisions.forEach((revision, index) => {
      if (revision > record.revision || (index > 0 && (name === 'reviews' ? revision <= revisions[index - 1] : revision < revisions[index - 1]))) {
        ctx.addIssue({ code: 'custom', path: [name, index, 'recordedRevision'], message: 'Opinion revisions must follow write order and not exceed the record revision.' });
      }
    });
  }
  if (opts.some(revision => reviews.includes(revision))) ctx.addIssue({ code: 'custom', message: 'Review and Opt cannot share a write revision.' });
});

function fail(code: string, message: string, pathName?: string): never {
  throw new QualityEngineError(code, message, pathName);
}

function emptyRecord(changeDir: string): QualityRecord {
  return { schemaVersion: 5, changeId: path.basename(path.resolve(changeDir)), revision: 0, reviews: [], opt: null, seal: null };
}

async function assertNoSymlinkPath(base: string, target: string): Promise<void> {
  const resolvedBase = path.resolve(base);
  const resolvedTarget = path.resolve(target);
  const relative = path.relative(resolvedBase, resolvedTarget);
  if (relative.startsWith('..') || path.isAbsolute(relative)) fail(qualityStorageDiagnostics.unsafeDirectory.code, 'Quality path must remain inside the project change directory.', target);
  let current = resolvedBase;
  for (const part of relative.split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    try {
      if ((await fs.lstat(current)).isSymbolicLink()) fail(qualityStorageDiagnostics.symlink.code, qualityStorageDiagnostics.symlink.message, current);
    } catch (cause) {
      if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw cause;
    }
  }
}

async function validateChangeDir(changeDir: string): Promise<void> {
  const resolved = path.resolve(changeDir);
  if (path.basename(path.dirname(resolved)) !== 'changes' || path.basename(path.dirname(path.dirname(resolved))) !== '.xirang') {
    fail(qualityStorageDiagnostics.unsafeDirectory.code, qualityStorageDiagnostics.unsafeDirectory.message, resolved);
  }
  const projectRoot = path.dirname(path.dirname(path.dirname(resolved)));
  await assertNoSymlinkPath(projectRoot, resolved);
  const file = path.join(resolved, QUALITY_FILE);
  await assertNoSymlinkPath(resolved, file);
  try {
    if (!(await fs.lstat(file)).isFile()) fail(qualityStorageDiagnostics.unsafeRecord.code, qualityStorageDiagnostics.unsafeRecord.message, file);
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code !== 'ENOENT') throw cause;
  }
}

export async function readQualityRecord(changeDir: string): Promise<QualityRecord> {
  await validateChangeDir(changeDir);
  const file = path.join(changeDir, QUALITY_FILE);
  let bytes: Buffer;
  try { bytes = await fs.readFile(file); }
  catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return emptyRecord(changeDir);
    throw cause;
  }
  let parsedJson: unknown;
  try { parsedJson = JSON.parse(bytes.toString('utf8')); }
  catch { return fail(qualityStorageDiagnostics.malformed.code, `Malformed JSON in ${QUALITY_FILE}.`, file); }
  if (parsedJson && typeof parsedJson === 'object' && 'schemaVersion' in parsedJson && parsedJson.schemaVersion !== 5) {
    fail(qualityStorageDiagnostics.version.code, `Unsupported Quality record schemaVersion ${String(parsedJson.schemaVersion)}; expected version 5. The file was left unchanged.`, file);
  }
  const parsed = qualityRecordSchema.safeParse(parsedJson);
  if (!parsed.success) fail(qualityStorageDiagnostics.invalid.code, parsed.error.issues.map(item => `${item.path.join('.')}: ${item.message}`).join('; '), file);
  if (parsed.data.changeId !== path.basename(path.resolve(changeDir))) {
    fail(qualityStorageDiagnostics.mismatch.code, qualityStorageDiagnostics.mismatch.message, file);
  }
  return parsed.data;
}

export async function transactQualityRecord(
  changeDir: string,
  expectedRevision: number,
  update: (current: QualityRecord) => QualityRecord,
  options: QualityRecordWriteOptions = {},
): Promise<QualityRecord> {
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0) fail('INVALID_QUALITY_REVISION', 'Expected revision must be a non-negative integer.');
  await validateChangeDir(changeDir);
  await fs.mkdir(changeDir, { recursive: true });
  await validateChangeDir(changeDir);
  const lockPath = path.join(changeDir, `${QUALITY_FILE}.lock`);
  let lock;
  try { lock = await fs.open(lockPath, 'wx'); }
  catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'EEXIST') fail(qualityStorageDiagnostics.locked.code, qualityStorageDiagnostics.locked.message, lockPath);
    throw cause;
  }
  let temporaryFile: string | undefined;
  try {
    const current = await readQualityRecord(changeDir);
    if (current.revision !== expectedRevision) fail(staleQualityRevision, `Expected revision ${expectedRevision}, current revision is ${current.revision}.`);
    const proposed = update(structuredClone(current));
    const candidate = { ...proposed, schemaVersion: 5 as const, changeId: current.changeId, revision: current.revision + 1 };
    const parsed = qualityRecordSchema.safeParse(candidate);
    if (!parsed.success) fail(qualityStorageDiagnostics.invalid.code, parsed.error.issues.map(item => `${item.path.join('.')}: ${item.message}`).join('; '));
    const target = path.join(changeDir, QUALITY_FILE);
    temporaryFile = path.join(changeDir, `.${QUALITY_FILE}.${randomUUID()}.tmp`);
    const handle = await fs.open(temporaryFile, 'wx');
    try { await handle.writeFile(`${JSON.stringify(parsed.data, null, 2)}\n`, 'utf8'); await handle.sync(); }
    finally { await handle.close(); }
    await options.beforeReplace?.(temporaryFile, target);
    await fs.rename(temporaryFile, target);
    temporaryFile = undefined;
    return parsed.data;
  } finally {
    if (temporaryFile) await fs.unlink(temporaryFile).catch(() => {});
    await lock.close();
    await fs.unlink(lockPath);
  }
}

async function requireExistingCommit(projectRoot: string, commit: string): Promise<string> {
  if (!/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(commit)) fail(qualityGitDiagnostics.invalid.code, qualityGitDiagnostics.invalid.message);
  try {
    const result = await execFileAsync('git', ['rev-parse', '--verify', `${commit}^{commit}`], { cwd: projectRoot });
    return result.stdout.trim();
  } catch {
    fail(qualityGitDiagnostics.missing.code, `Git commit does not exist: ${commit}.`);
  }
}

export async function recordQualityReview(input: {
  changeDir: string; projectRoot: string; expectedRevision: number;
} & ReviewPayload): Promise<QualityRecord> {
  const { changeDir, projectRoot, expectedRevision, ...payload } = input;
  const commit = await requireExistingCommit(projectRoot, payload.commit);
  const current = await readQualityRecord(changeDir);
  if (current.revision !== expectedRevision) fail(staleQualityRevision, `Expected revision ${expectedRevision}, current revision is ${current.revision}.`);
  const opinion = reviewSchema.safeParse({ ...payload, commit });
  if (!opinion.success) fail('INVALID_REVIEW_OPINION', opinion.error.issues.map(item => `${item.path.join('.')}: ${item.message}`).join('; '));
  const data = opinion.data.reviewKind === 'clarification'
    ? await validateClarification({ changeDir, projectRoot }, current, opinion.data)
    : opinion.data;
  if (data.reviewKind !== 'clarification') {
    const latestOfKind = current.reviews.filter(review => review.reviewKind === data.reviewKind).at(-1);
    if (latestOfKind?.result === 'FAIL' && data.result === 'PASS' && latestOfKind.commit === commit) {
      fail(reviewCommitNotAdvanced.code, reviewCommitNotAdvanced.message);
    }
  }
  return transactQualityRecord(changeDir, expectedRevision, record => ({
    ...record, reviews: [...record.reviews, { ...data, recordedRevision: record.revision + 1 }], seal: null,
  }));
}

async function validateClarification(input: { changeDir: string; projectRoot: string }, current: QualityRecord, clarification: Clarification): Promise<Clarification> {
  const { review, sequence, diff: diffError, paths, opt } = clarificationDiagnostics;
  const fullChange = latestReviewsByKind(current.reviews).get('full-change');
  if (fullChange?.result !== 'PASS' || fullChange.commit !== clarification.basedOn.toLowerCase() || !fullChange.findings.some(finding => finding.startsWith('QUESTION ['))) {
    fail(review.code, review.message);
  }
  const base = fullChange.commit;
  if (base === clarification.commit || !await isAncestor(input.projectRoot, base, clarification.commit)) {
    fail(sequence.code, sequence.message);
  }
  const { projectRoot, changeDir } = input;
  let prefix: Buffer;
  let diff: Buffer;
  const gitOptions = { cwd: projectRoot, encoding: 'buffer', maxBuffer: Infinity } as const;
  try {
    // Read both from the project repository, not from the Change directory.
    const { stdout } = await execFileAsync('git', ['rev-parse', '--show-prefix'], gitOptions);
    prefix = stdout.subarray(0, stdout.at(-2) === 13 ? -2 : -1);
    ({ stdout: diff } = await execFileAsync('git', [
      'diff-tree', '-r', '--no-commit-id', '--raw', '--no-abbrev', '--no-renames', '--no-relative',
      '--ignore-submodules=none', '-z', base, clarification.commit,
    ], gitOptions));
  } catch {
    fail(diffError.code, diffError.message);
  }
  const changePrefix = Buffer.concat([prefix, Buffer.from(`${projectRelativePosix(projectRoot, changeDir)}/`)]);
  const recordsPrefix = Buffer.concat([prefix, Buffer.from('.xirang/records/')]);
  for (let start = 0; start < diff.length;) {
    const headerEnd = diff.indexOf(0, start);
    const pathEnd = diff.indexOf(0, headerEnd + 1);
    if (headerEnd < 0 || pathEnd < 0) fail(diffError.code, diffError.message);
    const [oldMode, newMode, oldBlob, newBlob, status] = diff.toString('ascii', start + 1, headerEnd).split(' ');
    const changedPath = diff.subarray(headerEnd + 1, pathEnd);
    start = pathEnd + 1;
    if (changedPath.subarray(0, changePrefix.length).equals(changePrefix)) continue;
    if (changedPath.subarray(0, recordsPrefix.length).equals(recordsPrefix) && (status === 'A' || status === 'M') &&
      await isBoundRecordDiff(projectRoot, current.changeId, changedPath.toString('utf8', recordsPrefix.length), oldMode, newMode, oldBlob, newBlob, status)) continue;
    fail(paths.code, paths.message, changedPath.toString('utf8'));
  }
  if (current.opt !== null) fail(opt.code, opt.message);
  return { ...clarification, basedOn: base };
}

async function isBoundRecordDiff(projectRoot: string, changeId: string, filename: string,
  oldMode: string, newMode: string, oldBlob: string, newBlob: string, status: 'A' | 'M',
): Promise<boolean> {
  const regular = (mode: string) => mode === '100644' || mode === '100755';
  if (!regular(newMode) || (status === 'M' && !regular(oldMode))) return false;
  try {
    validateRecordFilename(filename);
    for (const oid of status === 'A' ? [newBlob] : [oldBlob, newBlob]) {
      const { stdout } = await execFileAsync('git', ['cat-file', 'blob', oid], { cwd: projectRoot, encoding: 'buffer', maxBuffer: Infinity });
      if (!isUtf8(stdout) || parseDesignRecord(stdout.toString('utf8')).metadata.change !== changeId) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** The most recent clarification of the current full-change opinion, not historical ones. */
export function latestEffectiveClarification(reviews: readonly QualityReviewOpinion[]) {
  const newestFirst = [...reviews].reverse();
  const fullChange = newestFirst.find(review => review.reviewKind === 'full-change');
  if (fullChange?.result !== 'PASS') return undefined;
  return newestFirst.find((review): review is Clarification & { recordedRevision: number } => review.reviewKind === 'clarification' &&
    review.basedOn === fullChange.commit && review.recordedRevision > fullChange.recordedRevision);
}

function latestReviewsByKind(reviews: QualityReviewOpinion[]): Map<QualityReviewOpinion['reviewKind'], QualityReviewOpinion> {
  const latest = new Map<QualityReviewOpinion['reviewKind'], QualityReviewOpinion>();
  for (const review of reviews) latest.set(review.reviewKind, review);
  return latest;
}

export async function recordQualityOpt(input: {
  changeDir: string; projectRoot: string; expectedRevision: number;
  disposition: 'not_performed' | 'delivered'; reason?: string; opinions?: Extract<OptPayload, { disposition: 'delivered' }>['opinions'];
}): Promise<QualityRecord> {
  const current = await readQualityRecord(input.changeDir);
  if (current.revision !== input.expectedRevision) fail(staleQualityRevision, `Expected revision ${input.expectedRevision}, current revision is ${current.revision}.`);
  const fullChange = latestReviewsByKind(current.reviews).get('full-change');
  if (!fullChange || fullChange.result !== 'PASS') fail(optReviewRequired.code, optReviewRequired.message);
  if (input.disposition === 'not_performed') {
    if (current.opt?.disposition === 'delivered') fail(optAlreadyDelivered.code, optAlreadyDelivered.message);
    if (!input.reason?.trim()) fail('INVALID_OPT_DISPOSITION', 'not_performed requires a non-empty reason.');
    return transactQualityRecord(input.changeDir, input.expectedRevision, record => ({
      ...record, opt: { disposition: 'not_performed', reason: input.reason!.trim() }, seal: null,
    }));
  }
  if (!input.opinions?.length) fail('INVALID_OPT_OPINION', 'Delivered Opt disposition requires at least one opinion.');
  const prior = current.opt?.disposition === 'delivered' ? current.opt.opinions : [];
  const previousIds = new Set(prior.map(item => item.opinionId));
  const last = prior.at(-1);
  let expectedBase = last?.resultCommit ?? latestEffectiveClarification(current.reviews)?.commit ?? fullChange.commit;
  if (last) {
    for (const review of current.reviews) {
      if (review.reviewKind !== 'clarification' && review.result === 'PASS' && review.recordedRevision > last.recordedRevision && await isAncestor(input.projectRoot, last.resultCommit, review.commit)) {
        expectedBase = review.commit;
      }
    }
  }
  const validated: QualityOptOpinion[] = [];
  for (const raw of input.opinions) {
    const opinion = optSchema.options[1].shape.opinions.element.safeParse(raw);
    if (!opinion.success) fail('INVALID_OPT_OPINION', opinion.error.issues.map(item => `${item.path.join('.')}: ${item.message}`).join('; '));
    if (previousIds.has(opinion.data.opinionId) || validated.some(item => item.opinionId === opinion.data.opinionId)) fail(duplicateOptId.code, duplicateOptId.message);
    if (opinion.data.baseCommit !== expectedBase) fail(optSequenceDiagnostic.code, optSequenceDiagnostic.message);
    await requireExistingCommit(input.projectRoot, opinion.data.baseCommit);
    const resultCommit = await requireExistingCommit(input.projectRoot, opinion.data.resultCommit);
    validated.push({ ...opinion.data, resultCommit, recordedRevision: current.revision + 1 });
    expectedBase = resultCommit;
  }
  return transactQualityRecord(input.changeDir, input.expectedRevision, record => ({
    ...record,
    opt: { disposition: 'delivered', opinions: [...prior, ...validated] },
    seal: null,
  }));
}

async function isAncestor(projectRoot: string, ancestor: string, descendant: string): Promise<boolean> {
  await requireExistingCommit(projectRoot, ancestor);
  await requireExistingCommit(projectRoot, descendant);
  try {
    await execFileAsync('git', ['merge-base', '--is-ancestor', ancestor, descendant], { cwd: projectRoot });
    return true;
  } catch (cause) {
    if ((cause as { code?: number }).code === 1) return false;
    fail(qualityGitDiagnostics.ancestry.code, qualityGitDiagnostics.ancestry.message);
  }
}

async function postOptReviewGap(record: QualityRecord, projectRoot: string, sealCommit?: string): Promise<keyof typeof sealReviewDiagnostics | undefined> {
  const changed = record.opt?.disposition === 'delivered'
    ? record.opt.opinions.filter(opinion => opinion.baseCommit !== opinion.resultCommit).at(-1) : undefined;
  if (!changed) return;
  let covered = false;
  for (const review of latestReviewsByKind(record.reviews).values()) {
    if (review.result !== 'PASS' || (review.reviewKind !== 'full-change' && review.reviewKind !== 'incremental') || review.recordedRevision <= changed.recordedRevision) continue;
    if (!await isAncestor(projectRoot, changed.resultCommit, review.commit)) continue;
    covered = true;
    if (!sealCommit || review.commit === sealCommit) return;
  }
  return covered ? 'SEAL_REVIEW_COMMIT_MISMATCH' : 'POST_OPT_REVIEW_REQUIRED';
}

export async function recordQualitySeal(input: {
  changeDir: string; projectRoot: string; expectedRevision: number; seal: QualitySeal;
}): Promise<QualityRecord> {
  const current = await readQualityRecord(input.changeDir);
  if (current.revision !== input.expectedRevision) fail(staleQualityRevision, `Expected revision ${input.expectedRevision}, current revision is ${current.revision}.`);
  const latestReviews = latestReviewsByKind(current.reviews);
  const fullChange = latestReviews.get('full-change');
  if (!fullChange || fullChange.result !== 'PASS' || [...latestReviews.values()].some(review => review.result !== 'PASS')) {
    fail(sealReviewRequired.code, sealReviewRequired.message);
  }
  if (!current.opt) fail(sealOptRequired.code, sealOptRequired.message);
  const seal = affirmativeSealSchema.safeParse(input.seal);
  if (!seal.success) fail(sealAssertionRequired, seal.error.issues.map(item => `${item.path.join('.')}: ${item.message}`).join('; '));
  const commit = await requireExistingCommit(input.projectRoot, seal.data.commit);
  const gap = await postOptReviewGap(current, input.projectRoot, commit);
  if (gap) fail(gap, sealReviewDiagnostics[gap]);
  return transactQualityRecord(input.changeDir, input.expectedRevision, record => ({ ...record, seal: { ...seal.data, commit } }));
}

export async function readQualityRecordStatus(changeDir: string, projectRoot: string): Promise<{
  status: QualityStatus; qualityStatus: 'valid' | 'missing'; revision: number; record: QualityRecord; gaps: QualityStatusGap[];
}> {
  const record = await readQualityRecord(changeDir);
  if (record.revision === 0) return { status: 'needs_review', qualityStatus: 'missing', revision: 0, record, gaps: ['FULL_CHANGE_REVIEW_REQUIRED'] };
  const latestReviews = latestReviewsByKind(record.reviews);
  const fullChange = latestReviews.get('full-change');
  const postOptGap = await postOptReviewGap(record, projectRoot, record.seal?.commit);
  const status: QualityStatus = !fullChange || fullChange.result !== 'PASS' || [...latestReviews.values()].some(item => item.result !== 'PASS') || postOptGap
    ? 'needs_review'
    : !record.opt || !record.seal ? 'needs_optimize' : 'all_done';
  if (record.seal) await requireExistingCommit(projectRoot, record.seal.commit);
  const gaps: QualityStatusGap[] = postOptGap ? [postOptGap] : [];
  if (!fullChange) gaps.push('FULL_CHANGE_REVIEW_REQUIRED');
  for (const review of latestReviews.values()) {
    if (review.result !== 'PASS') {
      const codes = { 'full-change': 'FULL_CHANGE_REVIEW_REQUIRED', incremental: 'INCREMENTAL_REVIEW_REQUIRED', supplemental: 'SUPPLEMENTAL_REVIEW_REQUIRED' } as const;
      gaps.push(codes[review.reviewKind]);
    }
  }
  if (!record.opt) gaps.push('OPT_DISPOSITION_REQUIRED');
  if (!record.seal) gaps.push('SEAL_REQUIRED');
  return { status, qualityStatus: 'valid', revision: record.revision, record, gaps };
}

export async function readQualitySeal(changeDir: string, projectRoot: string): Promise<{ valid: boolean }> {
  const { seal } = await readQualityRecord(changeDir);
  if (!seal) return { valid: false };
  await requireExistingCommit(projectRoot, seal.commit);
  return { valid: true };
}
