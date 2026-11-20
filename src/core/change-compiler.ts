import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { applySemanticDelta, parseSemanticDeltaFiles, type DeltaEntry, type ParsedDelta, type SemanticDelta } from './model/delta.js';
import type { ModelIndex } from './model/index-map.js';
import { changeRoot, modelRoot } from './model/paths.js';
import { parseContract, parseSemanticModel, readDeltaFiles, type ParsedModel } from './model/parser.js';
import {
  DIAGNOSTIC_UNIT,
  relationshipIdentity,
  type ModelDiagnostic,
  type SemanticModel,
} from './model/types.js';
import { validateSemanticModel } from './model/validator.js';
import { serializeContract } from './model/serializer.js';
import { extractContractProse } from './parsers/section-blocks.js';
import { containsShallOrMust } from './parsers/section-text.js';
import { SECTION_PROSE_EXAMPLE } from './validation/constants.js';
import {
  canonicalJson,
  createSemanticDiff,
  equalSemanticEntity,
  semanticModelFingerprint,
  type ChangeDiagnostic,
  type ChangeDiff,
  type DiffOperation,
} from './semantic-diff.js';

export interface CompileChangeOptions {
  /** Pre-parsed Semantic Model; avoids re-reading the four partitions. */
  base?: ParsedModel;
  allowAlreadyApplied?: boolean;
  deltaFiles?: ReadonlyMap<string, string>;
  deltaReadDiagnostics?: readonly ModelDiagnostic[];
}

export interface CompiledChange {
  title: string;
  formalFingerprint: string;
  changeFingerprint: string;
  target: SemanticModel | null;
  diff: ChangeDiff;
  diagnostics: ChangeDiagnostic[];
  valid: boolean;
}

function fingerprint(value: unknown): string {
  return createHash('sha256').update(canonicalJson(value)).digest('hex');
}

