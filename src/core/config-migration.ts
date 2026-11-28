import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { isAlias, isMap, isScalar, parseDocument, Scalar, visit, type Document } from 'yaml';
import { CURRENT_CONFIG_VERSION, PROJECT_CONFIG_FUNCTIONAL_DEFAULTS } from './project-config.js';
import { inspectConfigValues } from './config-check.js';
import { projectConfigPath } from './project-config-path.js';
import { explicitYamlScalarKey } from './config-yaml-key.js';

export interface ConfigMigration {
  fromVersion: number;
  toVersion: number;
  migrate: (content: string) => { content: string; changes?: readonly string[] };
}

export const LEGACY_DECOMPOSITION = 'xirang-semantic-refinement.md';

// Add only real configuration changes; baseline 1 has no unversioned migration.
export const CONFIG_MIGRATIONS: readonly ConfigMigration[] = [{
  fromVersion: 1,
  toVersion: 2,
  migrate(content) {
    if (versionDocument(content).toJS().decomposition !== LEGACY_DECOMPOSITION) return { content };
    const next = PROJECT_CONFIG_FUNCTIONAL_DEFAULTS.decomposition;
    return {
      content: replaceEffectiveScalar(content, 'decomposition', next),
      changes: [`decomposition ${LEGACY_DECOMPOSITION} → ${next}`],
    };
  },
}];

export function minimumSupportedConfigVersion(
  target = CURRENT_CONFIG_VERSION,
  migrations = CONFIG_MIGRATIONS,
): number {
  return Math.min(target, ...migrations.map(step => step.fromVersion));
}

