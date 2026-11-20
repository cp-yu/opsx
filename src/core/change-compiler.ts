import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { applySemanticDelta, parseSemanticDeltaFiles, type DeltaEntry, type ParsedDelta, type SemanticDelta } from './model/delta.js';
import { formalModuleOf, type ModelIndex } from './model/index-map.js';
import { changeRoot, modelRoot } from './model/paths.js';
import { parseContract, parseSemanticModel, readDeltaFiles, type ParsedModel } from './model/parser.js';
import {
  DIAGNOSTIC_UNIT,
  mayIntroduceIdentity,
  relationshipIdentity,
  type ModelDiagnostic,
  type SemanticModel,
} from './model/types.js';
import { validateSemanticModel } from './model/validator.js';
import { serializeContract } from './model/serializer.js';
import { extractContractProse } from './parsers/section-blocks.js';
import type { TaskSectionLookup } from './parsers/task-structure.js';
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
  const formal = formalModuleOf(index, entity, identity);
  if (formal) return { path: formal.path, source: 'formal' };
  const declaration = entity === 'section' ? ownerOf('element-declaration', host) : undefined;
  return declaration ? { path: declaration, source: 'delta' } : { path: '' };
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

/** An omitted Formal unit is not evidence that a Delta identity is new. */
function uncertainFormalIdentities(base: ParsedModel, delta: SemanticDelta): Set<string> {
  const uncertain = new Set<string>();
  const incompleteTypes = new Set<ModelDiagnostic['entity']>();
  for (const issue of base.diagnostics) {
    if (issue.code === 'DUPLICATE_FORMAL_IDENTITY' && issue.entity && issue.identity) {
      uncertain.add(identityKey(issue.entity, issue.identity));
    } else if (issue.omittedOwner) {
      const { entity, identity } = issue.omittedOwner;
      if (entity && identity) uncertain.add(identityKey(entity, identity));
      else incompleteTypes.add(entity);
    }
  }
  if (incompleteTypes.size) {
    // A readable Element establishes its own Section inventory; do not infer absent hosts or standalone entities.
    for (const entry of delta.entries) {
      const entity = entry.entity === 'section' ? 'element-declaration' : entry.entity;
      if (!incompleteTypes.has(undefined) && !incompleteTypes.has(entity)) continue;
      const identity = entry.entity === 'section' ? entry.identity.split('#', 1)[0] : entry.identity;
      const known = formalModuleOf(base.index, entity, identity);
      if (!known) uncertain.add(identityKey(entity, identity));
    }
  }
  return uncertain;
}

function omitUncertainFormalUnits(model: SemanticModel, uncertain: ReadonlySet<string>): SemanticModel {
  if (!uncertain.size) return model;
  const unique = (entity: string, identity: string) => !uncertain.has(identityKey(entity, identity));
  return {
    elements: model.elements.filter(item => unique('element-declaration', item.declaration.identity)),
    elementKinds: model.elementKinds.filter(item => unique('element-kind', item.identity)),
    relationshipKinds: model.relationshipKinds.filter(item => unique('relationship-kind', item.identity)),
    views: model.views.filter(item => unique('authored-view', item.identity)),
    relationships: model.relationships.filter(item => unique('relationship', relationshipIdentity(item))),
  };
}