async function readChangeTitle(projectRoot: string, changeName: string): Promise<string> {
  const proposal = await fs.readFile(path.join(changeRoot(projectRoot, changeName), 'proposal.md'), 'utf8').catch(() => '');
  const heading = proposal.match(/^#\s+(?:Change:\s+)?(.+)$/im);
  return heading?.[1].trim() || changeName;
}

export async function readFormalSemanticModel(projectRoot: string, isolateUnreadableUnits = false): Promise<ParsedModel> {
  return parseSemanticModel(modelRoot(projectRoot), isolateUnreadableUnits);
}

/** Locate actual source units without attributing operations to navigation placeholders. */
function locate(index: ModelIndex, sources: ParsedDelta['sources'], diagnostic: ModelDiagnostic): string {
  if (diagnostic.path) return diagnostic.path;
  const { identity, entity } = diagnostic[DIAGNOSTIC_UNIT] ?? diagnostic;
  if (!identity || !entity) return '';
  const ownerOf = (kind: NonNullable<ModelDiagnostic['entity']>, id: string) => sources.find(unit => !unit.navigationOnly
    && unit.entities.some(entry => entry.entity === kind && entry.identity === id))?.path;
  const owner = ownerOf(entity, identity);
  if (owner) return owner;
  if (entity === 'relationship') {
    const [source, kind, target] = identity.split('\0');
    return index.moduleOfRelationship({ source, kind, target })?.path ?? '';
  }
  if (entity === 'section') {
    const host = identity.split('#', 1)[0];
    return ownerOf('element-declaration', host) ?? index.moduleOf('element-declaration', host)?.path ?? '';
  }
  return index.moduleOf(entity, identity)?.path ?? '';
}

function toChangeDiagnostic(index: ModelIndex, sources: ParsedDelta['sources'], diagnostic: ModelDiagnostic): ChangeDiagnostic {
  const identity = diagnostic[DIAGNOSTIC_UNIT]?.identity ?? diagnostic.identity;
  return {
    level: diagnostic.level,
    code: diagnostic.code,
    path: locate(index, sources, diagnostic),
    message: diagnostic.message,
    ...(diagnostic.line !== undefined ? { line: diagnostic.line } : {}),
    ...(identity ? { identity } : {}),
  };
}

function currentValue(base: SemanticModel, entry: DeltaEntry): unknown {
  switch (entry.entity) {
    case 'element-declaration':
      return base.elements.find(item => item.declaration.identity === entry.identity)?.declaration;
    case 'element-kind':
      return base.elementKinds.find(item => item.identity === entry.identity);
    case 'relationship-kind':
      return base.relationshipKinds.find(item => item.identity === entry.identity);
    case 'authored-view':
      return base.views.find(item => item.identity === entry.identity);
    case 'relationship':
      return base.relationships.find(item => relationshipIdentity(item) === entry.identity);
    default: {
      const [host, ...rest] = entry.identity.split('#');
      return base.elements.find(item => item.declaration.identity === host)
        ?.sections.find(item => item.name === rest.join('#'));
    }
  }
}

/** A delta entry is already applied when the Formal model already carries its declared target state. */
function alreadyApplied(base: SemanticModel, entry: DeltaEntry): boolean {
  const current = currentValue(base, entry);
  if (entry.operation === 'REMOVED') return current === undefined;
  return current !== undefined && equalSemanticEntity(entry.entity, current, entry.target);
}

function suppressApplied(base: SemanticModel, delta: SemanticDelta, diagnostics: ModelDiagnostic[]): ModelDiagnostic[] {
  const applied = new Set(delta.entries.filter(entry => alreadyApplied(base, entry)).map(entry => `${entry.entity}\u0000${entry.identity}`));
  if (applied.size === 0) return diagnostics;
  return diagnostics.filter(item => {
    if (!/^(ADDED_IDENTITY_EXISTS|MODIFIED_IDENTITY_MISSING|REMOVED_IDENTITY_MISSING)$/.test(item.code)) return true;
    if (item.entity !== undefined) return !applied.has(`${item.entity}\u0000${item.identity ?? ''}`);
    return ![...applied].some(key => key.endsWith(`\u0000${item.identity ?? ''}`));
  });
}

function validateChangedContracts(base: SemanticModel, target: SemanticModel, delta: SemanticDelta, allowAlreadyApplied: boolean | undefined): ModelDiagnostic[] {
  const diagnostics: ModelDiagnostic[] = [];
  const before = new Map(base.elements.map(element => [element.declaration.identity, element]));
  const after = new Map(target.elements.map(element => [element.declaration.identity, element]));
  const entriesByHost = new Map<string, DeltaEntry[]>();
  for (const entry of delta.entries) {
    if (entry.entity !== 'section' && entry.entity !== 'element-declaration') continue;
    const host = entry.identity.split('#', 1)[0];
    const entries = entriesByHost.get(host);
    if (entries) entries.push(entry);
    else entriesByHost.set(host, [entry]);
  }
  for (const [host, entries] of entriesByHost) {
    const element = after.get(host);
    if (!element) continue;
    const rendered = `${serializeContract(element)}\n`;
    if (!equalSemanticEntity('element-declaration', before.get(host), element)) {
      const readBack = parseContract(rendered);
      if (readBack.leftover || !equalSemanticEntity('element-declaration', element, { ...element, sections: readBack.sections })) {
        const divergent = element.sections.find((section, index) => !equalSemanticEntity('section', section, readBack.sections[index]));
        const identity = divergent && `${host}#${divergent.name}`;
        const source = entries.find(entry => entry.entity === 'section' && entry.operation !== 'REMOVED' && entry.identity === identity);
        diagnostics.push({
          level: 'ERROR', code: 'CONTRACT_ROUNDTRIP_MISMATCH',
          entity: source ? 'section' : 'element-declaration', identity: source?.identity ?? host, path: '',
          message: `Writing the Contract for "${host}" would change its Section or Acceptance Case boundaries. Close any open Markdown block before the next structure marker.`,
        });
        continue;
      }
    }
    let prose: Map<string, string> | undefined;
    const sections = new Map(element.sections.map(section => [section.name, section]));
    for (const entry of entries) {
      if (entry.entity !== 'section' || entry.operation === 'REMOVED') continue;
      const name = entry.identity.slice(host.length + 1);
      const section = sections.get(name);
      if (section === undefined || (section !== entry.target
        && !(allowAlreadyApplied && equalSemanticEntity('section', section, entry.target)))) continue;
      prose ??= extractContractProse(rendered);
      const text = prose.get(name) ?? '';
      if (containsShallOrMust(text)) continue;
      diagnostics.push({
        level: 'ERROR', entity: 'section', identity: entry.identity, path: '',
        code: text ? 'SECTION_NO_NORMATIVE_KEYWORD' : 'SECTION_NO_PROSE',
        message: `${entry.operation} "${name}" ${text ? 'must contain SHALL or MUST' : 'is missing Section text'}. ${SECTION_PROSE_EXAMPLE}`,
      });
    }
  }
  return diagnostics;
}

function declaredOperations(delta: SemanticDelta): Array<{ entity: string; identity: string; operation: DiffOperation }> {
  return delta.entries.map(entry => ({ entity: entry.entity, identity: entry.identity, operation: entry.operation }));
}

export interface CompiledDelta {
  base: ParsedModel;
  delta: SemanticDelta;
  sources: ParsedDelta['sources'];
  compiled: CompiledChange;
  /** Contract prose and writeback errors affect validity without blocking draft presentation. */
  canRenderTarget: boolean;
}

/** Compiles the four-partition Semantic Delta of one change into its Expected Semantic Model. */
export async function compileChangeDelta(
  projectRoot: string,
  changeName: string,
  options: CompileChangeOptions = {},
): Promise<CompiledDelta> {
  const base = options.base ?? await readFormalSemanticModel(projectRoot);
  const navigationBaseline = new Map(base.model.elements.map(({ declaration }) => [declaration.identity, declaration]));
  const parsed = parseSemanticDeltaFiles(
    options.deltaFiles ?? await readDeltaFiles(changeRoot(projectRoot, changeName)), navigationBaseline,
  );
  const applied = applySemanticDelta(base.model, parsed.delta);
  const applicationIssues = options.allowAlreadyApplied
    ? suppressApplied(base.model, parsed.delta, applied.diagnostics)
    : applied.diagnostics;
  const inputIssues = [...(options.deltaReadDiagnostics ?? []), ...parsed.diagnostics];
  const modelIssues = [...base.diagnostics, ...inputIssues, ...applicationIssues, ...validateSemanticModel(applied.expected)];
  const contractIssues = validateChangedContracts(base.model, applied.expected, parsed.delta, options.allowAlreadyApplied);
  const diagnostics = [...modelIssues, ...contractIssues].map(item => toChangeDiagnostic(base.index, parsed.sources, item));
  const valid = diagnostics.every(item => item.level !== 'ERROR');
  const formalFingerprint = semanticModelFingerprint(base.model);
  const changeFingerprint = fingerprint(parsed.delta.entries);
  const diff = createSemanticDiff(base.model, applied.expected, {
    change: changeName,
    valid,
    formalFingerprint,
    changeFingerprint,
    diagnostics,
    declaredOperations: declaredOperations(parsed.delta),
  });

  return {
    base,
    delta: parsed.delta,
    sources: parsed.sources,
    canRenderTarget: modelIssues.every(item => item.level !== 'ERROR'),
    compiled: {
      title: await readChangeTitle(projectRoot, changeName),
      formalFingerprint,
      changeFingerprint,
      target: inputIssues.some(item => item.level === 'ERROR') ? null : applied.expected,
      diff,
      diagnostics,
      valid,
    },
  };
}

export async function compileChange(
  projectRoot: string,
  changeName: string,
  options: CompileChangeOptions = {},
): Promise<CompiledChange> {
  return (await compileChangeDelta(projectRoot, changeName, options)).compiled;
}