export function atomicWriteConfig(file: string, content: string): void {
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink()) throw new Error('config is a symbolic link; migrate its target manually');
  const temporary = path.join(path.dirname(file), `.config-${process.pid}-${randomBytes(6).toString('hex')}.tmp`);
  try {
    fs.writeFileSync(temporary, content, { flag: 'wx', mode: stat.mode });
    fs.renameSync(temporary, file);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

function versionDocument(content: string) {
  const document = parseDocument(content, { keepSourceTokens: true, logLevel: 'silent' });
  if (document.errors.length || !isMap(document.contents)) throw new Error('invalid-yaml: configuration must be a parseable YAML object');
  return document;
}

function explicitConfigPairs(document: Document, field: string) {
  if (!isMap(document.contents)) return [];
  return document.contents.items.filter(({ key }) => {
    const scalar = isAlias(key) ? key.resolve(document) : key;
    return isScalar(scalar) && explicitYamlScalarKey(key, scalar) === field;
  });
}

/** Change a version's significand without normalizing its sign, precision, base or exponent. */
function renderVersion(node: Scalar, value: number): string {
  const fallback = node.tag === 'tag:yaml.org,2002:float' ? `${value}.0` : String(value);
  if (!node.source || typeof node.value !== 'number' || node.value < 1) return fallback;
  const previous = BigInt(node.value);
  const resize = (digits: bigint) => {
    const scaled = digits * BigInt(value);
    return scaled % previous === 0n ? scaled / previous : undefined;
  };
  const replaceDigits = (original: string, digits: string) => {
    const width = original.replace(/[._]/g, '').length;
    const padded = digits.padStart(width, '0');
    let index = padded.length - width;
    return padded.slice(0, index) + original.replace(/[^._]/g, () => padded[index++]);
  };
  const radix = /^([+-]?0[xob])([\da-f_]+)$/i.exec(node.source);
  if (radix) {
    const base = node.format === 'HEX' ? 16 : node.format === 'OCT' ? 8 : 2;
    const digits = BigInt(value).toString(base);
    return radix[1] + replaceDigits(radix[2], /[A-F]/.test(radix[2]) ? digits.toUpperCase() : digits);
  }
  // A version can use YAML 1.1's sexagesimal syntax with zero higher components.
  const decimal = /^([+-]?(?:[0_]+:)*)([0-9_]*(?:\.[0-9_]*)?)([eE][+-]?\d+)?$/.exec(node.source);
  if (!decimal) return fallback;
  const digits = decimal[2].replace(/[._]/g, '');
  if (!digits) return fallback;
  const scaled = resize(BigInt(digits));
  return scaled === undefined ? fallback : decimal[1] + replaceDigits(decimal[2], scaled.toString()) + (decimal[3] ?? '');
}

/** Keep the token's style and layout while changing its decoded value. */
function renderScalarReplacement(node: Scalar, source: string, value: string | number): string {
  const text = typeof value === 'number' ? renderVersion(node, value) : value;
  if (node.type === Scalar.BLOCK_FOLDED || node.type === Scalar.BLOCK_LITERAL) {
    return source.replace(/(\r?\n[ \t]*)[^ \t\r\n][^\r\n]*/, (_, indent: string) => indent + text);
  }
  if (node.type === Scalar.QUOTE_SINGLE) return `'${text.replaceAll("'", "''")}'`;
  if (node.type === Scalar.QUOTE_DOUBLE) {
    // Escaped newlines and their indentation are not part of the decoded value.
    // Keep them in place, replacing only the fragments of the original value.
    const fragments = source.slice(1, -1).split(/(\\\r?\n[ \t]*)/);
    const chars = [...text];
    let last = fragments.length - 1;
    while (last > 0 && !fragments[last]) last -= 2;
    let offset = 0;
    return `"${fragments.map((part, index) => {
      if (index % 2 || !part) return part;
      // A numeric escape such as \x31 occupies one decoded column, not four.
      const tokens = part.match(/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|.)|./gu) ?? [];
      const end = index === last ? chars.length : offset + tokens.length;
      const replacement = chars.slice(offset, end).map((char, i) => {
        const hex = /^\\([xuU])([\da-fA-F]+)$/.exec(tokens[i] ?? '');
        if (!hex) return JSON.stringify(char).slice(1, -1);
        const code = char.codePointAt(0)!.toString(16).padStart(hex[2].length, '0');
        return `\\${hex[1]}${/[A-F]/.test(hex[2]) ? code.toUpperCase() : code}`;
      }).join('');
      offset = end;
      return replacement;
    }).join('')}"`;
  }
  return text;
}

/** Patch only the selected value and aliases that would otherwise change with it. */
function replaceEffectiveScalar(content: string, field: string, value: string | number): string {
  const document = versionDocument(content);
  const original = document.toJS();
  const pairs = explicitConfigPairs(document, field);
  const node = pairs.at(-1)?.value;
  if (pairs.length > 0 && typeof node === 'undefined') throw new Error(`Cannot identify the effective ${field} declaration`);
  const edits: { start: number; end: number; text: string }[] = [];
  if ((isScalar(node) || isAlias(node)) && node.range) {
    const [start, end] = node.range;
    const text = isScalar(node) ? renderScalarReplacement(node, content.slice(start, end), value) : String(value);
    edits.push({ start, end, text });
    if (isScalar(node) && node.anchor) visit(document, {
      Alias(_key, alias) {
        if (alias.range && alias.resolve(document) === node) {
          const [start, end] = alias.range;
          edits.push({ start, end, text: JSON.stringify(original[field]) });
        }
      },
    });
  } else if (node === undefined && Object.hasOwn(original, field) && isMap(document.contents) && document.contents.range) {
    // An inherited value needs an explicit override; don't edit the merge source.
    const [start] = document.contents.range;
    if (document.contents.flow) edits.push({ start: start + 1, end: start + 1, text: `${field}: ${value}, ` });
    else {
      // The AST range can start after properties of the first key. Insert before
      // the full key token, not between its explicit tag/anchor and its value.
      const map = document.contents.srcToken;
      if (map?.type !== 'block-map') throw new Error(`Cannot locate block mapping for ${field}`);
      const first = map.items[0]?.start.find(token => token.type === 'tag' || token.type === 'anchor' || token.type === 'explicit-key-ind');
      const offset = first?.offset ?? start;
      const indent = ' '.repeat(map.indent);
      const newline = content.includes('\r\n') ? '\r\n' : '\n';
      edits.push({ start: offset, end: offset, text: `${field}: ${value}${newline}${indent}` });
    }
  } else throw new Error(`Cannot migrate ${field} as a YAML scalar`);

  const result = edits.sort((a, b) => b.start - a.start).reduce(
    (source, { start, end, text }) => source.slice(0, start) + text + source.slice(end), content,
  );
  // The private projection can contain aliases back to its root. Updating
  // that object preserves their topology in the expected result.
  original[field] = value;
  if (!isDeepStrictEqual(versionDocument(result).toJS(), original)) {
    throw new Error(`Cannot migrate ${field} without changing other YAML values`);
  }
  return result;
}

export function migrateProjectConfigDefaults(projectRoot: string, options: {
  targetVersion?: number;
  migrations?: readonly ConfigMigration[];
  write?: (file: string, content: string) => void;
} = {}): { status: 'updated' | 'unchanged' | 'skipped'; path: string; reason?: string; changes?: string[] } {
  const { path: file } = projectConfigPath(projectRoot);
  const target = options.targetVersion ?? CURRENT_CONFIG_VERSION;
  const migrations = options.migrations ?? CONFIG_MIGRATIONS;
  try {
    const original = fs.readFileSync(file, 'utf8');
    const current = versionDocument(original).toJS().configVersion;
    if (typeof current !== 'number' || !Number.isInteger(current) || current < 1) throw new Error('invalid-version: configVersion must be an integer >= 1; no unversioned adaptation is performed');
    if (current > target) throw new Error(`newer-version: configVersion ${current} exceeds target ${target}; use a newer CLI, no downgrade`);
    if (migrations.length > 10) throw new Error('migration registry exceeds the 10-operation limit');
    const minimum = minimumSupportedConfigVersion(target, migrations);
    const chain: ConfigMigration[] = [];
    for (let version = current; version < target;) {
      const found = migrations.filter(step => step.fromVersion === version && step.toVersion === version + 1);
      if (found.length !== 1 || found[0].toVersion > target) throw new Error(`unsupported-chain: current ${current}, target ${target}, minimum supported start ${minimum}; use an older CLI for the earlier migrations, then update with the latest CLI`);
      chain.push(found[0]);
      version = found[0].toVersion;
    }
    if (!chain.length) return { status: 'unchanged', path: file };
    let content = original;
    const changes: string[] = [];
    for (const step of chain) {
      const migrated = step.migrate(content);
      content = replaceEffectiveScalar(migrated.content, 'configVersion', step.toVersion);
      changes.push(`configVersion ${step.fromVersion} → ${step.toVersion}`, ...(migrated.changes ?? []));
    }
    const final = versionDocument(content).toJS();
    const errors = inspectConfigValues(final, target).filter(issue => issue.severity === 'error');
    if (errors.length) throw new Error(`invalid-result: ${errors.map(issue => `${issue.field}: ${issue.message}`).join('; ')}`);
    (options.write ?? atomicWriteConfig)(file, content);
    return { status: 'updated', path: file, changes };
  } catch (error) {
    return { status: 'skipped', path: file, reason: error instanceof Error ? error.message : String(error) };
  }
}
