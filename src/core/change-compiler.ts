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
function locate(
  index: ModelIndex, sources: ParsedDelta['sources'], diagnostic: ModelDiagnostic, cause?: Pick<DeltaEntry, 'entity' | 'identity'>,
): Pick<ChangeDiagnostic, 'path' | 'source'> {
  const { identity, entity } = cause ?? diagnostic[DIAGNOSTIC_UNIT] ?? diagnostic;
  if (!identity || !entity) return { path: '' };
  const ownerOf = (kind: NonNullable<ModelDiagnostic['entity']>, id: string) => sources.find(unit => !unit.navigationOnly
    && unit.entities.some(entry => entry.entity === kind && entry.identity === id))?.path;
  const host = entity === 'section' ? identity.split('#', 1)[0] : identity;
  const delta = ownerOf(entity, identity);
  if (delta) return { path: delta, source: 'delta' };
  const formal = entity === 'relationship'
    ? index.moduleOfRelationship(relationshipIdParts(identity))
    : index.moduleOf(entity === 'section' ? 'element-declaration' : entity, host);
  if (formal) return { path: formal.path, source: 'formal' };
  const declaration = entity === 'section' ? ownerOf('element-declaration', host) : undefined;
  return declaration ? { path: declaration, source: 'delta' } : { path: '' };
}

function relationshipIdParts(identity: string) {
  const [source, kind, target] = identity.split('\0');
  return { source, kind, target };
}

function toChangeDiagnostic(diagnostic: ModelDiagnostic, location: Pick<ChangeDiagnostic, 'path' | 'source'>): ChangeDiagnostic {
  const identity = diagnostic[DIAGNOSTIC_UNIT]?.identity ?? diagnostic.identity;
  return {
    level: diagnostic.level,
    code: diagnostic.code,
    ...location,
    message: diagnostic.message,
    ...(diagnostic.line !== undefined ? { line: diagnostic.line } : {}),
    ...(identity ? { identity } : {}),
  };
}

function identityKey(entity: string, identity: string): string {
  return `${entity}\u0000${identity}`;
}

function ambiguousFormalIdentities(base: ParsedModel): Set<string> {
  return new Set(base.diagnostics.flatMap(({ code, entity, identity }) =>
    code === 'DUPLICATE_FORMAL_IDENTITY' && entity && identity ? [identityKey(entity, identity)] : []));
}

function omitAmbiguousFormalUnits(model: SemanticModel, ambiguous: ReadonlySet<string>): SemanticModel {
  if (!ambiguous.size) return model;
  const unique = (entity: string, identity: string) => !ambiguous.has(identityKey(entity, identity));
  return {
    elements: model.elements.filter(item => unique('element-declaration', item.declaration.identity)),
    elementKinds: model.elementKinds.filter(item => unique('element-kind', item.identity)),
    relationshipKinds: model.relationshipKinds.filter(item => unique('relationship-kind', item.identity)),
    views: model.views.filter(item => unique('authored-view', item.identity)),
    relationships: model.relationships.filter(item => unique('relationship', relationshipIdentity(item))),
  };
}

