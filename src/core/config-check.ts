import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { isAlias, isMap, isPair, isScalar, isSeq, parseDocument, Scalar, type Document, type YAMLMap, type YAMLSeq } from 'yaml';
import { LEGACY_DECOMPOSITION, minimumSupportedConfigVersion } from './config-migration.js';
import { loadChangeArtifactsDefinition } from './artifact-graph/definition.js';
import { CURRENT_CONFIG_VERSION, ProjectConfigSchema, readProjectConfig, resolveDecompositionPath } from './project-config.js';
import { normalizeProjectConfig } from './config-projection.js';
import { configValue, fieldDefault, allowedConfigValues, PROJECT_CONFIG_FIELDS, IGNORED_PROJECT_CONFIG_PATHS } from './config-fields.js';
import { explicitYamlScalarKey } from './config-yaml-key.js';
import { projectConfigPath } from './project-config-path.js';

export interface ConfigIssue { severity: 'error' | 'warning'; code: string; field: string; message: string; suggestion: string }

const legacyContainers: Record<string, z.ZodType> = {
  'git.archive': z.object({ commitMessage: z.object({ convention: z.unknown() }) }),
  'git.merge.commitMessage': z.object({ convention: z.unknown() }),
};

export function inspectConfigValues(raw: unknown, targetVersion = CURRENT_CONFIG_VERSION): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const issue = (field: string, message: string, warning = false) => issues.push({ severity: warning ? 'warning' : 'error', code: warning ? 'IGNORED_CONFIG' : 'INVALID_CONFIG', field, message, suggestion: warning ? `Remove ${field}; it is ignored.` : `Check the spelling and supported value of ${field}; run xirang config.` });
  function visit(value: unknown, schema: z.ZodType, prefix: string) {
    while (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) schema = schema.unwrap() as z.ZodType;
    if (schema instanceof z.ZodObject && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value)) {
        const name = prefix ? `${prefix}.${key}` : key;
        if (IGNORED_PROJECT_CONFIG_PATHS.includes(name as typeof IGNORED_PROJECT_CONFIG_PATHS[number])) {
          const ignored = (entry: unknown, location: string) => {
            issue(location, `${location} is retired and ignored`, true);
            if (entry && typeof entry === 'object') for (const [childKey, childValue] of Object.entries(entry)) ignored(childValue, `${location}.${childKey}`);
          };
          ignored(child, name);
          continue;
        }
        if (Object.hasOwn(legacyContainers, name)) { visit(child, legacyContainers[name], name); continue; }
        if (!Object.hasOwn(schema.shape, key)) { issue(name, `Unknown field ${name}; possible spelling mistake`); continue; }
        visit(child, schema.shape[key], name);
      }
    } else {
      const result = schema.safeParse(value);
      if (!result.success) for (const error of result.error.issues) issue([prefix, ...error.path].filter(String).join('.'), error.message);
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { issue('', 'Configuration must be a YAML object'); return issues; }
  visit(raw, ProjectConfigSchema, '');
  const version = configValue(raw, 'configVersion');
  if (version === undefined) issue('configVersion', 'Missing migration version; do not guess or fill a version to bypass adaptation');
  else if (typeof version === 'number' && version > targetVersion) issue('configVersion', `Version ${version} requires a newer CLI (supported target ${targetVersion}); no downgrade is performed`);
  const context = configValue(raw, 'context');
  if (typeof context === 'string' && Buffer.byteLength(context, 'utf8') > 50 * 1024) issue('context', 'Context exceeds the 50KB limit; runtime ignores this field');
  const ids = loadChangeArtifactsDefinition().artifacts.map(item => item.id);
  const rules = configValue(raw, 'rules');
  if (rules && typeof rules === 'object' && !Array.isArray(rules)) for (const [id, values] of Object.entries(rules)) {
    if (!ids.includes(id)) issue(`rules.${id}`, `Unknown artifact rule; possible spelling mistake. Available: ${ids.join(', ')}`);
    if (Array.isArray(values)) values.forEach((value, index) => { if (typeof value === 'string' && !value.trim()) issue(`rules.${id}.${index}`, 'Rule must be a nonempty string; runtime ignores this item'); });
  }
  return issues;
}