function determinateOperations(delta: SemanticDelta, diagnostics: ModelDiagnostic[], uncertain: ReadonlySet<string>): SemanticDelta {
  const unreadableHosts = new Set(diagnostics.flatMap(({ omittedOwner }) =>
    omittedOwner?.entity === 'element-declaration' && omittedOwner.identity ? [omittedOwner.identity] : []));
  const blocked = new Set(diagnostics.flatMap(item => {
    const { entity, identity } = item.omittedOwner ?? item[DIAGNOSTIC_UNIT] ?? item;
    return item.level === 'ERROR' && !item.declarationContextOnly && entity && identity ? [identityKey(entity, identity)] : [];
  }));
  if (!blocked.size && !uncertain.size && !unreadableHosts.size) return delta;
  return { entries: delta.entries.filter(entry => {
    const key = identityKey(entry.entity, entry.identity);
    if (blocked.has(key) || uncertain.has(key)) return false;
    // A rejected declaration does not prevent Section operations against an unambiguous Formal host.
    if (entry.entity !== 'section') return true;
    const host = entry.identity.split('#', 1)[0];
    return !unreadableHosts.has(host) && !uncertain.has(identityKey('element-declaration', host));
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
      if (readBack.hasUnscopedContent || !equalSemanticEntity('element-declaration', element, { ...element, sections: readBack.sections })) {
        const divergent = element.sections.find((section, index) => !equalSemanticEntity('section', section, readBack.sections[index]));
        const identity = divergent && `${host}#${divergent.name}`;
        const readBackIds = new Set(readBack.sections.map(section => `${host}#${section.name}`));
        const edit = entries.find(entry => entry.entity === 'section' && entry.operation !== 'REMOVED' && entry.identity === identity);
        const hidden = entries.find(entry => entry.entity === 'section' && entry.operation === 'ADDED' && !readBackIds.has(entry.identity));
        let source = edit ?? hidden;
        if (edit?.operation === 'MODIFIED' && hidden && divergent) {
          // If the Formal text already hides the addition, reverting this edit does not repair the boundary.
          const original = before.get(host)?.sections.find(section => section.name === divergent.name);
          if (original) {
            const sections = element.sections.map(section => section === divergent ? original : section);
            const restored = parseContract(`${serializeContract({ ...element, sections })}\n`);
            if (!restored.sections.some(section => `${host}#${section.name}` === hidden.identity)) source = hidden;
          }
        }
        diagnostics.push({
          level: 'ERROR', code: 'CONTRACT_ROUNDTRIP_MISMATCH',
          entity: source ? 'section' : 'element-declaration', identity: source?.identity ?? host, path: '',
          message: `Writing the Contract for "${host}" would change its Section or Acceptance Case boundaries. Close any open Markdown block before the next structure marker.`,
        });
        continue;
      }
    }
    let prose: string[] | undefined;
    const positions = new Map(element.sections.map((section, index) => [section.name, index]));
    for (const entry of entries) {
      if (entry.entity !== 'section' || entry.operation === 'REMOVED') continue;
      const name = entry.identity.slice(host.length + 1);
      const index = positions.get(name);
      if (index === undefined) continue;
      const section = element.sections[index];
      if (section !== entry.target
        && !(allowAlreadyApplied && equalSemanticEntity('section', section, entry.target))) continue;
      prose ??= extractContractProse(rendered);
      const text = prose[index] ?? '';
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

function targetIssueSources({ model: base, index }: ParsedModel, target: SemanticModel, delta: SemanticDelta, issues: ModelDiagnostic[]): Array<{
  issue: ModelDiagnostic; cause?: DeltaEntry; formalPath?: string;
}> {
  const before = new Map(base.elements.map(({ declaration }) => [declaration.identity, declaration]));
  const after = new Map(target.elements.map(({ declaration }) => [declaration.identity, declaration]));
  const oldRootKinds = new Set(base.elementKinds.filter(kind => kind.root === true).map(kind => kind.identity));
  const newRootKinds = new Set(target.elementKinds.filter(kind => kind.root === true).map(kind => kind.identity));
  const entries = new Map(delta.entries.map(entry => [identityKey(entry.entity, entry.identity), entry]));
  const kindCause = (identity: string) => {
    const original = before.get(identity);
    const current = after.get(identity);
    if (current && original?.kind === current.kind && original.parent === current.parent
      && oldRootKinds.has(current.kind) !== newRootKinds.has(current.kind)) {
      return entries.get(identityKey('element-kind', current.kind));
    }
  };
  return issues.flatMap(issue => {
    if (issue.code === 'DUPLICATE_KIND_IDENTITY' && issue.identity) {
      const additions = (['element-kind', 'relationship-kind'] as const).flatMap(type => {
        const entry = entries.get(identityKey(type, issue.identity!));
        return entry?.operation === 'ADDED' && currentValue(base, entry) === undefined ? [entry] : [];
      });
      if (additions.length) return additions.map(cause => ({ issue, cause }));
    }
    if (issue.code === 'MISSING_PARENT' || issue.code === 'INVALID_PROJECT_ROOT') {
      const current = issue.identity && after.get(issue.identity);
      const concernsRootEligibility = current && (current.parent === null) === (issue.code === 'MISSING_PARENT');
      return [{ issue, cause: concernsRootEligibility ? kindCause(current.identity) : undefined }];
    }
    if (issue.code !== 'MISSING_PROJECT_ROOT' && issue.code !== 'MULTIPLE_PROJECT_ROOTS') return [{ issue }];
    const missing = issue.code === 'MISSING_PROJECT_ROOT';
    const roots = missing ? before : after;
    const rootKinds = missing ? oldRootKinds : newRootKinds;
    const causes = new Set<DeltaEntry>();
    const inherited: string[] = [];
    for (const declaration of roots.values()) {
      if (declaration.parent !== null || !rootKinds.has(declaration.kind)) continue;
      const other = (missing ? after : before).get(declaration.identity);
      if (other?.parent === null && (missing ? newRootKinds : oldRootKinds).has(other.kind)) {
        inherited.push(declaration.identity);
        continue;
      }
      const cause = kindCause(declaration.identity) ?? entries.get(identityKey('element-declaration', declaration.identity));
      if (cause) causes.add(cause);
    }
    if (causes.size) return [...causes].map(cause => ({ issue: { ...issue, identity: cause.identity }, cause }));
    if (inherited.length) return inherited.map(identity => ({
      issue: { ...issue, identity, entity: 'element-declaration' as const }, formalPath: index.moduleOf('element-declaration', identity)?.path,
    }));
    return [{ issue }];
  });
}

function declaredOperations(delta: SemanticDelta): Array<{ entity: string; identity: string; operation: DiffOperation }> {
  return delta.entries.map(entry => ({ entity: entry.entity, identity: entry.identity, operation: entry.operation }));
}

/** Whether an absent Section (or any Section on the host) could belong to omitted input. */
function sectionUncertainty(base: ParsedModel, preview: SemanticModel, deltaIssues: readonly ModelDiagnostic[], deferred: DeltaEntry[]) {
  if (!deferred.length && !base.diagnostics.some(issue => issue.omittedOwner) && !deltaIssues.some(issue => issue.omittedOwner)) return () => false;
  const possibleHosts = new Set(deferred.filter(entry => entry.entity === 'element-declaration' && entry.operation === 'ADDED').map(entry => entry.identity));
  for (const model of [base.model, preview]) {
    for (const { declaration } of model.elements) possibleHosts.add(declaration.identity);
  }
  const omittedHosts = (issues: readonly ModelDiagnostic[]) => new Set(issues.flatMap(({ omittedOwner: owner }) =>
    owner && (!owner.entity || owner.entity === 'element-declaration') ? [owner.identity] : []));
  const formalHosts = omittedHosts(base.diagnostics);
  const deltaHosts = omittedHosts(deltaIssues);
  const deltaDeclarations = omittedHosts(deltaIssues.filter(issue => issue.omittedOwner && mayIntroduceIdentity(issue.omittedOwner)));
  const disputed = new Set(deferred.filter(entry => entry.entity === 'section' && entry.operation === 'ADDED').map(entry => entry.identity));
  const disputedHosts = new Set([...disputed].map(id => id.split('#', 1)[0]));
  return (host: string, title?: string) => {
    const omissions = possibleHosts.has(host) ? deltaHosts : deltaDeclarations;
    return (title === undefined ? disputedHosts.has(host) : disputed.has(`${host}#${title}`))
      || omissions.has(host) || omissions.has(undefined) || formalHosts.has(host)
      || (formalHosts.has(undefined) && !base.index.moduleOf('element-declaration', host));
  };
}

export interface CompiledDelta {
  base: ParsedModel;
  delta: SemanticDelta;
  sources: ParsedDelta['sources'];
  taskSectionLookup(): TaskSectionLookup;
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
  const uncertain = uncertainFormalIdentities(base, parsed.delta);
  const inputIssues = [...(options.deltaReadDiagnostics ?? []), ...parsed.diagnostics];
  const determinateDelta = determinateOperations(parsed.delta, inputIssues, uncertain);
  const applied = applySemanticDelta(base.model, determinateDelta);
  const applicationIssues = options.allowAlreadyApplied
    ? suppressApplied(base.model, determinateDelta, applied.diagnostics)
    : applied.diagnostics;
  let previewDelta = determinateDelta;
  let previewModel = applied.expected;
  let contractIssues = validateChangedContracts(base.model, previewModel, previewDelta, options.allowAlreadyApplied);
  const unwritableIssues: ModelDiagnostic[] = [];
  for (let unwritable = roundTripFailures(contractIssues); unwritable.length; unwritable = roundTripFailures(contractIssues)) {
    unwritableIssues.push(...unwritable);
    previewDelta = omitUnwritableEntries(previewDelta, unwritable);
    previewModel = applySemanticDelta(base.model, previewDelta).expected;
    contractIssues = validateChangedContracts(base.model, previewModel, previewDelta, options.allowAlreadyApplied);
  }
  const retained = new Set(previewDelta.entries);
  const mayOmitSection = sectionUncertainty(base, previewModel, inputIssues, parsed.delta.entries.filter(entry => !retained.has(entry)));
  const targetIssues = targetIssueSources(base, applied.expected, determinateDelta,
    validateSemanticModel(applied.expected, [...base.diagnostics, ...inputIssues], mayOmitSection));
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
    ...applicationIssues.map(item => toChangeDiagnostic(item, sourceOf(item))),
    ...targetIssues.map(({ issue, cause, formalPath }) => toChangeDiagnostic(issue, formalPath ? { path: formalPath, source: 'formal' }
      : cause ? locate(base.index, parsed.sources, issue, cause) : sourceOf(issue))),
    ...[...unwritableIssues, ...contractIssues].map(item => toChangeDiagnostic(item, sourceOf(item))),
  ];
  const valid = diagnostics.every(item => item.level !== 'ERROR');
  const formalFingerprint = semanticModelFingerprint(base.model);
  const changeFingerprint = fingerprint(parsed.delta.entries);
  const diff = createSemanticDiff(omitUncertainFormalUnits(base.model, uncertain), omitUncertainFormalUnits(previewModel, uncertain), {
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
    taskSectionLookup() {
      const sections = new Map<string, Set<string>>();
      for (const model of [base.model, previewModel]) {
        for (const { declaration, sections: declared } of model.elements) {
          let titles = sections.get(declaration.identity);
          if (!titles) sections.set(declaration.identity, titles = new Set());
          for (const { name } of declared) titles.add(name);
        }
      }
      return (host, title) => sections.get(host)?.has(title) || (mayOmitSection(host, title) ? undefined : false);
    },
    compiled: {
      title: await readChangeTitle(projectRoot, changeName),
      formalFingerprint,
      changeFingerprint,
      target: unwritableIssues.length > 0 || uncertain.size > 0 || base.diagnostics.some(item => item.omittedOwner) || inputIssues.some(item => item.level === 'ERROR') ? null : applied.expected,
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
