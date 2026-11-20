import { isDeepStrictEqual } from 'node:util';
import { compareUtf8Bytes } from '../candidate/canonical.js';
import { DELTA_SECTION_GUIDANCE } from '../validation/constants.js';
import { parseDeltaSpec } from '../parsers/section-blocks.js';
import { frontmatterKeys, normalizeLineEndings, splitFrontmatter } from './frontmatter.js';
import {
  malformedSectionHeader,
  normalizeProse,
  parseRelationshipContainer,
  parseSectionBlock,
  parseUnit,
  readEntity,
  readRelationship,
} from './parser.js';
import {
  IDENTITY_PATTERN,
  RESERVED_AUTHORED_VIEW_IDENTITY,
  relationshipIdentity,
  type AuthoredView,
  type DiagnosticEntity,
  type ElementDeclaration,
  type ElementKind,
  type EntityType,
  type ModelDiagnostic,
  type ModelElement,
  type Relationship,
  type RelationshipKind,
  type Section,
  type SemanticModel,
} from './types.js';

export type Operation = 'ADDED' | 'MODIFIED' | 'REMOVED';

export type DeltaEntityType = EntityType | 'section' | 'relationship';

export interface DeltaEntry {
  operation: Operation;
  entity: DeltaEntityType;
  /** section entries use `<element identity>#<title>` */
  identity: string;
  /** REMOVED carries no content */
  target?: unknown;
}

export interface SemanticDelta {
  entries: DeltaEntry[];
}

export interface ParsedDelta {
  delta: SemanticDelta;
  sources: Array<{ path: string; entities: Array<{ entity: DeltaEntityType; identity: string }>; navigationOnly?: true }>;
  diagnostics: ModelDiagnostic[];
}

export interface DeltaApplication {
  expected: SemanticModel;
  /** Storage-addressable identities affected by the delta; section entries resolve to their host Element. */
  touched: Set<string>;
  diagnostics: ModelDiagnostic[];
}

const OPERATIONS: readonly Operation[] = ['ADDED', 'MODIFIED', 'REMOVED'];

function error(code: string, file: string, message: string, identity?: string, entity?: DiagnosticEntity): ModelDiagnostic {
  return {
    level: 'ERROR',
    code,
    path: file,
    message,
    ...(identity ? { identity } : {}),
    ...(entity ? { entity } : {}),
  };
}

function readOperation(value: unknown): Operation | undefined {
  return OPERATIONS.includes(value as Operation) ? (value as Operation) : undefined;
}

function sectionEntry(operation: Operation, element: string, section: Section): DeltaEntry {
  return { operation, entity: 'section', identity: `${element}#${section.name}`, target: section };
}

type NavigationBaseline = ReadonlyMap<string, ElementDeclaration>;

const REMOVED_FIELDS = new Set(['operation', 'entity', 'identity']);

function checkRemovedContent(file: string, entity: EntityType, identity: string, data: Record<string, unknown>, body: string, diagnostics: ModelDiagnostic[]): void {
  if (Object.keys(data).some(key => !REMOVED_FIELDS.has(key)) || normalizeProse(body) !== '') {
    diagnostics.push(error('UNEXPECTED_REMOVED_CONTENT', file, 'A REMOVED entry may only declare its identity', identity, entity));
  }
}