function determinateOperations(parsed: ParsedDelta, ambiguous: ReadonlySet<string>): SemanticDelta {
  const blocked = new Set(parsed.diagnostics.flatMap(item => {
    const { entity, identity } = item[DIAGNOSTIC_UNIT] ?? item;
    return item.level === 'ERROR' && entity && identity ? [identityKey(entity, identity)] : [];
  }));
  if (!blocked.size && !ambiguous.size) return parsed.delta;
  const blockedHosts = new Set(parsed.delta.entries.filter(entry => entry.entity === 'element-declaration'
    && blocked.has(identityKey(entry.entity, entry.identity))).map(entry => entry.identity));
  return { entries: parsed.delta.entries.filter(entry => {
    const key = identityKey(entry.entity, entry.identity);
    if (blocked.has(key) || ambiguous.has(key)) return false;
    if (entry.entity !== 'section') return true;
    const host = entry.identity.split('#', 1)[0];
    return !blockedHosts.has(host) && !ambiguous.has(identityKey('element-declaration', host));
  }) };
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
        const readBackIds = new Set(readBack.sections.map(section => `${host}#${section.name}`));
        const source = entries.find(entry => entry.entity === 'section' && entry.operation !== 'REMOVED' && entry.identity === identity)
          ?? entries.find(entry => entry.entity === 'section' && entry.operation === 'ADDED' && !readBackIds.has(entry.identity));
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

function roundTripFailures(issues: ModelDiagnostic[]): ModelDiagnostic[] {
  return issues.filter(item => item.code === 'CONTRACT_ROUNDTRIP_MISMATCH');
}

function omitUnwritableEntries(delta: SemanticDelta, issues: ModelDiagnostic[]): SemanticDelta {
  return { entries: delta.entries.filter(entry => !issues.some(issue =>
    (entry.entity === issue.entity && entry.identity === issue.identity)
    || (issue.entity === 'element-declaration' && entry.entity === 'section' && entry.identity.split('#', 1)[0] === issue.identity))) };
}

function projectRootIdentities(model: SemanticModel): string[] {
  const rootKinds = new Set(model.elementKinds.filter(kind => kind.root).map(kind => kind.identity));
  return model.elements.flatMap(({ declaration }) =>
    declaration.parent === null && rootKinds.has(declaration.kind) ? [declaration.identity] : []);
}

function locateRootIssues(base: SemanticModel, target: SemanticModel, delta: SemanticDelta, issues: ModelDiagnostic[]): ModelDiagnostic[] {
  return issues.flatMap(issue => {
    if (issue.code !== 'MISSING_PROJECT_ROOT' && issue.code !== 'MULTIPLE_PROJECT_ROOTS') return [issue];
    const originalRoots = new Set(projectRootIdentities(base));
    const missing = issue.code === 'MISSING_PROJECT_ROOT';
    if (missing && originalRoots.size !== 1) return [issue];
    const affected = missing ? originalRoots : new Set(projectRootIdentities(target).filter(identity => !originalRoots.has(identity)));
    const sources = delta.entries.filter(entry => entry.entity === 'element-declaration' && affected.has(entry.identity)
      && (entry.operation === 'REMOVED') === missing);
    return sources.length ? sources.map(({ identity, entity }) => ({ ...issue, identity, entity })) : [issue];
  });
}

function declaredOperations(delta: SemanticDelta): Array<{ entity: string; identity: string; operation: DiffOperation }> {
  return delta.entries.map(entry => ({ entity: entry.entity, identity: entry.identity, operation: entry.operation }));
}

export interface CompiledDelta {
  base: ParsedModel;
  delta: SemanticDelta;
  sources: ParsedDelta['sources'];
  compiled: CompiledChange;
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
  const ambiguous = ambiguousFormalIdentities(base);
  const determinateDelta = determinateOperations(parsed, ambiguous);
  const applied = applySemanticDelta(base.model, determinateDelta);
  const applicationIssues = options.allowAlreadyApplied
    ? suppressApplied(base.model, determinateDelta, applied.diagnostics)
    : applied.diagnostics;
  const inputIssues = [...(options.deltaReadDiagnostics ?? []), ...parsed.diagnostics];
  const targetIssues = locateRootIssues(base.model, applied.expected, determinateDelta, validateSemanticModel(applied.expected));
  const contractIssues = validateChangedContracts(base.model, applied.expected, determinateDelta, options.allowAlreadyApplied);
  let previewDelta = determinateDelta;
  let previewModel = applied.expected;
  let unwritable = roundTripFailures(contractIssues);
  const completeRoundTrip = unwritable.length === 0;
  while (unwritable.length) {
    previewDelta = omitUnwritableEntries(previewDelta, unwritable);
    previewModel = applySemanticDelta(base.model, previewDelta).expected;
    unwritable = roundTripFailures(validateChangedContracts(base.model, previewModel, previewDelta, options.allowAlreadyApplied));
    contractIssues.push(...unwritable);
  }
  const sourceOf = (item: ModelDiagnostic) => {
    if (item.code === 'MISSING_REQUIRED_CONTRACT' && item.identity) {
      const removal = determinateDelta.entries.find(entry => entry.entity === 'section' && entry.operation === 'REMOVED'
        && entry.identity.startsWith(item.identity + '#') && currentValue(base.model, entry) !== undefined);
      if (removal) return locate(base.index, parsed.sources, item, removal);
    }
    const unit = item[DIAGNOSTIC_UNIT];
    if (unit?.entity === 'section' && item.identity) {
      const origin = locate(base.index, parsed.sources, item);
      if (origin.source !== 'formal') return origin;
      const beforeKind = base.model.elements.find(element => element.declaration.identity === item.identity)?.declaration.kind;
      const afterKind = applied.expected.elements.find(element => element.declaration.identity === item.identity)?.declaration.kind;
      const oldFormat = base.model.elementKinds.find(kind => kind.identity === beforeKind)?.contractFormat;
      const newFormat = applied.expected.elementKinds.find(kind => kind.identity === afterKind)?.contractFormat;
      if (oldFormat !== newFormat && newFormat === 'business-specification' && afterKind) {
        return locate(base.index, parsed.sources, item, beforeKind === afterKind
          ? { entity: 'element-kind', identity: afterKind }
          : { entity: 'element-declaration', identity: item.identity });
      }
      return origin;
    }
    return locate(base.index, parsed.sources, item);
  };
  const diagnostics = [
    ...base.diagnostics.map(item => toChangeDiagnostic(item, { path: item.path, source: 'formal' })),
    ...inputIssues.map(item => toChangeDiagnostic(item, { path: item.path, source: 'delta' })),
    ...[...applicationIssues, ...targetIssues, ...contractIssues].map(item => toChangeDiagnostic(item, sourceOf(item))),
  ];
  const valid = diagnostics.every(item => item.level !== 'ERROR');
  const formalFingerprint = semanticModelFingerprint(base.model);
  const changeFingerprint = fingerprint(parsed.delta.entries);
  const diff = createSemanticDiff(omitAmbiguousFormalUnits(base.model, ambiguous), omitAmbiguousFormalUnits(previewModel, ambiguous), {
    change: changeName,
    valid,
    formalFingerprint,
    changeFingerprint,
    diagnostics,
    declaredOperations: declaredOperations(previewDelta),
  });

  return {
    base,
    delta: parsed.delta,
    sources: parsed.sources,
    compiled: {
      title: await readChangeTitle(projectRoot, changeName),
      formalFingerprint,
      changeFingerprint,
      target: !completeRoundTrip || ambiguous.size > 0 || inputIssues.some(item => item.level === 'ERROR') ? null : applied.expected,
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