/** Inspect only the requested key and its merge sources; other invalid values must not affect the diagnostic. */
function readDeterminateConfigValue(document: Document, field: string): unknown {
  const absent = Symbol('absent field');
  const resolve = (node: unknown) => isAlias(node) ? node.resolve(document) : node;
  const uncertainMergeKey = Symbol('possibly supplied by a merge');
  const plainMergeEnabled = document.schema.tags.some(tag => tag.tag === 'tag:yaml.org,2002:merge' && tag.default);
  const rejectedKeys = new Set(document.errors.filter(error => error.code === 'DUPLICATE_KEY').map(error => error.pos[0]));
  const isRejectedKey = (node: unknown) => (isScalar(node) || isAlias(node)) && node.range != null && rejectedKeys.has(node.range[0]);
  function rejectedGroup(mapping: YAMLMap) {
    // The parser can reject duplicates even when one scalar is quoted and is not a merge.
    const values = new Set(mapping.items.flatMap(({ key }) => isScalar(key) && isRejectedKey(key) ? [key.value] : []));
    return (key: unknown) => isScalar(key) ? values.has(key.value) : isRejectedKey(key);
  }
  const isMerge = (key: unknown) => isScalar(key) &&
    (typeof key.value === 'symbol' && key.value.description === '<<' ||
      plainMergeEnabled && key.value === '<<' && (!key.type || key.type === Scalar.PLAIN));
  const scalarValue = (node: unknown) => {
    const resolved = resolve(node);
    return isScalar(resolved) ? resolved.value : undefined;
  };
  const sources = (node: unknown) => {
    const merge = resolve(node);
    return isSeq(merge) ? merge.items : [merge];
  };

  // Conversion failure does not change a collection's JS representation.
  // Map/Set members stringify as objects, and arrays insert a comma between items.
  function sequenceKeyMatches(node: unknown, visited = new Set<unknown>()): boolean | undefined {
    const resolved = resolve(node);
    if (isScalar(resolved)) return String(resolved.value ?? '') === field;
    if (isMap(resolved) || isPair(resolved) || (isSeq(resolved) && resolved.tag === 'tag:yaml.org,2002:omap')) return false;
    if (!isSeq(resolved) || visited.has(resolved)) return undefined;
    if (resolved.items.length === 0) return field === '';
    if (resolved.items.length > 1) return field.includes(',') ? undefined : false;
    visited.add(resolved);
    return sequenceKeyMatches(resolved.items[0], visited);
  }

  // YAML converts each merge source to a JS Map before filling the root object.
  // Keep the insertion order and identities of keys that can become this property:
  // A sequence, binary Buffer and the string decomposition remain distinct until Object key coercion.
  // For an optional slot, track exact-key writes separately from the value
  // it keeps when the unknown key is independent of every known key.
  type MergeEntry = { value: unknown; aliases?: ReadonlyMap<unknown, unknown>; possibleMatch?: true };
  type ProjectedMap = Map<unknown, MergeEntry>;
  const agree = (left: unknown, right: unknown) => Object.is(left, right) ? left : undefined;
  const projected = new Map<YAMLMap, ProjectedMap | undefined>();
  function projectSet(mapping: YAMLMap, result: ProjectedMap): ProjectedMap | undefined {
    // Merge destructures each converted Set member as [key, value]. Keep the
    // actual conversion where possible, and the first entry for each exact key.
    function convert(source: YAMLMap) {
      const context: Parameters<YAMLMap['toJSON']>[1] = {
        doc: document, anchors: new Map(), keep: true, mapAsMap: true, mapKeyWarned: false, maxAliasCount: 100,
      };
      const converted: unknown = source.toJSON(null, context);
      if (!(converted instanceof Set)) return undefined;
      const collectionKeys = new Map([...context.anchors].flatMap(([node, { res }]) => isSeq(node) ? [[res, node] as const] : []));
      return Array.from(converted as Iterable<readonly [unknown, unknown]>, ([key, value]) =>
        ({ key, value, identity: collectionKeys.get(key) ?? key }));
    }
    const append = (identity: unknown, value: unknown, possibleMatch?: true) => {
      if (!result.has(identity)) result.set(identity, { value, possibleMatch });
    };
    const addConverted = (entries: NonNullable<ReturnType<typeof convert>>) => {
      for (const { key, value, identity } of entries) if (String(key) === field) append(identity, value);
    };
    try {
      const entries = convert(mapping);
      if (!entries) return undefined;
      addConverted(entries);
      return result;
    } catch {
      result.clear();
    }

    // A bad value or tuple tail must not obscure a known key. Retry each
    // member independently, then inspect only the extracted pair if necessary.
    const single = mapping.clone();
    if (!isMap(single)) return undefined;
    // Each unresolved anchor stands for one key within this source. Unlike
    // ordinary map writes, the merge consumes only the first value for it.
    const unresolvedKeys = new Set<string>();
    for (const item of mapping.items) {
      single.items = [item];
      try {
        const entries = convert(single);
        if (!entries) return undefined;
        addConverted(entries);
      } catch {
        const member = resolve(item.key);
        if (isMerge(item.key) || !isSeq(member) || member.tag === 'tag:yaml.org,2002:omap') {
          result.set(Symbol(), { value: undefined, aliases: new Map() });
          continue;
        }
        const [key, value] = member.items;
        const resolved = resolve(key);
        const assigned = scalarValue(value);
        if (isScalar(resolved)) {
          if (String(resolved.value) === field) append(resolved.value, assigned);
        } else if (isSeq(resolved)) {
          const matches = mergedSequenceMatches(resolved);
          if (matches !== false) append(resolved, assigned, matches === undefined ? true : undefined);
        } else if (isAlias(key) && !resolved && !unresolvedKeys.has(key.source)) {
          unresolvedKeys.add(key.source);
          result.set(Symbol(), { value: assigned, aliases: new Map() });
        }
      }
    }
    return result;
  }
  function mergedSequenceMatches(node: YAMLSeq) {
    try { return String(node.toJS(document, { mapAsMap: true })) === field; }
    catch { return sequenceKeyMatches(node); }
  }
  function projectMergeSource(node: unknown): ProjectedMap | undefined {
    const mapping = resolve(node);
    if (!isMap(mapping)) return undefined;
    if (projected.has(mapping)) return projected.get(mapping);
    projected.set(mapping, undefined); // Break alias cycles without treating them as absent.
    const result: ProjectedMap = new Map();
    if (mapping.tag === 'tag:yaml.org,2002:set') {
      const entries = projectSet(mapping, result);
      projected.set(mapping, entries);
      return entries;
    }
    const rejected = rejectedGroup(mapping);
    const unresolvedKeys = new Map<string, { slot: symbol; value: unknown }>();
    for (const { key, value } of mapping.items) {
      if (!isAlias(key) || resolve(key)) continue;
      const slot = unresolvedKeys.get(key.source)?.slot ?? Symbol();
      unresolvedKeys.set(key.source, { slot, value: scalarValue(value) });
    }
    const possibleWrite = (key: unknown, entry: MergeEntry, value: unknown) => {
      const aliases = entry.aliases && new Map([...entry.aliases].map(([known, before]) => [known, agree(before, value)]));
      result.set(key, { ...entry, value: agree(entry.value, value), aliases });
    };
    const writeKnown = (key: unknown, value: unknown, possibleMatch?: true) => {
      // A prior unknown key might already occupy this key's position in the Map.
      for (const [prior, entry] of result) {
        if (prior === key) break;
        if (entry.aliases) result.set(prior, { ...entry, aliases: new Map(entry.aliases).set(key, value) });
      }
      result.set(key, { value, possibleMatch });
    };
    for (const { key, value } of mapping.items) {
      if (isMerge(key)) {
        for (const source of rejected(key) ? [undefined] : sources(value)) {
          const inherited = projectMergeSource(source);
          if (!inherited) result.set(uncertainMergeKey, { value: undefined, aliases: new Map() });
          else for (const [inheritedKey, entry] of inherited) {
            const previous = result.get(inheritedKey);
            if (!previous) result.set(inheritedKey, entry);
            else if (entry.aliases && entry !== previous) {
              for (const candidate of [entry.value, ...entry.aliases.values()]) {
                possibleWrite(inheritedKey, result.get(inheritedKey)!, candidate);
              }
            }
          }
        }
        continue;
      }
      const resolved = resolve(key);
      if (key === null || isMap(resolved)) continue;
      const assigned = scalarValue(value);
      if (isScalar(resolved)) {
        if (String(resolved.value) === field) writeKnown(resolved.value, rejected(key) ? undefined : assigned);
      } else if (isSeq(resolved)) {
        const matches = mergedSequenceMatches(resolved);
        // Its string form may be unknown, but its Map identity is not.
        if (matches !== false) writeKnown(resolved, assigned, matches === undefined ? true : undefined);
      } else {
        // Repeated writes via the same unresolved alias keep the first slot
        // and the last value. Earlier values of that slot cannot be observed
        // outside this source, even if it collides with a known key.
        const pending = isAlias(key) ? unresolvedKeys.get(key.source) : undefined;
        const slot = pending?.slot ?? Symbol();
        const candidate = pending ? pending.value : assigned;
        for (const [prior, entry] of result) {
          if (prior !== slot) possibleWrite(prior, entry, candidate);
        }
        result.set(slot, { value: candidate, aliases: new Map() });
      }
    }
    projected.set(mapping, result);
    return result;
  }

  const root = document.contents;
  if (!isMap(root)) return undefined;
  const rejected = rejectedGroup(root);
  let explicit: unknown = absent;
  let rejectedExplicit = false;
  const possibleOverrides = new Map<string | symbol, unknown>();
  const merges = [];
  for (const { key, value } of root.items) {
    if (isMerge(key)) { merges.push({ key, value }); continue; }
    const resolved = resolve(key);
    // Collection keys at the root keep YAML flow delimiters, unlike merged Map keys.
    if (key === null || isMap(resolved) || isSeq(resolved)) continue;
    if (!isScalar(resolved)) possibleOverrides.set(isAlias(key) ? key.source : Symbol(), scalarValue(value));
    else if (explicitYamlScalarKey(key, resolved) === field) {
      rejectedExplicit ||= rejected(key);
      explicit = scalarValue(value);
      possibleOverrides.clear(); // A known explicit assignment supersedes earlier root writes.
    }
  }
  // An unknown root key may or may not be this field. It cannot disprove
  // an independently established value if its possible write is identical.
  const whenUnchanged = (value: unknown) =>
    [...possibleOverrides.values()].every(candidate => Object.is(candidate, value)) ? value : undefined;
  if (rejectedExplicit) return undefined;
  if (explicit !== absent) return whenUnchanged(explicit);
  if (merges.some(({ key }) => rejected(key))) return undefined;
  let merged: unknown = absent;
  for (const { value } of merges) for (const source of sources(value)) {
    const inherited = projectMergeSource(source);
    if (!inherited) return undefined;
    for (const { value: candidate, aliases, possibleMatch } of inherited.values()) {
      // The first definite slot guarantees presence. Any earlier optional
      // slot may claim the root property instead and must agree with it.
      merged = merged === absent ? candidate : agree(merged, candidate);
      if (!aliases && !possibleMatch) return whenUnchanged(merged);
      for (const value of aliases?.values() ?? []) merged = agree(merged, value);
    }
  }
  return undefined;
}

