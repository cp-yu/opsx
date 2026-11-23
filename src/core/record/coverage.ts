import { isUtf8 } from 'node:buffer';
import { createHash, randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { compileChangeDelta, readFormalSemanticModel } from '../change-compiler.js';
import { decodeSemanticFiles, parseSemanticModelFiles, readDeltaTree, readModelTree } from '../model/parser.js';
import { archiveSnapshotFingerprint } from '../model/transaction.js';
import { relationshipIdentity, type ModelDiagnostic, type SemanticModel } from '../model/types.js';
import { computeCandidateDigest, type CandidateDigestEntry } from '../candidate/digest.js';
import { canonicalJson } from '../semantic-diff.js';
import { assertChangeDirectory, assertRegularDirectories, projectRelativePosix, RECORD_COVERAGE_FILE, RECORD_SOURCE_FILE, changeCoveragePath, validateRecordFilename } from './paths.js';
import { compareStructure, refLabel } from './structure.js';
import { parseDesignRecord } from './document.js';
import type { DerivedStructureObject, DesignRecordDocument, DesignRecordPayload, RecordStructure } from './types.js';
import { listBoundRecords, showRecord, withRecordWriteLock } from './workspace.js';
import { captureCoverageBaseline, changedCoverageIdentities, coverageRefs, validCoverageBaselineValue, type CoverageLocation, type CoverageBaseline } from './baseline.js';

export type RecordTarget = { change: string; candidate?: never } | { candidate: true; change?: never };

export interface RecordGateDiagnostic {
  severity: 'ERROR';
  code: string;
  message: string;
  identity: string;
  field?: string;
}

export class RecordGateError extends Error {
  constructor(public readonly code: string, message: string, public readonly diagnostics: RecordGateDiagnostic[] = []) {
    super(message);
    this.name = 'RecordGateError';
  }
}

export function gateFail(code: string, message: string, diagnostics?: RecordGateDiagnostic[]): never {
  throw new RecordGateError(code, message, diagnostics);
}

export function assertExplicitTarget(target: RecordTarget): boolean {
  if (!target || !((typeof target.change === 'string' && target.candidate === undefined)
    || (target.candidate === true && target.change === undefined))) {
    gateFail('INVALID_COVERAGE_TARGET', 'Select exactly one explicit target: named Change or active Candidate');
  }
  return target.candidate === true;
}

export async function assertCandidateDirectory(projectRoot: string): Promise<string> {
  const root = path.resolve(projectRoot);
  const candidate = path.join(root, '.xirang', 'candidate');
  await assertRegularDirectories([root, path.join(root, '.xirang'), candidate], 'INVALID_CANDIDATE_PATH', 'Active Candidate');
  return candidate;
}

interface TargetModel { directory: string; model: SemanticModel; fingerprint: string; base?: SemanticModel }

/** Coverage locations resolve against the target; freshness checks use only its own input. */
async function readTargetModel(projectRoot: string, target: RecordTarget): Promise<TargetModel> {
  if (target.candidate === true) {
    const directory = await assertCandidateDirectory(projectRoot);
    const files = await readModelTree(directory);
    const parsed = parseSemanticModelFiles(decodeSemanticFiles(files));
    const errors = parsed.diagnostics.filter(item => item.level === 'ERROR');
    if (errors.length) gateFail('CANDIDATE_VALIDATION_FAILED', errors.map(item => item.message).join('; '));
    return { directory, model: parsed.model, fingerprint: computeCandidateDigest([...files].map(([path, bytes]) => ({ path, bytes }))) };
  }
  const directory = await assertChangeDirectory(projectRoot, target.change!);
  const delta = await readDeltaTree(directory);
  const deltaFiles = decodeSemanticFiles(delta, undefined, 'delta');
  const { compiled, base } = await compileChangeDelta(projectRoot, target.change!, { deltaFiles });
  if (!compiled.target) gateFail('CHANGE_VALIDATION_FAILED', compiled.diagnostics.filter(item => item.level === 'ERROR').map(item => item.message).join('; '));
  return { directory, model: compiled.target, fingerprint: archiveSnapshotFingerprint(delta), base: base.model };
}

interface CoverageDetail { detail: string; location?: CoverageLocation; quote?: string; uncovered?: string }
type CoverageEntry =
  | { identity: string; result: 'covered'; details: CoverageDetail[] }
  | { identity: string; result: 'not-applicable'; reason: string }
  | { identity: string; result: 'pending'; affectsTarget: boolean; reason?: string };

function object(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}

function nonEmpty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function locationShape(value: unknown): boolean {
  const data = object(value);
  if (!data) return false;
  const keys = Object.keys(data).sort().join(',');
  if (keys === 'element' || keys === 'element,section') return Object.values(data).every(nonEmpty);
  if (keys === 'acceptanceCase,element,section') return Object.values(data).every(nonEmpty);
  if (keys === 'relationship') {
    const relation = object(data.relationship);
    return !!relation && Object.keys(relation).sort().join(',') === 'kind,source,target' && Object.values(relation).every(nonEmpty);
  }
  return ['elementKind', 'relationshipKind', 'view'].includes(keys) && nonEmpty(data[keys]);
}

/** Text at an Element location, or undefined when the location does not exist. */
function locationText(model: SemanticModel, location: { element: string; section?: string; acceptanceCase?: string }): string | undefined {
  const element = model.elements.find(item => item.declaration.identity === location.element);
  if (!element) return undefined;
  if (location.section === undefined) return `${element.declaration.title}\n${element.declaration.definition}`;
  const section = element.sections.find(item => item.name === location.section);
  if (!section) return undefined;
  const cases = section.acceptanceCases;
  if (location.acceptanceCase === undefined) return [section.body, ...cases.flatMap(item => [item.name, item.body])].join('\n');
  const found = cases.find(item => item.name === location.acceptanceCase);
  return found && `${found.name}\n${found.body}`;
}

const markdown = unified().use(remarkParse).use(remarkGfm);
type MarkdownNode = ReturnType<typeof markdown.parse>['children'][number];

/** Keep authored characters, omitting only parsed emphasis/code-span delimiters and whitespace. */
function comparableText(value: string): string {
  if (!/[*_`]/.test(value)) return value.replace(/\s+/g, '');
  const spans: Array<[start: number, end: number]> = [];
  const visit = (node: MarkdownNode): void => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start !== undefined && end !== undefined
      && (node.type === 'emphasis' || node.type === 'strong' || node.type === 'inlineCode')) {
      const width = node.type === 'emphasis' ? 1 : node.type === 'strong' ? 2
        : /^`+/.exec(value.slice(start, end))?.[0].length ?? 0;
      spans.push([start, start + width], [end - width, end]);
    }
    if ('children' in node) node.children.forEach(visit);
  };
  markdown.parse(value).children.forEach(visit);
  let offset = 0;
  const retained = spans.sort(([a], [b]) => a - b).map(([start, end]) => {
    const literal = value.slice(offset, start);
    offset = end;
    return literal;
  });
  return `${retained.join('')}${value.slice(offset)}`.replace(/\s+/g, '');
}

function matchesExcerpt(target: string, quote: string, formattedQuote: string): boolean {
  // An excerpt can start inside inline code; parsing it alone cannot recover that context.
  const literal = quote.replace(/\s+/g, '');
  if (target.replace(/\s+/g, '').includes(literal)) return true;
  const formattedTarget = comparableText(target);
  return formattedTarget.includes(literal) || formattedTarget.includes(formattedQuote);
}

function resolves(model: SemanticModel, location: Exclude<CoverageLocation, { element: string }>): boolean {
  if ('relationship' in location) return model.relationships.some(item => relationshipIdentity(item) === relationshipIdentity(location.relationship));
  if ('elementKind' in location) return model.elementKinds.some(item => item.identity === location.elementKind);
  if ('relationshipKind' in location) return model.relationshipKinds.some(item => item.identity === location.relationshipKind);
  return model.views.some(item => item.identity === location.view);
}

function checkCoverage(payload: DesignRecordPayload | undefined, model: SemanticModel | undefined, input: unknown): { entries: CoverageEntry[]; diagnostics: RecordGateDiagnostic[] } {
  const diagnostics: RecordGateDiagnostic[] = [];
  const report = (code: string, identity: string, message: string) => diagnostics.push({ severity: 'ERROR', code, identity, message });
  const data = object(input);
  if (!data || Object.keys(data).join(',') !== 'entries' || !Array.isArray(data.entries)) {
    report('INVALID_COVERAGE_INPUT', 'coverage', 'Coverage input must be { entries: [...] }');
    return { entries: [], diagnostics };
  }
  const recorded = new Map(payload?.entries.map(item => [item.identity, item]));
  const seen = new Set<string>();
  const entries: CoverageEntry[] = [];
  for (const raw of data.entries) {
    const entry = object(raw);
    if (!entry || !nonEmpty(entry.identity)) {
      report('INVALID_COVERAGE_INPUT', 'coverage', 'Each coverage entry must have an identity and an explicit result');
      continue;
    }
    const identity = entry.identity;
    if (seen.has(identity)) report('INVALID_COVERAGE_INPUT', identity, 'Duplicate coverage entry');
    seen.add(identity);
    const source = recorded.get(identity);
    if (payload && !source) {
      report('COVERAGE_ENTRY_UNKNOWN', identity, 'Coverage entry is not in the record');
      continue;
    }
    const keys = Object.keys(entry).sort().join(',');
    if (source?.decision === 'pending' || (!payload && entry.result === 'pending')) {
      if (entry.result !== 'pending' || typeof entry.affectsTarget !== 'boolean'
        || !['affectsTarget,identity,result', 'affectsTarget,identity,reason,result'].includes(keys)
        || (entry.reason !== undefined && !nonEmpty(entry.reason))
        || (entry.affectsTarget === false && !nonEmpty(entry.reason))) {
        report('INVALID_COVERAGE_INPUT', identity, 'Pending entries require result pending, affectsTarget, and a reason when unrelated to the target');
      } else if (entry.affectsTarget) {
        report('COVERAGE_PENDING_TARGET', identity, 'Resolve the pending decision affecting the current target before handoff');
      }
      entries.push(entry as unknown as CoverageEntry);
      continue;
    }
    if (source && (source.decision !== 'accepted' || source.nature !== 'normative')) {
      report('INVALID_COVERAGE_INPUT', identity, 'Excluded and informative entries do not require target commitment locations');
      continue;
    }
    if (entry.result === 'not-applicable') {
      if (keys !== 'identity,reason,result' || !nonEmpty(entry.reason)) {
        report('INVALID_COVERAGE_INPUT', identity, 'Non-applicable entries require a non-empty reason');
      }
      entries.push(entry as unknown as CoverageEntry);
      continue;
    }
    if (entry.result !== 'covered' || keys !== 'details,identity,result' || !Array.isArray(entry.details)) {
      report('INVALID_COVERAGE_INPUT', identity, 'Applicable accepted normative entries require result covered and details');
      continue;
    }
    if (!entry.details.length) report('COVERAGE_DETAILS_EMPTY', identity, 'Coverage entry must list at least one atomic detail');
    entry.details.forEach((rawDetail, index) => {
      const detail = object(rawDetail);
      const keys = detail ? Object.keys(detail).sort().join(',') : '';
      const elementLocation = !!object(detail?.location) && 'element' in (detail!.location as object);
      const expected = elementLocation ? 'detail,location,quote' : 'detail,location';
      const quote = typeof detail?.quote === 'string' ? comparableText(detail.quote) : '';
      if (!detail || !nonEmpty(detail.detail) || !(keys === expected || keys === 'detail,uncovered')) {
        report('INVALID_COVERAGE_INPUT', identity, `Detail ${index + 1} must be { detail, location, quote } for an Element location, { detail, location } otherwise, or { detail, uncovered }`);
      } else if (keys === 'detail,uncovered') {
        report('COVERAGE_DETAIL_UNCOVERED', identity, `Detail "${detail.detail}" is uncovered: ${String(detail.uncovered)}`);
      } else if (!locationShape(detail.location) || (elementLocation && /^[*_`]*$/.test(quote))) {
        report('INVALID_COVERAGE_INPUT', identity, `Detail "${detail.detail}" has an invalid location or empty quote`);
      } else if (model) {
        const location = detail.location as CoverageLocation;
        const text = 'element' in location ? locationText(model, location) : undefined;
        const resolved = 'element' in location ? text !== undefined : resolves(model, location);
        if (!resolved) {
          report('COVERAGE_LOCATION_UNRESOLVED', identity, `Detail "${detail.detail}" points to a location absent from the target: ${canonicalJson(detail.location)}`);
        } else if (elementLocation && !matchesExcerpt(text!, detail.quote as string, quote)) {
          report('COVERAGE_QUOTE_NOT_FOUND', identity, `Detail "${detail.detail}" quote does not appear at ${canonicalJson(detail.location)}: ${String(detail.quote)}`);
        }
      }
    });
    entries.push(entry as unknown as CoverageEntry);
  }
  for (const item of payload?.entries ?? []) {
    if ((item.decision === 'pending' || (item.decision === 'accepted' && item.nature === 'normative')) && !seen.has(item.identity)) {
      report('COVERAGE_ENTRY_MISSING', item.identity, 'Pending or accepted normative entry has no disposition');
    }
  }
  return { entries, diagnostics };
}

/** Detect accidental edits or incomplete writes without replaying coverage against a drifting model. */
function receiptChecksum(receipt: object): string {
  return createHash('sha256').update(canonicalJson(receipt)).digest('hex');
}

/** Escape non-NFC JSON strings without altering the evidence checked against the target. */
function canonicalCandidateReceipt(json: string): string {
  return json.replace(/"(?:[^"\\]|\\[\s\S])*"/g, token => token === token.normalize('NFC') ? token
    : token.replace(/[^\x00-\x7f]/g, codeUnit => `\\u${codeUnit.charCodeAt(0).toString(16).padStart(4, '0')}`));
}

function validReceiptFields(data: Record<string, unknown>): data is Record<string, unknown> & { filename: string; sourceVersion: string; targetFingerprint: string; recordedAt: string } {
  return nonEmpty(data.filename)
    && [data.sourceVersion, data.targetFingerprint].every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value))
    && typeof data.recordedAt === 'string' && !Number.isNaN(Date.parse(data.recordedAt))
    && new Date(data.recordedAt).toISOString() === data.recordedAt;
}

/** Validate the receipt shape and its binding to the exact source snapshot. */
function validateCoverageSnapshot(
  input: unknown, source: { bytes: Buffer; document: DesignRecordDocument },
): RecordGateDiagnostic[] {
  const invalid = (message: string): RecordGateDiagnostic[] => [{ severity: 'ERROR', code: 'INVALID_COVERAGE', identity: 'coverage', message }];
  const data = object(input);
  if (!data || Object.keys(data).sort().join(',') !== 'entries,filename,recordedAt,schemaVersion,sourceVersion,targetFingerprint'
    || data.schemaVersion !== 1 || !validReceiptFields(data)) {
    return invalid('Expected coverage schemaVersion 1, filename, SHA-256 sourceVersion/targetFingerprint, ISO recordedAt and entries.');
  }
  try { validateRecordFilename(data.filename); } catch (error) { return invalid((error as Error).message); }
  if (data.sourceVersion !== createHash('sha256').update(source.bytes).digest('hex')) {
    return invalid('Coverage sourceVersion must identify the exact record-source.md bytes.');
  }
  return checkCoverage(source.document.payload, undefined, { entries: data.entries }).diagnostics;
}

async function loadSource(projectRoot: string, explorationId: string, target: RecordTarget) {
  const source = await showRecord(projectRoot, explorationId);
  const isCandidate = assertExplicitTarget(target);
  if (source.document.payload.context !== (isCandidate ? 'build' : 'change')) gateFail('CONTEXT_MISMATCH', 'Build and Change records use separate formation contexts');
  if (!isCandidate && source.document.metadata.change !== target.change) gateFail('RECORD_NOT_BOUND', `Bind ${explorationId} to ${target.change} before recording coverage`);
  return source;
}

async function assertManagedFile(target: string, pathError: string): Promise<boolean> {
  const stat = await fs.lstat(target).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
  if (stat && (stat.isSymbolicLink() || !stat.isFile())) gateFail(pathError, `Managed path is not a regular file: ${target}`);
  return !!stat;
}

export interface RecordCoverageResult {
  explorationId: string;
  path: string;
  sourceVersion: string;
  targetFingerprint: string;
  entries: number;
}

export async function recordCoverage(
  projectRoot: string, explorationId: string, target: RecordTarget, input: unknown,
): Promise<RecordCoverageResult> {
  return withRecordWriteLock(projectRoot, async () => {
    const source = await loadSource(projectRoot, explorationId, target);
    const sourceVersion = source.sourceVersion;
    const current = await readTargetModel(projectRoot, target);
    if (target.candidate) {
      await assertManagedFile(path.join(current.directory, RECORD_SOURCE_FILE), 'INVALID_CANDIDATE_PATH');
    }
    const { entries, diagnostics } = checkCoverage(source.document.payload, current.model, input);
    if (diagnostics.length) gateFail('INVALID_COVERAGE', 'Coverage result is incomplete or does not resolve against the target', diagnostics);
    if (target.change !== undefined) assertStructureMatches(source.document.payload.structure, current.model);
    const baseline = current.base && captureCoverageBaseline(current.base, source.document.payload, coverageLocations(entries));
    const destination = baseline ? changeCoveragePath(current.directory, explorationId) : path.join(current.directory, RECORD_COVERAGE_FILE);
    if (baseline) await ensureCoverageDirectory(path.dirname(destination));
    await assertManagedFile(destination, target.candidate ? 'INVALID_CANDIDATE_PATH' : 'INVALID_CHANGE_PATH');
    const receipt = {
      schemaVersion: baseline ? 2 : 1, filename: explorationId, sourceVersion, targetFingerprint: current.fingerprint, recordedAt: new Date().toISOString(), entries,
      ...(baseline ? { baseline } : {}),
    };
    const json = JSON.stringify(baseline ? { ...receipt, checksum: receiptChecksum(receipt) } : receipt, null, 2);
    const content = `${baseline ? json : canonicalCandidateReceipt(json)}\n`;
    const temporary = path.join(path.dirname(destination), `.record-coverage-${process.pid}-${randomBytes(4).toString('hex')}.tmp`);
    try {
      await fs.writeFile(temporary, content, { encoding: 'utf8', flag: 'wx' });
      await fs.rename(temporary, destination);
    } finally {
      await fs.rm(temporary, { force: true });
    }
    return { explorationId, path: projectRelativePosix(projectRoot, destination), sourceVersion, targetFingerprint: current.fingerprint, entries: entries.length };
  });
}

function mismatch(item: DerivedStructureObject, label: string): RecordGateDiagnostic[] {
  if (item.status === 'added') return [{ severity: 'ERROR', code: 'STRUCTURE_MISMATCH', identity: label, field: 'identity', message: 'Recorded object is absent from the target' }];
  if (item.status === 'removed') return [{ severity: 'ERROR', code: 'STRUCTURE_MISMATCH', identity: label, field: 'removed', message: 'Recorded removal still exists in the target' }];
  return (item.fields ?? []).map(field => ({
    severity: 'ERROR' as const, code: 'STRUCTURE_MISMATCH', identity: label, field: field.field,
    message: `Recorded ${canonicalJson(field.record)} but target has ${canonicalJson(field.model)}`,
  }));
}

function assertStructureMatches(structure: RecordStructure, model: SemanticModel): void {
  const diagnostics = structureDiagnostics(structure, model);
  if (diagnostics.length) gateFail('STRUCTURE_MISMATCH', 'Recorded structure does not match the target', diagnostics);
}


function structureDiagnostics(structure: RecordStructure, model: SemanticModel): RecordGateDiagnostic[] {
  const types: Array<keyof RecordStructure> = ['elements', 'relationships', 'elementKinds', 'relationshipKinds'];
  const labels = types.flatMap(type => (structure[type] as unknown as Record<string, unknown>[]).map(item => refLabel(type, item)));
  return compareStructure(structure, model).flatMap((item, index) => item.status === 'unchanged' ? [] : mismatch(item, labels[index]));
}

export function validateCandidateRecordCoverage(
  input: unknown, source: { bytes: Buffer; document: DesignRecordDocument }, model: SemanticModel, files: CandidateDigestEntry[],
): RecordGateDiagnostic[] {
  const diagnostics = validateCoverageSnapshot(input, source);
  if (diagnostics.length) return diagnostics;
  const saved = object(input)!;
  if (saved.targetFingerprint !== computeCandidateDigest(files)) {
    return [{ severity: 'ERROR', code: 'COVERAGE_STALE', identity: 'coverage', message: 'Candidate model files changed after the coverage check; repeat coverage' }];
  }
  return [...checkCoverage(source.document.payload, model, { entries: saved.entries }).diagnostics, ...structureDiagnostics(source.document.payload.structure, model)];
}

async function ensureCoverageDirectory(directory: string): Promise<void> {
  await fs.mkdir(directory).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'EEXIST') throw error; });
  await assertRegularDirectories([directory], 'INVALID_CHANGE_PATH', 'Coverage');
}

function coverageLocations(entries: CoverageEntry[]): CoverageLocation[] {
  return entries.flatMap(entry => entry.result === 'covered' ? entry.details.flatMap(detail => detail.location ? [detail.location] : []) : []);
}

function readChangeReceipt(input: unknown, filename: string, source: Buffer) {
  const saved = object(input);
  if (!saved || Object.keys(saved).sort().join(',') !== 'baseline,checksum,entries,filename,recordedAt,schemaVersion,sourceVersion,targetFingerprint'
    || saved.schemaVersion !== 2 || saved.filename !== filename || !validReceiptFields(saved)) return;
  const { checksum, ...receipt } = saved;
  if (typeof checksum !== 'string' || checksum !== receiptChecksum(receipt)) return;
  const baseline = saved.baseline;
  if (!Array.isArray(baseline) || !baseline.every(item => {
    const pair = object(item);
    const ref = object(pair?.ref);
    return !!pair && Object.keys(pair).sort().join(',') === 'ref,value' && !!ref
      && (locationShape(ref) || (Object.keys(ref).length === 1 && nonEmpty(ref.identity)))
      && validCoverageBaselineValue(ref as CoverageBaseline[number]['ref'], pair.value);
  })) return;

  const sourceMatches = saved.sourceVersion === createHash('sha256').update(source).digest('hex');
  let payload: DesignRecordPayload | undefined;
  if (sourceMatches) {
    try { payload = parseDesignRecord(source.toString('utf8')).payload; } catch { return; }
  }
  const { entries, diagnostics } = checkCoverage(payload, undefined, { entries: saved.entries });
  if (diagnostics.length) return;
  const locations = coverageLocations(entries);
  const refs = new Set((baseline as CoverageBaseline).map(item => canonicalJson(item.ref)));
  if (refs.size !== baseline.length) return;
  if (payload) {
    const requiredRefs = coverageRefs(payload, locations);
    if (requiredRefs.length !== refs.size || !requiredRefs.every(ref => refs.has(canonicalJson(ref)))) return;
  } else if (!locations.every(ref => refs.has(canonicalJson(ref)))) return;
  return { sourceMatches, baseline: baseline as CoverageBaseline, targetFingerprint: saved.targetFingerprint };
}

export interface ChangeRecordStatus {
  filename: string;
  coverage: 'current' | 'stale' | 'missing';
  drift?: string[];
}

export async function readChangeRecordStatus(projectRoot: string, change: string): Promise<ChangeRecordStatus[]> {
  const records = await listBoundRecords(projectRoot, change);
  if (!records.length) return [];
  const directory = await assertChangeDirectory(projectRoot, change);
  const coverageDirectory = path.join(directory, 'records');
  const stat = await fs.lstat(coverageDirectory).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'ENOENT') throw error; });
  if (stat && !stat.isDirectory()) gateFail('INVALID_CHANGE_PATH', `Coverage directory is not a regular directory: ${coverageDirectory}`);
  const exactNames = new Set(stat ? await fs.readdir(coverageDirectory) : []);
  const results: ChangeRecordStatus[] = [];
  let fingerprint: string | null | undefined;
  let model: SemanticModel | undefined;
  for (const record of records) {
    const { filename, bytes } = record;
    const file = changeCoveragePath(directory, filename);
    if (!exactNames.has(path.basename(file)) || !await assertManagedFile(file, 'INVALID_CHANGE_PATH')) {
      results.push({ filename, coverage: 'missing' });
      continue;
    }
    const receipt = await fs.readFile(file);
    let input: unknown;
    try { if (isUtf8(receipt)) input = JSON.parse(receipt.toString('utf8')); } catch { /* malformed evidence is not current */ }
    const saved = readChangeReceipt(input, filename, bytes);
    if (!saved) {
      results.push({ filename, coverage: 'stale' });
      continue;
    }
    if (fingerprint === undefined) {
      const issues: ModelDiagnostic[] = [];
      const files = await readModelTree(directory, true, issues);
      fingerprint = issues.length ? null : archiveSnapshotFingerprint(files);
    }
    model ??= (await readFormalSemanticModel(projectRoot)).model;
    const drift = changedCoverageIdentities(model, saved.baseline);
    const coverage = saved.sourceMatches && saved.targetFingerprint === fingerprint ? 'current' : 'stale';
    results.push({ filename, coverage, ...(drift.length ? { drift } : {}) });
  }
  return results;
}