function parseElementDeclaration(file: string, { data, body }: Extract<ReturnType<typeof splitFrontmatter>, { ok: true }>, entries: DeltaEntry[], diagnostics: ModelDiagnostic[], navigationBaseline?: NavigationBaseline): void {
  const outcome = parseUnit(file, data, '');
  if (Array.isArray(outcome)) {
    diagnostics.push(...outcome);
    return;
  }
  const identity = outcome.identity;
  const operation = readOperation(data.operation);
  diagnostics.push(...outcome.diagnostics.filter(diagnostic =>
    operation !== 'REMOVED' || diagnostic.code !== 'MISSING_ELEMENT_DEFINITION'
  ).map(diagnostic => ({ ...diagnostic, entity: outcome.entity })));
  if (data.operation !== undefined && operation === undefined) {
    diagnostics.push(error('INVALID_OPERATION', file, `Unknown operation: ${String(data.operation)}`, identity));
  }
  if (operation) {
    // An Element unit may also hold independent Section operations in its body.
    if (operation === 'REMOVED') checkRemovedContent(file, outcome.entity, identity, data, '', diagnostics);
    entries.push({
      operation,
      entity: 'element-declaration',
      identity,
      ...(operation === 'REMOVED' ? {} : { target: outcome.element!.declaration }),
    });
  }

  if (data.operation === undefined && navigationBaseline && normalizeProse(body) === ''
    && !isDeepStrictEqual(outcome.element?.declaration, navigationBaseline.get(identity))) {
    diagnostics.push(error('MISSING_OPERATION', file, 'An Element Delta without Section operations must declare an operation unless its declaration matches Formal', identity));
  }
}

/** Line-addressed syntax findings shared by notation validation and compilation. */
export function sectionNotationIssues(plan: ReturnType<typeof parseDeltaSpec>, file: string, bodyStartLine: number, identity = ''): ModelDiagnostic[] {
  const diagnostics: ModelDiagnostic[] = [];
  const fileLine = (line: number) => bodyStartLine + line - 1;
  for (const bodyLine of plan.malformedOperationLines) {
    const line = fileLine(bodyLine);
    diagnostics.push({ ...error('MALFORMED_SECTION_OPERATION_HEADER', file, `Expected a named ## Section operation header at line ${line}`, identity), line });
  }
  for (const line of plan.malformedSectionLines) {
    diagnostics.push(malformedSectionHeader(file, identity, fileLine(line)));
  }
  for (const bodyLine of plan.unscopedContentLines) {
    const line = fileLine(bodyLine);
    diagnostics.push({ ...error('UNSCOPED_SECTION_CONTENT', file, `Content at line ${line} is outside a Section operation`, identity), line });
  }
  for (const bodyLine of plan.removedContentLines) {
    const line = fileLine(bodyLine);
    diagnostics.push({ ...error('UNEXPECTED_REMOVED_CONTENT', file, `REMOVED Sections may only name a Section (line ${line})`, identity), line });
  }
  for (const { name, line } of plan.unscopedSections) {
    diagnostics.push({ ...error('MISSING_OPERATION', file, `Section "${name}" is outside an ADDED, MODIFIED or REMOVED Sections block. ${DELTA_SECTION_GUIDANCE}`, identity), line: fileLine(line) });
  }
  for (const { name, line } of plan.duplicateSections) {
    diagnostics.push({ ...error('DUPLICATE_OPERATION_BLOCK', file, `Repeated operation block: ## ${name}`, identity), line: fileLine(line) });
  }
  for (const { name, line } of plan.unsupportedSections) {
    diagnostics.push({ ...error('UNSUPPORTED_OPERATION', file,
      `## ${name} is unsupported. Use ADDED, MODIFIED or REMOVED Sections. For a rename, use REMOVED old Section plus ADDED new Section.`, identity), line: fileLine(line) });
  }
  for (const operation of ['added', 'modified', 'removed'] as const) {
    const line = plan.operationLines[operation];
    if (line && plan[operation].length === 0) {
      diagnostics.push({ ...error('EMPTY_OPERATION_BLOCK', file,
        `## ${operation.toUpperCase()} Sections contains no Section entries. ${DELTA_SECTION_GUIDANCE}`, identity), line: fileLine(line) });
    }
  }
  if (!Object.keys(plan.operationLines).length && !plan.unscopedSections.length && !plan.unsupportedSections.length) {
    diagnostics.push({ ...error('MISSING_OPERATION', file,
      `Section entries must appear under ## ADDED/MODIFIED/REMOVED Sections. ${DELTA_SECTION_GUIDANCE}`, identity), line: bodyStartLine });
  }
  return diagnostics;
}

