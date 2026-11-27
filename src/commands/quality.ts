import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Command } from 'commander';
import type { z } from 'zod';
import { XIRANG_DIR_NAME } from '../core/config.js';
import {
  QualityEngineError,
  type QualityDiagnostic,
  latestEffectiveClarification,
  readQualityRecordStatus,
  recordQualityOpt,
  recordQualityReview,
  recordQualitySeal,
} from '../core/quality/engine.js';
import { conflictingInputSources, invalidQualityChange, invalidRevision, missingQualityPayload, qualityDiagnosticExitCode, qualityOperationFailed } from '../core/quality/diagnostics.js';
import { commandSchemas, qualityOptionMetadata } from '../core/quality/command-schema.js';
import { renderQualityCommandHelp, renderQualityStatusHelp } from '../core/quality/protocol.js';
import { validateChangeExists } from './workflow/shared.js';

type QualityOptions = { input?: string; from?: string; json?: boolean; version?: string };

export function registerQualityCommand(program: Command): void {
  const quality = program.command('quality').description('Record commit-bound Review, Opt disposition and Seal opinions')
    .option('--no-color', 'Disable color output');

  quality.command('review <change-name>').addHelpText('after', () => `\n${renderQualityCommandHelp('review')}`)
    .option(qualityOptionMetadata.version.flags, qualityOptionMetadata.version.label)
    .option(qualityOptionMetadata.input.flags, qualityOptionMetadata.input.label)
    .option(qualityOptionMetadata.from.flags, qualityOptionMetadata.from.label)
    .option(qualityOptionMetadata.json.flags, qualityOptionMetadata.json.label)
    .action(async (name: string, options: QualityOptions) => run(() => review(name, options)));

  quality.command('opt <change-name>').addHelpText('after', () => `\n${renderQualityCommandHelp('opt')}`)
    .option(qualityOptionMetadata.version.flags, qualityOptionMetadata.version.label)
    .option(qualityOptionMetadata.input.flags, qualityOptionMetadata.input.label)
    .option(qualityOptionMetadata.from.flags, qualityOptionMetadata.from.label)
    .option(qualityOptionMetadata.json.flags, qualityOptionMetadata.json.label)
    .action(async (name: string, options: QualityOptions) => run(() => opt(name, options)));

  quality.command('seal <change-name>').addHelpText('after', () => `\n${renderQualityCommandHelp('seal')}`)
    .option(qualityOptionMetadata.version.flags, qualityOptionMetadata.version.label)
    .option(qualityOptionMetadata.input.flags, qualityOptionMetadata.input.label)
    .option(qualityOptionMetadata.from.flags, qualityOptionMetadata.from.label)
    .option(qualityOptionMetadata.json.flags, qualityOptionMetadata.json.label)
    .action(async (name: string, options: QualityOptions) => run(() => seal(name, options)));

  quality.command('status').argument('<change-name>', invalidQualityChange.message).option(qualityOptionMetadata.json.flags, qualityOptionMetadata.json.label)
    .option('--history', 'Include full opinion history')
    .addHelpText('after', () => `\n${renderQualityStatusHelp()}`)
    .action(async (name: string, options: QualityOptions & { history?: boolean }) => run(() => status(name, options)));
  for (const command of quality.commands) command.option('--no-color', 'Disable color output');
}

async function review(name: string, options: QualityOptions): Promise<number> {
  const context = await resolveContext(name);
  const payload = parse(commandSchemas.review, await readPayload(options));
  const record = await recordQualityReview({ ...context, expectedRevision: requiredRevision(options.version), ...payload });
  return success(record.revision);
}

async function opt(name: string, options: QualityOptions): Promise<number> {
  const context = await resolveContext(name);
  const payload = parse(commandSchemas.opt, await readPayload(options));
  const record = await recordQualityOpt({ ...context, expectedRevision: requiredRevision(options.version), ...payload });
  return success(record.revision);
}

async function seal(name: string, options: QualityOptions): Promise<number> {
  const context = await resolveContext(name);
  const payload = parse(commandSchemas.seal, await readPayload(options));
  const record = await recordQualitySeal({ ...context, expectedRevision: requiredRevision(options.version), seal: payload });
  return success(record.revision);
}

