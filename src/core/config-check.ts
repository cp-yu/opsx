import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { minimumSupportedConfigVersion } from './config-migration.js';
import { loadChangeArtifactsDefinition } from './artifact-graph/definition.js';
import { CURRENT_CONFIG_VERSION, ProjectConfigSchema, interpretProjectConfig, parseProjectConfigYaml } from './project-config.js';
import { normalizeProjectConfig } from './config-projection.js';
import { configValue, fieldDefault, allowedConfigValues, PROJECT_CONFIG_FIELDS, IGNORED_PROJECT_CONFIG_PATHS } from './config-fields.js';
import { projectConfigPath } from './project-config-path.js';

export interface ConfigIssue { severity: 'error' | 'warning'; code: string; field: string; message: string; suggestion: string }

const legacyContainers: Record<string, z.ZodType> = {
  'git.archive': z.object({ commitMessage: z.object({ convention: z.unknown() }) }),
  'git.merge.commitMessage': z.object({ convention: z.unknown() }),
};

export function inspectConfigValues(raw: unknown, targetVersion = CURRENT_CONFIG_VERSION): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  const issue = (field: string, message: string, warning = false) => issues.push({ severity: warning ? 'warning' : 'error', code: warning ? 'IGNORED_CONFIG' : 'INVALID_CONFIG', field, message, suggestion: warning ? `Remove ${field}; it is ignored.` : `Check the spelling and supported value of ${field}; run xirang config.` });
  const ignoredAncestors = new WeakSet<object>();
  function ignored(value: unknown, field: string) {
    issue(field, `${field} is retired and ignored`, true);
    if (value === null || typeof value !== 'object' || ignoredAncestors.has(value)) return;
    // Repeated aliases on separate paths are reportable, but an alias back
    // to an ancestor must not cause unbounded traversal.
    ignoredAncestors.add(value);
    for (const [key, child] of Object.entries(value)) ignored(child, `${field}.${key}`);
    ignoredAncestors.delete(value);
  }
  function visit(value: unknown, schema: z.ZodType, prefix: string) {
    while (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) schema = schema.unwrap() as z.ZodType;
    if (schema instanceof z.ZodObject && value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value)) {
        const name = prefix ? `${prefix}.${key}` : key;
        if (IGNORED_PROJECT_CONFIG_PATHS.includes(name as typeof IGNORED_PROJECT_CONFIG_PATHS[number])) {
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

export function checkProjectConfig(projectRoot: string) {
  const { path: configPath, ignoredPaths } = projectConfigPath(projectRoot);
  const issues: ConfigIssue[] = [];
  let raw: unknown;
  let readable = false;
  try {
    const snapshot = parseProjectConfigYaml(fs.readFileSync(configPath, 'utf8'));
    raw = snapshot.raw;
    readable = true;
    for (const warning of snapshot.warnings) issues.push({
      severity: 'warning', code: 'CONFIG_WARNING', field: '', message: warning.message,
      suggestion: 'Check the YAML syntax and tags in the project configuration.',
    });
  } catch (error) {
    issues.push({ severity: 'error', code: 'CONFIG_UNREADABLE', field: '', message: `${configPath}: ${error instanceof Error ? error.message : String(error)}`, suggestion: 'Use setup for a new workspace; otherwise restore or repair the config yourself or ask an Agent. check does not write files.' });
  }
  if (readable) issues.push(...inspectConfigValues(raw));
  const parsed = readable && !!raw && typeof raw === 'object' && !Array.isArray(raw);
  const runtimeWarnings: string[] = [];
  const effective = parsed ? normalizeProjectConfig(interpretProjectConfig(raw, message => runtimeWarnings.push(message))) : undefined;
  const fields = PROJECT_CONFIG_FIELDS.filter(field => field.path !== 'docLanguage').map(field => {
    const value = configValue(effective, field.path);
    let source = configValue(raw, field.path) !== undefined ? 'explicit' : value !== undefined && fieldDefault(field.path) !== undefined ? 'default' : 'absent';
    if (field.path === 'proseLanguage' && configValue(raw, 'proseLanguage') === undefined && configValue(raw, 'docLanguage') !== undefined) source = 'docLanguage';
    if (issues.some(issue => issue.severity === 'error' && (issue.field === field.path || issue.field.startsWith(`${field.path}.`) || field.path.startsWith(`${issue.field}.`)))) source = value === undefined ? 'ignored' : 'fallback';
    return { ...field, allowedValues: allowedConfigValues(field.path), value, source, checkable: parsed };
  });
  for (const field of PROJECT_CONFIG_FIELDS.filter(field => field.reference)) {
    const value = configValue(effective, field.path);
    if (typeof value !== 'string') continue;
    const target = path.resolve(projectRoot, ...value.split('/'));
    try {
      fs.accessSync(target, fs.constants.R_OK);
      if (!fs.statSync(target).isFile()) throw new Error('not a readable file');
    } catch (error) {
      issues.push({ severity: 'error', code: 'CONFIG_REFERENCE_UNREADABLE', field: field.path, message: `${target}: ${error instanceof Error ? error.message : String(error)}`, suggestion: 'Correct the reference or provide the readable guidance/template file.' });
    }
  }
  const version = configValue(raw, 'configVersion');
  // Keep scalar metadata, never echo an unvalidated object graph into the report.
  const current = version === null || typeof version === 'number' || typeof version === 'string' || typeof version === 'boolean' ? version : undefined;
  return { path: configPath, ignoredPaths, version: { current, target: CURRENT_CONFIG_VERSION, retainedOperations: 10, minimumSupportedStart: minimumSupportedConfigVersion() }, effective, fields, runtimeWarnings, checkable: parsed, valid: !issues.some(issue => issue.severity === 'error'), issues };
}