function parseElementSections(file: string, identity: string, body: string, bodyStartLine: number, entries: DeltaEntry[], diagnostics: ModelDiagnostic[]): void {
  if (normalizeProse(body) === '') return;
  const plan = parseDeltaSpec(body);
  diagnostics.push(...sectionNotationIssues(plan, file, bodyStartLine, identity));
  const source = { file, identity, bodyStartLine, diagnostics };
  for (const block of plan.added) entries.push(sectionEntry('ADDED', identity, parseSectionBlock(block, source)));
  for (const block of plan.modified) entries.push(sectionEntry('MODIFIED', identity, parseSectionBlock(block, source)));
  for (const name of plan.removed) entries.push({ operation: 'REMOVED', entity: 'section', identity: `${identity}#${name}` });
}

function parseDeltaUnit(file: string, content: string, entries: DeltaEntry[], diagnostics: ModelDiagnostic[], navigationBaseline?: NavigationBaseline): void {
  const split = splitFrontmatter(content);
  if (!split.ok) {
    diagnostics.push({ ...error(split.code, file, split.message), omittedOwner: {} });
    return;
  }
  const entity = readEntity(split.data);
  const identity = split.data.identity;
  // A removal may not have an entity in the target model to validate.
  if (entity && typeof identity === 'string' && identity !== '' && !IDENTITY_PATTERN.test(identity)) {
    diagnostics.push(error('INVALID_IDENTITY', file, `Invalid ${entity} identity: ${JSON.stringify(identity)}`, identity, entity));
    return;
  }
  if (entity === 'authored-view' && identity === RESERVED_AUTHORED_VIEW_IDENTITY) {
    diagnostics.push(error('RESERVED_VIEW_IDENTITY', file, 'Authored View identity full-model is reserved for the default Full Model', identity, entity));
    return;
  }
  const start = diagnostics.length;
  parseFrontmatterEntry(file, split, entity, entries, diagnostics, navigationBaseline);
  if (entity === 'element-declaration' && split.data.operation === undefined) {
    for (const issue of diagnostics.slice(start)) issue.declarationContextOnly = true;
  }
  if (!entity || typeof identity !== 'string' || identity === '') {
    const omittedOwner = { entity, ...(typeof identity === 'string' && IDENTITY_PATTERN.test(identity) ? { identity } : {}) };
    for (const issue of diagnostics.slice(start)) issue.omittedOwner = omittedOwner;
    return;
  }
  // Section ownership depends on the unit type and identity, not on a valid Declaration edit.
  if (entity === 'element-declaration') {
    parseElementSections(file, identity, split.body, split.bodyStartLine, entries, diagnostics);
  }
}

