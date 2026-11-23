import { parse as parseYaml, parseDocument, isMap, stringify as stringifyYaml } from 'yaml';
import { validateChangeName } from '../../utils/change-utils.js';
import { renderScalar, splitFrontmatter } from '../model/frontmatter.js';
import { validateExplorationId, validateRecordSlug } from './paths.js';
import type { DesignRecordDocument, DesignRecordMetadata, DesignRecordPayload, RecordEntry, RecordStructure, RelevantSemanticModelBaseline } from './types.js';

const BASELINE_OPEN = '<!-- XIRANG:SEMANTIC_MODEL_BASELINE';
const BASELINE_CLOSE = '-->';
const IDENTITY = /^[A-Za-z0-9._-]+$/;

export class RecordDocumentError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
    this.name = 'RecordDocumentError';
  }
}

export function fail(code: string, message: string): never {
  throw new RecordDocumentError(code, message);
}

export function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('MALFORMED_DOCUMENT', `${label} must be a mapping`);
  return value as Record<string, unknown>;
}

export function exactKeys(value: Record<string, unknown>, allowed: readonly string[], label: string): void {
  const extras = Object.keys(value).filter(key => !allowed.includes(key));
  if (extras.length) fail('INVALID_PAYLOAD', `${label} contains unknown fields: ${extras.join(', ')}`);
}

function text(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) fail('INVALID_PAYLOAD', `${label} must be a non-empty string`);
  return value;
}

export function identity(value: unknown, label: string): string {
  const result = text(value, label);
  if (!IDENTITY.test(result)) fail('INVALID_PAYLOAD', `${label} has invalid identity syntax`);
  return result;
}

function unique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) fail('DUPLICATE_IDENTITY', `${label} contains duplicate identities`);
}

type StructureKey = keyof RecordStructure;

export const STRUCTURE_KEYS: readonly StructureKey[] = ['elements', 'relationships', 'elementKinds', 'relationshipKinds'];

/** Declared fields per structure type, in canonical order; identity fields first. */
export const STRUCTURE_FIELDS: Record<StructureKey, readonly string[]> = {
  elements: ['identity', 'kind', 'parent', 'title', 'definition'],
  relationships: ['source', 'kind', 'target'],
  elementKinds: ['identity', 'contract', 'contractFormat', 'root', 'parents', 'children'],
  relationshipKinds: ['identity', 'sourceKinds', 'targetKinds'],
};

export const STRUCTURE_KEY_FIELDS: Record<StructureKey, readonly string[]> = {
  elements: ['identity'], relationships: ['source', 'kind', 'target'], elementKinds: ['identity'], relationshipKinds: ['identity'],
};

function identityList(value: unknown, label: string): string[] {
  if (!Array.isArray(value)) fail('INVALID_PAYLOAD', `${label} must be an array`);
  const result = value.map(item => identity(item, label));
  unique(result, label);
  return result;
}

function structureField(type: StructureKey, field: string, value: unknown, label: string): unknown {
  switch (field) {
    case 'title': case 'definition': return text(value, label);
    case 'parent': return value === null ? null : identity(value, label);
    case 'contract':
      if (value !== 'required' && value !== 'optional') fail('INVALID_PAYLOAD', `${label} must be required or optional`);
      return value;
    case 'contractFormat':
      if (value !== 'business-specification') fail('INVALID_PAYLOAD', `${label} must be business-specification`);
      return value;
    case 'root':
      if (typeof value !== 'boolean') fail('INVALID_PAYLOAD', `${label} must be a boolean`);
      return value;
    case 'parents': case 'children': case 'sourceKinds': case 'targetKinds': return identityList(value, label);
    default: return identity(value, `${type}.${field}`);
  }
}

export function structureKey(type: StructureKey, item: Record<string, unknown>): string {
  return STRUCTURE_KEY_FIELDS[type].map(field => item[field]).join('\u0000');
}

export function normalizeStructureItem(type: StructureKey, raw: unknown, extraKeys: readonly string[] = []): Record<string, unknown> {
  const item = record(raw, type);
  exactKeys(item, [...STRUCTURE_FIELDS[type], 'removed', ...extraKeys], type);
  if ('removed' in item && item.removed !== true) fail('INVALID_PAYLOAD', `${type}.removed must be true when present`);
  const result: Record<string, unknown> = {};
  for (const field of STRUCTURE_FIELDS[type]) {
    const required = STRUCTURE_KEY_FIELDS[type].includes(field);
    if (!(field in item)) {
      if (required) fail('INVALID_PAYLOAD', `${type}.${field} is required`);
      continue;
    }
    result[field] = structureField(type, field, item[field], `${type}.${field}`);
  }
  if (item.removed === true) {
    const extra = Object.keys(result).filter(field => !STRUCTURE_KEY_FIELDS[type].includes(field));
    if (extra.length) fail('INVALID_PAYLOAD', `Removed ${type} must declare only its identity: ${extra.join(', ')}`);
    result.removed = true;
  }
  for (const key of extraKeys) if (key in item) result[key] = item[key];
  return result;
}