async function status(name: string, options: { history?: boolean }): Promise<number> {
  const context = await resolveContext(name);
  const result = await readQualityRecordStatus(context.changeDir, context.projectRoot);
  const { record, ...summary } = result;
  const reviews: Record<string, { result: 'PASS' | 'FAIL'; commit: string; basedOn?: string }> = Object.fromEntries(['full-change', 'incremental', 'supplemental'].flatMap(kind => {
    const last = record.reviews.filter(r => r.reviewKind === kind).at(-1);
    return last ? [[kind, { result: last.result, commit: last.commit }]] : [];
  }));
  const clarification = latestEffectiveClarification(record.reviews);
  if (clarification) reviews.clarification = { result: clarification.result, commit: clarification.commit, basedOn: clarification.basedOn };
  const latestOpt = record.opt?.disposition === 'delivered' ? record.opt.opinions.at(-1) : undefined;
  console.log(JSON.stringify({ ...summary, reviews, opt: record.opt ? { disposition: record.opt.disposition, ...(latestOpt ? { baseCommit: latestOpt.baseCommit, resultCommit: latestOpt.resultCommit } : {}) } : null, seal: record.seal ? { commit: record.seal.commit } : null, ...(options.history ? { record } : {}) }));
  return 0;
}

async function resolveContext(name: string): Promise<{ projectRoot: string; changeDir: string }> {
  const projectRoot = process.cwd();
  let validated: string;
  try { validated = await validateChangeExists(name, projectRoot); }
  catch (cause) { throw new QualityEngineError(invalidQualityChange.code, cause instanceof Error ? cause.message : String(cause)); }
  return { projectRoot, changeDir: path.join(projectRoot, XIRANG_DIR_NAME, 'changes', validated) };
}

async function readPayload(options: QualityOptions): Promise<unknown> {
  if (options.input && options.from) throw new QualityEngineError(conflictingInputSources.code, conflictingInputSources.message);
  let raw = options.input;
  if (options.from) {
    try { raw = await fs.readFile(path.resolve(process.cwd(), options.from), 'utf8'); }
    catch (cause) { throw new QualityEngineError(conflictingInputSources.code, cause instanceof Error ? cause.message : String(cause)); }
  }
  if (raw === undefined && !process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    raw = Buffer.concat(chunks).toString('utf8');
  }
  if (!raw?.trim()) throw new QualityEngineError(missingQualityPayload.code, missingQualityPayload.message);
  try { return JSON.parse(raw); } catch { throw new QualityEngineError('INVALID_INPUT', 'Input is not valid JSON.'); }
}

function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const diagnostics = result.error.issues.flatMap(issue => payloadDiagnostics(issue, value));
  throw new QualityEngineError('INVALID_INPUT', diagnostics.map(d => `${d.path}: ${d.message}`).join('; '), diagnostics);
}

function payloadDiagnostics(issue: z.core.$ZodIssue, payload: unknown): QualityDiagnostic[] {
  const location = issue.path.join('.');
  const source = issue.path.reduce<unknown>((value, key) =>
    value !== null && typeof value === 'object' && Object.hasOwn(value, key) ? Reflect.get(value, key) : undefined, payload);
  const type = source === undefined ? 'missing' : source === null ? 'null' : Array.isArray(source) ? 'array' : typeof source;
  const details = { code: 'INVALID_INPUT', path: location || '$', message: issue.message };
  if (issue.code === 'unrecognized_keys') return issue.keys.map(key => ({
    ...details, path: location ? `${location}.${key}` : key, expected: 'no unknown field', actual: 'present', fix: `Remove the ${key} field.`,
  }));
  const expected = issue.code === 'invalid_type' ? issue.expected
    : issue.code === 'invalid_value' ? issue.values.map(value => JSON.stringify(value)).join(' or ')
    : issue.code === 'too_small' ? `${issue.origin} with at least ${issue.minimum} ${issue.origin === 'array' ? 'entries' : 'characters'}`
    : 'a value matching the command payload schema';
  const actual = issue.code === 'invalid_value' && typeof source === 'string' ? JSON.stringify(source.slice(0, 100))
    : issue.code === 'too_small' && (typeof source === 'string' || Array.isArray(source)) ? `${type} of length ${typeof source === 'string' ? source.trim().length : source.length}`
    : type;
  const target = location ? `the ${location} field` : 'the payload';
  return [{ ...details, expected, actual, fix: `Provide ${expected} for ${target}.` }];
}

function requiredRevision(value: string | undefined): number {
  if (value === undefined || !/^\d+$/.test(value)) throw new QualityEngineError(invalidRevision.code, invalidRevision.message);
  return Number(value);
}

function success(revision: number): number {
  console.log(JSON.stringify({ revision }));
  return 0;
}
async function run(handler: () => Promise<number>): Promise<void> {
  try { const code = await handler(); if (code !== 0) process.exitCode = code; }
  catch (cause) {
    const error = cause instanceof QualityEngineError ? cause : new QualityEngineError(qualityOperationFailed.code, cause instanceof Error ? cause.message : String(cause));
    const code = qualityDiagnosticExitCode(error.code);
    process.exitCode = code;
    console.error(JSON.stringify({ code: error.code, message: error.message, diagnostics: error.diagnostics }));
  }
}