function parseFrontmatterEntry(file: string, split: Extract<ReturnType<typeof splitFrontmatter>, { ok: true }>, entity: EntityType | undefined, entries: DeltaEntry[], diagnostics: ModelDiagnostic[], navigationBaseline?: NavigationBaseline): void {
  const identity = split.data.identity;
  if (entity && split.data.operation !== 'REMOVED') {
    const fields = frontmatterKeys(entity);
    const unknown = Object.keys(split.data).filter(key => key !== 'entity' && key !== 'operation' && !fields.includes(key));
    if (unknown.length) {
      diagnostics.push(error('UNSUPPORTED_DELTA_FIELD', file,
        `${entity} Delta has unsupported frontmatter fields: ${unknown.sort(compareUtf8Bytes).map(key => JSON.stringify(key)).join(', ')}`,
        typeof identity === 'string' ? identity : undefined, entity));
      return;
    }
  }
  if (entity === 'element-declaration') {
    const kind = split.data.kind;
    if (kind !== undefined && (typeof kind !== 'string' || !IDENTITY_PATTERN.test(kind))) {
      diagnostics.push(error('INVALID_ELEMENT_KIND', file, 'Element kind must be one Element Kind identity',
        typeof identity === 'string' ? identity : undefined, entity));
      return;
    }
    const parent = split.data.parent;
    if (typeof parent === 'string' && !IDENTITY_PATTERN.test(parent)) {
      diagnostics.push(error('INVALID_ELEMENT_PARENT', file, 'Element parent must be one Element identity or null',
        typeof identity === 'string' ? identity : undefined, entity));
      return;
    }
    parseElementDeclaration(file, split, entries, diagnostics, navigationBaseline);
    return;
  }

  const outcome = parseUnit(file, split.data, split.body, split.bodyStartLine);
  if (Array.isArray(outcome)) {
    diagnostics.push(...outcome);
    return;
  }
  const operation = readOperation(split.data.operation);
  if (!operation) {
    diagnostics.push(error(
      split.data.operation === undefined ? 'MISSING_OPERATION' : 'INVALID_OPERATION',
      file,
      `${outcome.entity} delta unit requires an operation`,
      outcome.identity,
    ));
    return;
  }
  if (operation === 'REMOVED') checkRemovedContent(file, outcome.entity, outcome.identity, split.data, split.body, diagnostics);
  else diagnostics.push(...outcome.diagnostics.map(diagnostic => ({ ...diagnostic, entity: outcome.entity })));
  const target = outcome.elementKind ?? outcome.relationshipKind ?? outcome.view;
  entries.push({
    operation,
    entity: outcome.entity,
    identity: outcome.identity,
    ...(operation === 'REMOVED' ? {} : { target }),
  });
}

function parseDeltaContainer(file: string, content: string, entries: DeltaEntry[], diagnostics: ModelDiagnostic[]): void {
  const container = parseRelationshipContainer(file, content);
  diagnostics.push(...container.diagnostics.map(issue => container.recognized ? issue : { ...issue, omittedOwner: {} }));
  if (!container.entries.length && !container.diagnostics.length) {
    diagnostics.push(error('EMPTY_OPERATION_BLOCK', file, 'Relationship Delta contains no relationship entries'));
  }
  for (const entry of container.entries) {
    const relationship = readRelationship(file, entry);
    if ('level' in relationship) {
      diagnostics.push(relationship);
      continue;
    }
    const invalid = Object.entries(relationship).find(([, identity]) => !IDENTITY_PATTERN.test(identity));
    if (invalid) {
      const [field, identity] = invalid;
      diagnostics.push(error('INVALID_IDENTITY', file, `Invalid relationship ${field} identity: ${JSON.stringify(identity)}`, identity, 'relationship'));
      continue;
    }
    const label = `${relationship.source} -[${relationship.kind}]-> ${relationship.target}`;
    if (entry.operation === 'MODIFIED') {
      diagnostics.push(error('RELATIONSHIP_MODIFIED_UNSUPPORTED', file,
        `Relationship MODIFIED is not supported; its identity is its entire content: ${label}`));
      continue;
    }
    const operation = readOperation(entry.operation);
    if (!operation) {
      diagnostics.push(error(
        entry.operation === undefined ? 'MISSING_OPERATION' : 'INVALID_OPERATION',
        file,
        `Relationship entry requires an operation: ${label}`,
      ));
      continue;
    }
    entries.push({
      operation,
      entity: 'relationship',
      identity: relationshipIdentity(relationship),
      ...(operation === 'REMOVED' ? {} : { target: relationship }),
    });
  }
}

interface DeltaUnit {
  key: string;
  path: string;
  entries: DeltaEntry[];
}

function detectConflicts(units: DeltaUnit[], diagnostics: ModelDiagnostic[]): void {
  const seen = new Map<string, { operation: Operation; path: string }>();
  for (const { path, entries } of units) {
    const reported = new Set<string>();
    for (const entry of entries) {
      const key = `${entry.entity}\u0000${entry.identity}`;
      const previous = seen.get(key);
      if (previous) {
        if (reported.has(key)) continue;
        reported.add(key);
        const firstSource = previous.path === path ? '' : `; first declared in ${JSON.stringify(previous.path)}`;
        diagnostics.push(error('CONFLICTING_OPERATIONS', path,
          `Conflicting ${previous.operation}/${entry.operation} operations on ${entry.entity} ${entry.identity}${firstSource}. Keep only one operation for this identity in the Change.`, entry.identity, entry.entity));
      } else {
        seen.set(key, { operation: entry.operation, path });
      }
    }
  }
}