export function normalizeRecordStructure(value: unknown): RecordStructure {
  const data = value === undefined ? {} : record(value, 'structure');
  exactKeys(data, STRUCTURE_KEYS, 'structure');
  const result = {} as Record<StructureKey, Record<string, unknown>[]>;
  for (const type of STRUCTURE_KEYS) {
    const items = data[type] === undefined ? [] : data[type];
    if (!Array.isArray(items)) fail('INVALID_PAYLOAD', `structure.${type} must be an array`);
    result[type] = items.map(item => normalizeStructureItem(type, item));
    unique(result[type].map(item => structureKey(type, item)), `structure.${type}`);
  }
  return result as unknown as RecordStructure;
}

export function normalizeRecordPayload(value: unknown): DesignRecordPayload {
  const data = record(value, 'payload');
  if (data.schemaVersion !== 4) fail('UNSUPPORTED_RECORD_VERSION', 'Unsupported record format; only schemaVersion 4 design records are supported and older records are not migrated');
  exactKeys(data, ['schemaVersion', 'context', 'relatedIdentities', 'entries', 'structure'], 'payload');
  if (data.context !== 'build' && data.context !== 'change') fail('INVALID_PAYLOAD', 'context must be build or change');
  const relatedIdentities = data.relatedIdentities === undefined ? [] : identityList(data.relatedIdentities, 'relatedIdentities');
  const rawEntries = data.entries === undefined ? [] : data.entries;
  if (!Array.isArray(rawEntries)) fail('INVALID_PAYLOAD', 'entries must be an array');
  const entries = rawEntries.map<RecordEntry>(raw => {
    const entry = record(raw, 'entry');
    exactKeys(entry, ['identity', 'nature', 'decision', 'content'], 'entry');
    if (entry.nature !== 'normative' && entry.nature !== 'informative') fail('INVALID_PAYLOAD', 'nature must be normative or informative');
    if (entry.decision !== 'pending' && entry.decision !== 'accepted' && entry.decision !== 'excluded') fail('INVALID_PAYLOAD', 'decision must be pending, accepted or excluded');
    return { identity: identity(entry.identity, 'entry.identity'), nature: entry.nature, decision: entry.decision, content: text(entry.content, 'entry.content') };
  });
  unique(entries.map(item => item.identity), 'entries');
  const structure = normalizeRecordStructure(data.structure);
  if (!entries.length && STRUCTURE_KEYS.every(type => !structure[type].length)) fail('EMPTY_PAYLOAD', 'A design record must contain at least one entry or structure object');
  return { schemaVersion: 4, context: data.context, relatedIdentities, entries, structure };
}

export function parseRecordMetadata(data: Record<string, unknown>): DesignRecordMetadata {
  if (data.entity === 'change-structural-definition') fail('UNSUPPORTED_RECORD_VERSION', 'Legacy structural records are unsupported; explicit user handling is required');
  exactKeys(data, ['entity', 'explorationId', 'slug', 'change', 'semanticModelFingerprint'], 'metadata');
  if (data.entity !== 'confirmed-design-record') fail('INVALID_METADATA', 'entity must be confirmed-design-record');
  if (data.explorationId !== undefined) validateExplorationId(String(data.explorationId));
  if (data.slug !== undefined) validateRecordSlug(String(data.slug));
  if (typeof data.semanticModelFingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(data.semanticModelFingerprint)) fail('INVALID_METADATA', 'semanticModelFingerprint must be a SHA-256 digest');
  if (data.change !== undefined && (typeof data.change !== 'string' || data.change === 'archive' || !validateChangeName(data.change).valid)) fail('INVALID_METADATA', 'change must name an active Change');
  return { entity: 'confirmed-design-record', ...(data.change !== undefined ? { change: data.change } : {}), ...(data.explorationId ? { explorationId: String(data.explorationId) } : {}), ...(data.slug ? { slug: String(data.slug) } : {}), semanticModelFingerprint: data.semanticModelFingerprint };
}

function parseBaseline(value: unknown): RelevantSemanticModelBaseline {
  const data = record(value, 'baseline');
  exactKeys(data, ['modelState', 'objects'], 'baseline');
  if (data.modelState !== 'absent' && data.modelState !== 'present') fail('INVALID_BASELINE', 'modelState must be absent or present');
  const objects = record(data.objects, 'baseline.objects');
  if (data.modelState === 'absent' && Object.keys(objects).length) fail('INVALID_BASELINE', 'Absent model cannot contain baseline objects');
  return { modelState: data.modelState, objects };
}