export function checkProjectConfig(projectRoot: string) {
  const { path: configPath, ignoredPaths } = projectConfigPath(projectRoot);
  const issues: ConfigIssue[] = [];
  let raw: unknown;
  let parsed = false;
  let document: Document | undefined;
  let declaredLegacyDecomposition: string | undefined;
  try {
    document = parseDocument(fs.readFileSync(configPath, 'utf8'));
    if (document.errors.length) throw new Error(document.errors.map(error => error.message).join('; '));
    raw = document.toJS();
    parsed = !!raw && typeof raw === 'object' && !Array.isArray(raw);
    issues.push(...inspectConfigValues(raw));
  } catch (error) {
    // For a damaged document, report only references recoverable without guessing.
    if (document && readDeterminateConfigValue(document, 'decomposition') === LEGACY_DECOMPOSITION) {
      declaredLegacyDecomposition = resolveDecompositionPath(LEGACY_DECOMPOSITION);
    }
    issues.push({ severity: 'error', code: 'CONFIG_UNREADABLE', field: '', message: `${configPath}: ${error instanceof Error ? error.message : String(error)}`, suggestion: 'Use setup for a new workspace; otherwise restore or repair the config yourself or ask an Agent. check does not write files.' });
  }
  const runtimeWarnings: string[] = [];
  const effective = parsed ? normalizeProjectConfig(readProjectConfig(projectRoot, message => runtimeWarnings.push(message))) : undefined;
  const fields = PROJECT_CONFIG_FIELDS.filter(field => field.path !== 'docLanguage').map(field => {
    const value = configValue(effective, field.path);
    let source = configValue(raw, field.path) !== undefined ? 'explicit' : value !== undefined && fieldDefault(field.path) !== undefined ? 'default' : 'absent';
    if (field.path === 'proseLanguage' && configValue(raw, 'proseLanguage') === undefined && configValue(raw, 'docLanguage') !== undefined) source = 'docLanguage';
    if (issues.some(issue => issue.severity === 'error' && (issue.field === field.path || issue.field.startsWith(`${field.path}.`) || field.path.startsWith(`${issue.field}.`)))) source = value === undefined ? 'ignored' : 'fallback';
    return { ...field, allowedValues: allowedConfigValues(field.path), value, source, checkable: parsed };
  });
  for (const field of PROJECT_CONFIG_FIELDS.filter(field => field.reference)) {
    const value = effective ? configValue(effective, field.path) : field.path === 'decomposition' ? declaredLegacyDecomposition : undefined;
    if (typeof value !== 'string') continue;
    const target = path.resolve(projectRoot, ...value.split('/'));
    try {
      fs.accessSync(target, fs.constants.R_OK);
      if (!fs.statSync(target).isFile()) throw new Error('not a readable file');
    } catch (error) {
      issues.push({ severity: 'error', code: 'CONFIG_REFERENCE_UNREADABLE', field: field.path, message: `${target}: ${error instanceof Error ? error.message : String(error)}`, suggestion: 'Correct the reference or provide the readable guidance/template file.' });
    }
  }
  return { path: configPath, ignoredPaths, version: { current: configValue(raw, 'configVersion'), target: CURRENT_CONFIG_VERSION, retainedOperations: 10, minimumSupportedStart: minimumSupportedConfigVersion() }, effective, fields, runtimeWarnings, checkable: parsed, valid: !issues.some(issue => issue.severity === 'error'), issues };
}