export function parseSemanticDeltaFiles(files: ReadonlyMap<string, string>, navigationBaseline?: NavigationBaseline): ParsedDelta {
  const units: DeltaUnit[] = [];
  const sources: ParsedDelta['sources'] = [];
  const diagnostics: ModelDiagnostic[] = [];
  for (const [file, content] of [...files].sort(([left], [right]) => compareUtf8Bytes(left, right))) {
    const entries: DeltaEntry[] = [];
    if (normalizeLineEndings(content).startsWith('---\n')) parseDeltaUnit(file, content, entries, diagnostics, navigationBaseline);
    else parseDeltaContainer(file, content, entries, diagnostics);
    const first = entries[0];
    if (first) units.push({ key: `${first.entity}\u0000${first.identity}`, path: file, entries });
    const entities = entries.map(({ entity, identity }) => ({ entity, identity }));
    const navigationOnly = entities.length === 0;
    if (navigationOnly) {
      const unit = splitFrontmatter(content);
      if (unit.ok && unit.data.entity === 'element-declaration' && typeof unit.data.identity === 'string') {
        entities.push({ entity: 'element-declaration', identity: unit.data.identity });
      }
    }
    if (entities.length > 0) sources.push({ path: file, entities, ...(navigationOnly ? { navigationOnly: true } : {}) });
  }
  // Preserve the author's order within each unit, but derive cross-unit order from identity, not path.
  units.sort((left, right) => compareUtf8Bytes(left.key, right.key));
  detectConflicts(units, diagnostics);
  return { delta: { entries: units.flatMap(unit => unit.entries) }, sources, diagnostics };
}

interface ApplyState {
  elements: Map<string, ModelElement>;
  elementKinds: Map<string, ElementKind>;
  relationshipKinds: Map<string, RelationshipKind>;
  relationships: Map<string, Relationship>;
  views: Map<string, AuthoredView>;
  /** element identities whose state entry is already an independent copy owned by this apply */
  ownedElements: Set<string>;
}

function cloneState(base: SemanticModel): ApplyState {
  return {
    elements: new Map(base.elements.map(item => [item.declaration.identity, item])),
    elementKinds: new Map(base.elementKinds.map(item => [item.identity, item])),
    relationshipKinds: new Map(base.relationshipKinds.map(item => [item.identity, item])),
    relationships: new Map(base.relationships.map(item => [relationshipIdentity(item), item])),
    views: new Map(base.views.map(item => [item.identity, item])),
    ownedElements: new Set(),
  };
}

/** Clones a host element plus its sections array on the first section write, so the base is never mutated. */
function ensureOwnedElement(state: ApplyState, host: string): ModelElement | undefined {
  const element = state.elements.get(host);
  if (!element) return undefined;
  if (state.ownedElements.has(host)) return element;
  const owned: ModelElement = {
    declaration: element.declaration,
    sections: [...element.sections],
  };
  state.elements.set(host, owned);
  state.ownedElements.add(host);
  return owned;
}