export function parseDesignRecord(content: string): DesignRecordDocument {
  const frontmatter = splitFrontmatter(content);
  if (!frontmatter.ok) fail('MALFORMED_DOCUMENT', frontmatter.message);
  const metadata = parseRecordMetadata(frontmatter.data);
  const marker = `
${BASELINE_OPEN}
`;
  const markerIndex = frontmatter.body.indexOf(marker);
  if (markerIndex < 0 || !frontmatter.body.endsWith(`
${BASELINE_CLOSE}
`)) fail('MALFORMED_DOCUMENT', 'Missing Semantic Model baseline block');
  try {
    const payload = normalizeRecordPayload(parseYaml(frontmatter.body.slice(0, markerIndex)));
    const baseline = parseBaseline(parseYaml(frontmatter.body.slice(markerIndex + marker.length, -(`
${BASELINE_CLOSE}
`.length))));
    if (metadata.change && payload.context !== 'change') fail('INVALID_METADATA', 'Only Change records can be bound');
    if (payload.context === 'change' && baseline.modelState === 'absent') fail('INVALID_BASELINE', 'Change record requires a formal model');
    return { metadata, payload, baseline };
  } catch (error) {
    if (error instanceof RecordDocumentError) throw error;
    fail('MALFORMED_DOCUMENT', error instanceof Error ? error.message : 'Invalid YAML');
  }
}

const openingDelimiter = /^---(\r\n|\n|\r)/;
const closingDelimiter = /(?:\r\n|\n|\r)---[ \t]*(?=\r\n|\n|\r|$)/;

/** Read only routing frontmatter, without decoding or validating the Record body. */
export function parseRecordRouting(bytes: Buffer): DesignRecordMetadata {
  // latin1 keeps byte offsets, including around a damaged UTF-8 code unit.
  const raw = bytes.toString('latin1');
  const opening = openingDelimiter.exec(raw);
  if (!opening) fail('MALFORMED_DOCUMENT', 'Missing opening delimiter');
  const closing = closingDelimiter.exec(raw.slice(opening[0].length));
  if (!closing) fail('MALFORMED_DOCUMENT', 'Missing closing delimiter');
  const headerBytes = bytes.subarray(0, opening[0].length + closing.index + closing[0].length);
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(headerBytes); }
  catch { return fail('MALFORMED_DOCUMENT', 'Record header must be valid UTF-8'); }
  const header = splitFrontmatter(text);
  if (!header.ok) fail('MALFORMED_DOCUMENT', header.message);
  return parseRecordMetadata(header.data);
}

/** Add routing metadata without rewriting any other bytes in a validated Record. */
export function insertRecordBinding(content: string, change: string): string {
  const opening = openingDelimiter.exec(content);
  if (!opening) fail('MALFORMED_DOCUMENT', 'Missing opening delimiter');
  const start = opening[0].length;
  const rest = content.slice(start);
  const closing = closingDelimiter.exec(rest);
  if (!closing) fail('MALFORMED_DOCUMENT', 'Missing closing delimiter');
  // Normalize bare CR for YAML without changing the offsets into the original header.
  const header = rest.slice(0, closing.index).replace(/\r(?!\n)/g, '\n');
  const map = parseDocument(header, { keepSourceTokens: true }).contents;
  const token = isMap(map) ? map.srcToken : undefined;
  const field = `change: ${renderScalar(change)}`;
  if (token?.type === 'flow-collection') {
    const offset = start + token.start.offset + 1;
    return content.slice(0, offset) + field + ', ' + content.slice(offset);
  }
  if (token?.type === 'block-map') {
    const offset = start + token.offset;
    return content.slice(0, offset) + field + opening[1] + ' '.repeat(token.indent) + content.slice(offset);
  }
  return fail('MALFORMED_DOCUMENT', 'Cannot locate Record metadata mapping');
}

export function renderDesignRecord(document: DesignRecordDocument): string {
  const metadata = parseRecordMetadata(document.metadata as unknown as Record<string, unknown>);
  const payload = normalizeRecordPayload(document.payload);
  const baseline = parseBaseline(document.baseline);
  if (metadata.change && payload.context !== 'change') fail('INVALID_METADATA', 'Only Change records can be bound');
  if (payload.context === 'change' && baseline.modelState === 'absent') fail('INVALID_BASELINE', 'Change record requires a formal model');
  return [
    '---', `entity: ${metadata.entity}`,
    ...(metadata.explorationId ? [`explorationId: ${renderScalar(metadata.explorationId)}`] : []),
    ...(metadata.slug ? [`slug: ${renderScalar(metadata.slug)}`] : []),
    ...(metadata.change ? [`change: ${renderScalar(metadata.change)}`] : []),
    `semanticModelFingerprint: ${renderScalar(metadata.semanticModelFingerprint)}`, '---',
    stringifyYaml(payload, { lineWidth: 0 }).trimEnd(), BASELINE_OPEN,
    stringifyYaml(baseline, { lineWidth: 0 }).trimEnd(), BASELINE_CLOSE, '',
  ].join('\n');
}