function applyEntry(state: ApplyState, entry: DeltaEntry, touched: Set<string>, diagnostics: ModelDiagnostic[]): void {
  if (entry.entity === 'section') {
    const [host, ...rest] = entry.identity.split('#');
    const name = rest.join('#');
    const element = state.elements.get(host);
    if (!element) {
      diagnostics.push(error(`${entry.operation}_IDENTITY_MISSING`, '', `Section host element does not exist: ${host}`, entry.identity, 'section'));
      return;
    }
    const index = element.sections.findIndex(item => item.name === name);
    if (index >= 0 && element.sections.some((item, position) => position > index && item.name === name)) {
      diagnostics.push(error('AMBIGUOUS_SECTION_IDENTITY', '', `Duplicate Formal Sections for ${entry.identity}`, entry.identity, 'section'));
      return;
    }
    const owned = ensureOwnedElement(state, host)!;
    if (entry.operation === 'ADDED') {
      if (index >= 0) {
        diagnostics.push(error('ADDED_IDENTITY_EXISTS', '', `ADDED Section already exists: ${entry.identity}. Use ## MODIFIED Sections to change it.`, entry.identity, 'section'));
        return;
      }
      owned.sections.push(entry.target as Section);
    } else if (index < 0) {
      diagnostics.push(error(`${entry.operation}_IDENTITY_MISSING`, '', `${entry.operation} Section does not exist: ${entry.identity}${entry.operation === 'MODIFIED' ? '. Use ## ADDED Sections to create it.' : '.'}`, entry.identity, 'section'));
      return;
    } else if (entry.operation === 'REMOVED') {
      owned.sections.splice(index, 1);
    } else {
      owned.sections[index] = entry.target as Section;
    }
    touched.add(host);
    return;
  }

  const collection: Map<string, unknown> = entry.entity === 'element-declaration' ? state.elements
    : entry.entity === 'element-kind' ? state.elementKinds
      : entry.entity === 'relationship-kind' ? state.relationshipKinds
        : entry.entity === 'authored-view' ? state.views
          : state.relationships;
  const exists = collection.has(entry.identity);

  if (entry.operation === 'ADDED' && exists) {
    diagnostics.push(error('ADDED_IDENTITY_EXISTS', '', `ADDED ${entry.entity} already exists: ${entry.identity}`, entry.identity, entry.entity));
    return;
  }
  if (entry.operation !== 'ADDED' && !exists) {
    diagnostics.push(error(`${entry.operation}_IDENTITY_MISSING`, '', `${entry.operation} ${entry.entity} does not exist: ${entry.identity}`, entry.identity, entry.entity));
    return;
  }

  if (entry.operation === 'REMOVED') collection.delete(entry.identity);
  else if (entry.entity === 'element-declaration') {
    const previous = state.elements.get(entry.identity);
    state.elements.set(entry.identity, {
      declaration: entry.target as ElementDeclaration,
      sections: previous?.sections ?? [],
    });
  } else collection.set(entry.identity, entry.target);
  touched.add(entry.identity);
}

export function applySemanticDelta(base: SemanticModel, delta: SemanticDelta): DeltaApplication {
  const state = cloneState(base);
  const touched = new Set<string>();
  const diagnostics: ModelDiagnostic[] = [];
  const sections: DeltaEntry[] = [];
  const removals: DeltaEntry[] = [];
  for (const entry of delta.entries) {
    if (entry.entity === 'section') sections.push(entry);
    else if (entry.entity === 'element-declaration' && entry.operation === 'REMOVED') removals.push(entry);
    else applyEntry(state, entry, touched, diagnostics);
  }
  // Add hosts before applying their Sections; retire hosts only after validating Section removals.
  const removedElements = new Set(removals.map(entry => entry.identity));
  for (const entry of sections) {
    const [host] = entry.identity.split('#', 1);
    if (entry.operation !== 'REMOVED' && removedElements.has(host)) {
      diagnostics.push(error('SECTION_HOST_REMOVED', '',
        `${entry.operation} Section ${entry.identity} cannot target removed Element ${host}`, entry.identity, 'section'));
    } else applyEntry(state, entry, touched, diagnostics);
  }
  for (const entry of removals) applyEntry(state, entry, touched, diagnostics);
  return {
    expected: {
      elementKinds: [...state.elementKinds.values()],
      relationshipKinds: [...state.relationshipKinds.values()],
      elements: [...state.elements.values()],
      relationships: [...state.relationships.values()],
      views: [...state.views.values()],
    },
    touched,
    diagnostics,
  };
}
