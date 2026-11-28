import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { runCLI } from '../helpers/run-cli.js';
import { Command } from 'commander';
import { parse, stringify } from 'yaml';

describe('config command integration', () => {
  // These tests use real file system operations with XDG_CONFIG_HOME override
  let tempDir: string;
  let originalEnv: NodeJS.ProcessEnv;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Create unique temp directory for each test
    tempDir = path.join(os.tmpdir(), `xirang-config-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fs.mkdirSync(tempDir, { recursive: true });

    // Save original env and set XDG_CONFIG_HOME
    originalEnv = { ...process.env };
    process.env.XDG_CONFIG_HOME = tempDir;

    // Spy on console.error
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore original env
    process.env = originalEnv;

    // Clean up temp directory
    fs.rmSync(tempDir, { recursive: true, force: true });

    // Restore spies
    consoleErrorSpy.mockRestore();

    // Reset module cache to pick up new XDG_CONFIG_HOME
    vi.resetModules();
  });

  it.each([
    ['retired optimization', JSON.stringify({ optimization: { enabled: false, directionLimit: 4 } }), 'optimization is retired'],
    ['obsolete fields', JSON.stringify({ profile: 'expanded', workflows: [], delivery: 'skills' }), 'obsolete config fields'],
    ['malformed JSON', '{ invalid }', 'Invalid JSON'],
  ])('keeps requested config data separate from JSON diagnostics for %s', async (_name, source, warning) => {
    fs.mkdirSync(path.join(tempDir, 'xirang'), { recursive: true });
    const file = path.join(tempDir, 'xirang', 'config.json');
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'list', '--json']);
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toHaveProperty('featureFlags');
    const diagnostics = result.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(diagnostics).toContainEqual(expect.objectContaining({ message: expect.stringContaining(warning) }));
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('documents project configuration without creating a workspace', async () => {
    const result = await runCLI(['config'], { cwd: tempDir });
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('configVersion');
    expect(result.stdout).toContain('architecture.outline.definitionDepth');
    expect(result.stdout).toContain('config check');
    expect(fs.existsSync(path.join(tempDir, '.xirang'))).toBe(false);
  });

  it('selects isolated stage rules and diagnoses invalid stages without losing valid content', async () => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(path.join(dir, 'references', 'model'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'references', 'model', 'decomposition.md'), 'Guidance');
    const source = stringify({ configVersion: 1, schema: 'semantic-model', stageRules: {
      explore: ['One question\nKeep <content>'], apply: ['Scope', 123, ''], snack: [], optimizer: ['Unsupported'],
    }, rules: { design: ['Artifact rule'] } });
    fs.writeFileSync(path.join(dir, 'config.yaml'), source);
    const selected = await runCLI(['config', 'project', '--select', 'stageRules.explore', '--json'], { cwd: tempDir });
    expect(selected.exitCode).toBe(0);
    expect(JSON.parse(selected.stdout)).toEqual({ stageRules: { explore: ['One question\nKeep <content>'] } });
    const warnings = selected.stderr.trim().split('\n').map(line => JSON.parse(line));
    for (const field of ["stageRules stage 'optimizer'", 'stageRules.apply']) {
      expect(warnings).toContainEqual(expect.objectContaining({ code: 'CONFIG_WARNING', message: expect.stringContaining(field) }));
    }

    const combined = await runCLI(['config', 'project', '--artifact', 'design', '--select', 'stageRules.apply', '--select', 'rules', '--json'], { cwd: tempDir });
    expect(JSON.parse(combined.stdout)).toEqual({ stageRules: { apply: ['Scope'] }, rules: { design: ['Artifact rule'] } });
    const empty = await runCLI(['config', 'project', '--select', 'stageRules.snack', '--json'], { cwd: tempDir });
    expect(JSON.parse(empty.stdout)).toEqual({ stageRules: { snack: [] } });
    const bad = await runCLI(['config', 'project', '--select', 'stageRules.optimizer', '--json'], { cwd: tempDir });
    expect(bad.exitCode).not.toBe(0);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    expect(JSON.parse(checked.stdout).effective.stageRules).toEqual({ explore: ['One question\nKeep <content>'], apply: ['Scope'], snack: [] });
    const fields = checked.stderr.trim().split('\n').map(line => JSON.parse(line).field);
    expect(fields).toEqual(expect.arrayContaining(['stageRules.optimizer', 'stageRules.apply.1', 'stageRules.apply.2']));
    expect(fs.readFileSync(path.join(dir, 'config.yaml'), 'utf8')).toBe(source);
  });

  it.each([
    ['scalar container', 'invalid', undefined, 'stageRules'],
    ['null container', null, undefined, 'stageRules'],
    ['array container', ['invalid'], undefined, 'stageRules'],
    ['non-array stage', { explore: 'invalid', apply: ['  Preserve <content>\nsecond line  '], snack: [] },
      { apply: ['  Preserve <content>\nsecond line  '], snack: [] }, 'stageRules.explore'],
  ])('warns on %s during ordinary project reads and preserves valid siblings', async (_name, stageRules, expected, field) => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(dir);
    const file = path.join(dir, 'config.yaml');
    const source = stringify({ configVersion: 1, schema: 'semantic-model', context: 'Shared context', stageRules,
      rules: { design: ['Artifact rule'] } });
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'project', '--select', 'stageRules', '--select', 'context', '--select', 'rules', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ ...(expected === undefined ? {} : { stageRules: expected }), context: 'Shared context', rules: { design: ['Artifact rule'] } });
    const diagnostics = result.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(diagnostics).toContainEqual(expect.objectContaining({ code: 'CONFIG_WARNING', message: expect.stringContaining(field as string) }));
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('aggregates strict project errors without changing either config file', async () => {
    // macOS getcwd resolves /var → /private/var; compare against the real path the CLI reports.
    const dir = path.join(fs.realpathSync(tempDir), '.xirang');
    fs.mkdirSync(dir);
    const source = 'configVersion: 1\nschema: semantic-model\napply:\n  defaultIsolaton: branch\nrules:\n  unknown: [Rule]\n';
    fs.writeFileSync(path.join(dir, 'config.yaml'), source);
    fs.writeFileSync(path.join(dir, 'config.yml'), 'ignored: true\n');
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.path).toBe(path.join(dir, 'config.yaml'));
    expect(report.ignoredPaths).toEqual([path.join(dir, 'config.yml')]);
    const errors = result.stderr.split('\n').filter(Boolean).map(line => JSON.parse(line));
    expect(errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'apply.defaultIsolaton', severity: 'error' }),
      expect.objectContaining({ field: 'rules.unknown', severity: 'error' }),
    ]));
    expect(fs.readFileSync(path.join(dir, 'config.yaml'), 'utf8')).toBe(source);
    expect(fs.readFileSync(path.join(dir, 'config.yml'), 'utf8')).toBe('ignored: true\n');
  });

  it('reports ignored inputs as warnings and keeps effective rule contents and sources', async () => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(path.join(dir, 'references', 'model'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'references', 'model', 'decomposition.md'), 'Guidance');
    const source = stringify({ configVersion: 1, schema: 'semantic-model', context: 'URL <x> & "quoted"\nline', optimization: { enabled: false }, rules: { 'semantic-delta': ['A < B\nsecond line'], proposal: ['Other'] } });
    const file = path.join(dir, 'config.yaml');
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.effective).not.toHaveProperty('optimization');
    expect(report.effective.context).toBe('URL <x> & "quoted"\nline');
    expect(report.fields).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'context', source: 'explicit' }),
      expect.objectContaining({ path: 'apply.defaultIsolation', source: 'default', value: 'ask' }),
    ]));
    expect(result.stderr.split('\n').filter(Boolean).map(line => JSON.parse(line))).toContainEqual(expect.objectContaining({ field: 'optimization.enabled', severity: 'warning' }));
    const selected = await runCLI(['config', 'project', '--artifact', 'semantic-delta', '--select', 'rules', '--json'], { cwd: tempDir });
    expect(JSON.parse(selected.stdout)).toEqual({ rules: { 'semantic-delta': ['A < B\nsecond line'] } });
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it.each([
    ['missing', undefined, 'CONFIG_UNREADABLE'],
    ['malformed', 'configVersion: [', 'CONFIG_UNREADABLE'],
    ['non-object', '[]', 'INVALID_CONFIG'],
    ['missing version', 'schema: semantic-model\n', 'INVALID_CONFIG'],
    ['newer version', 'configVersion: 3\n', 'INVALID_CONFIG'],
    ['bad values and reference', 'configVersion: 1\narchitecture: { outline: { definitionDepth: -1 } }\ndecomposition: missing.md\n', 'INVALID_CONFIG'],
  ])('reports %s configuration without creating or repairing files', async (_name, source, code) => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(dir);
    const file = path.join(dir, 'config.yaml');
    if (source !== undefined) fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report.valid).toBe(false);
    const errors = result.stderr.split('\n').filter(Boolean).map(line => JSON.parse(line));
    expect(errors).toContainEqual(expect.objectContaining({ code, severity: 'error' }));
    if (source === undefined) expect(fs.existsSync(file)).toBe(false);
    else expect(fs.readFileSync(file, 'utf8')).toBe(source);
    if (_name === 'bad values and reference') {
      expect(errors).toContainEqual(expect.objectContaining({ field: 'decomposition', code: 'CONFIG_REFERENCE_UNREADABLE' }));
      expect(report.fields).toContainEqual(expect.objectContaining({ path: 'architecture.outline.definitionDepth', source: 'fallback', value: 2 }));
    }
  });

  it.each([
    ['syntax error beside an explicit old reference', 'configVersion: 1\ndecomposition: xirang-semantic-refinement.md\ncontext: [\n'],
    ['conversion error beside an aliased old reference', 'configVersion: 1\nold: &old xirang-semantic-refinement.md\ndecomposition: *old\ncontext: *missing\n'],
    ['conversion error beside a merged old reference', '%YAML 1.1\n---\nconfigVersion: 1\n<<: {decomposition: xirang-semantic-refinement.md}\ncontext: *missing\n'],
  ])('does not infer effective fields from damaged project YAML: %s', async (_name, source) => {
    const file = path.join(tempDir, '.xirang', 'config.yaml');
    fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(1);
    const report = JSON.parse(result.stdout);
    expect(report).toMatchObject({ checkable: false, valid: false });
    expect(report).not.toHaveProperty('effective');
    expect(report.fields.find((field: { path: string }) => field.path === 'decomposition')).not.toHaveProperty('value');
    const issues = result.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues.map(issue => issue.code)).toEqual(['CONFIG_UNREADABLE']);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('checks actual references in readable configuration even when its version is invalid', async () => {
    const file = path.join(tempDir, '.xirang', 'config.yaml');
    const source = 'configVersion: "1"\ndecomposition: xirang-semantic-refinement.md\n';
    fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stdout)).toMatchObject({ checkable: true, valid: false });
    const issues = result.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues).toEqual([
      expect.objectContaining({ field: 'configVersion', code: 'INVALID_CONFIG' }),
      expect.objectContaining({ field: 'decomposition', code: 'CONFIG_REFERENCE_UNREADABLE' }),
    ]);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('keeps independent values and reference diagnostics when schema is an invalid mapping', async () => {
    const dir = path.join(tempDir, '.xirang');
    const source = 'configVersion: "1"\nschema: {toString: 3}\ncontext: retained\ndecomposition: xirang-semantic-refinement.md\n';
    const file = path.join(dir, 'config.yaml');
    fs.mkdirSync(dir);
    fs.writeFileSync(file, source);
    const project = await runCLI(['config', 'project', '--select', 'context', '--json'], { cwd: tempDir });
    expect(project.exitCode).toBe(0);
    expect(JSON.parse(project.stdout)).toEqual({ context: 'retained' });
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    expect(JSON.parse(checked.stdout)).toMatchObject({ checkable: true, effective: {
      context: 'retained', decomposition: '.xirang/references/xirang-semantic-refinement.md',
    } });
    const issues = checked.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues.map(issue => [issue.field, issue.code])).toEqual([
      ['configVersion', 'INVALID_CONFIG'], ['schema', 'INVALID_CONFIG'], ['decomposition', 'CONFIG_REFERENCE_UNREADABLE'],
    ]);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('only warns about a cyclic retired setting and still checks independent fields', async () => {
    const dir = path.join(tempDir, '.xirang');
    const references = path.join(dir, 'references');
    const file = path.join(dir, 'config.yaml');
    const source = 'configVersion: 2\noptimization: &opt {loop: *opt, enabled: true}\ncontext: retained\ndecomposition: present.md\n';
    fs.mkdirSync(references, { recursive: true });
    fs.writeFileSync(path.join(references, 'present.md'), 'Guidance');
    fs.writeFileSync(file, source);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode, checked.stderr).toBe(0);
    const report = JSON.parse(checked.stdout);
    expect(report).toMatchObject({ checkable: true, valid: true, effective: { context: 'retained' } });
    expect(report.effective).not.toHaveProperty('optimization');
    const issues = checked.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues.map(issue => [issue.field, issue.code])).toEqual([
      ['optimization', 'IGNORED_CONFIG'], ['optimization.loop', 'IGNORED_CONFIG'], ['optimization.enabled', 'IGNORED_CONFIG'],
    ]);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('reports invalid cyclic version and an unreadable reference as structured diagnostics', async () => {
    const dir = path.join(tempDir, '.xirang');
    const file = path.join(dir, 'config.yaml');
    const source = 'configVersion: &v [*v]\ndecomposition: xirang-semantic-refinement.md\n';
    fs.mkdirSync(dir);
    fs.writeFileSync(file, source);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    const report = JSON.parse(checked.stdout);
    expect(report).toMatchObject({ checkable: true, valid: false, version: { target: 2 } });
    expect(report.version).not.toHaveProperty('current');
    const issues = checked.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues.map(issue => [issue.field, issue.code])).toEqual([
      ['configVersion', 'INVALID_CONFIG'], ['decomposition', 'CONFIG_REFERENCE_UNREADABLE'],
    ]);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it('reports YAML tag warnings as structured diagnostics without losing field errors', async () => {
    const dir = path.join(tempDir, '.xirang');
    const file = path.join(dir, 'config.yaml');
    const source = 'configVersion: !wrong 1\ndecomposition: xirang-semantic-refinement.md\n';
    fs.mkdirSync(dir);
    fs.writeFileSync(file, source);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    expect(JSON.parse(checked.stdout)).toMatchObject({ checkable: true, valid: false });
    const issues = checked.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ severity: 'warning', message: expect.stringContaining('!wrong') }),
      expect.objectContaining({ field: 'configVersion', code: 'INVALID_CONFIG' }),
      expect.objectContaining({ field: 'decomposition', code: 'CONFIG_REFERENCE_UNREADABLE' }),
    ]));
    const projected = await runCLI(['config', 'project', '--select', 'decomposition', '--json'], { cwd: tempDir });
    expect(projected.exitCode).toBe(0);
    expect(JSON.parse(projected.stdout)).toEqual({ decomposition: '.xirang/references/xirang-semantic-refinement.md' });
    expect(projected.stderr.trim().split('\n').map(line => JSON.parse(line))).toContainEqual(
      expect.objectContaining({ code: 'CONFIG_WARNING', message: expect.stringContaining('!wrong') }),
    );
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it.each([
    ['parent segment', 'docs/../existing.md'],
    ['NUL byte', '"templates/a\\0.md"'],
  ])('rejects template overrides with a %s and checks the valid sibling', async (_name, archive) => {
    const dir = path.join(tempDir, '.xirang');
    const file = path.join(dir, 'config.yaml');
    const source = `configVersion: 2\ndecomposition: ./existing.md\ngit: {commitMessage: {archive: ${archive}, boundary: existing.md}}\n`;
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(tempDir, 'existing.md'), 'Template');
    fs.writeFileSync(file, source);
    const projected = await runCLI(['config', 'project', '--select', 'git.commitMessage', '--json'], { cwd: tempDir });
    expect(projected.exitCode).toBe(0);
    expect(JSON.parse(projected.stdout)).toEqual({ git: { commitMessage: { boundary: 'existing.md' } } });
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    expect(JSON.parse(checked.stdout)).toMatchObject({ effective: { git: { commitMessage: { boundary: 'existing.md' } } } });
    const issues = checked.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(issues).toEqual([expect.objectContaining({ field: 'git.commitMessage.archive', code: 'INVALID_CONFIG' })]);
  });

  it('preserves independent valid fields when the schema is invalid', async () => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(dir);
    const source = 'configVersion: 1\nschema: invalid\ncontext: Keep my background\napply: { defaultIsolation: worktree }\n';
    const file = path.join(dir, 'config.yaml');
    fs.writeFileSync(file, source);
    const result = await runCLI(['config', 'project', '--json'], { cwd: tempDir });
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout)).toMatchObject({ configVersion: 1, context: 'Keep my background', apply: { defaultIsolation: 'worktree' } });
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    expect(JSON.parse(checked.stdout).fields).toContainEqual(expect.objectContaining({ path: 'context', value: 'Keep my background', source: 'explicit' }));
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it.each([
    { apply: undefined, expected: 'ask', sourceKind: 'default' },
    { apply: {}, expected: 'ask', sourceKind: 'default' },
    { apply: { defaultIsolation: 'invalid' }, expected: 'ask', sourceKind: 'fallback' },
    { apply: false, expected: 'ask', sourceKind: 'fallback' },
    { apply: { defaultIsolation: 'worktree' }, expected: 'worktree', sourceKind: 'explicit' },
  ])('shares effective isolation defaults with check for $apply', async ({ apply, expected, sourceKind }) => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(path.join(dir, 'references', 'model'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'references', 'model', 'decomposition.md'), 'Guidance');
    const file = path.join(dir, 'config.yaml');
    const source = stringify({ configVersion: 1, schema: 'semantic-model', apply });
    fs.writeFileSync(file, source);
    const queried = await runCLI(['config', 'project', '--json'], { cwd: tempDir });
    const effective = JSON.parse(queried.stdout);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    const report = JSON.parse(checked.stdout);
    expect(effective.apply).toEqual({ defaultIsolation: expected });
    expect(report.effective).toEqual(effective);
    expect(report.fields).toContainEqual(expect.objectContaining({ path: 'apply.defaultIsolation', value: expected, source: sourceKind }));
    for (const field of report.fields) {
      const actual = field.path.split('.').reduce((value: any, key: string) => value?.[key], effective);
      expect(field.value, field.path).toEqual(actual);
    }
    const selected = await runCLI(['config', 'project', '--select', 'apply', '--json'], { cwd: tempDir });
    expect(JSON.parse(selected.stdout)).toEqual({ apply: { defaultIsolation: expected } });
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it.each(['invalid', 123, ''])('aggregates independent rule errors with invalid schema %j', async schema => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(dir);
    const file = path.join(dir, 'config.yaml');
    const source = stringify({ configVersion: 1, schema, rules: { unknown: ['Rule'], proposal: ['', 123, 'Valid'] } });
    fs.writeFileSync(file, source);
    const checked = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(checked.exitCode).toBe(1);
    const fields = checked.stderr.split('\n').filter(Boolean).map(line => JSON.parse(line)).filter(issue => issue.severity === 'error').map(issue => issue.field);
    expect(fields).toEqual(expect.arrayContaining(['schema', 'rules.unknown', 'rules.proposal.0', 'rules.proposal.1']));
    const effective = JSON.parse(checked.stdout).effective;
    expect(effective.schema).toBe('semantic-model');
    expect(effective.rules.proposal).toEqual(['Valid']);
    expect(fs.readFileSync(file, 'utf8')).toBe(source);
  });

  it.each(['git.archive.typo', 'git.merge.commitMessage.typo'])('rejects unknown nested Git field %s', async key => {
    const dir = path.join(tempDir, '.xirang');
    fs.mkdirSync(dir);
    const value: Record<string, unknown> = { configVersion: 1 };
    const { setNestedValue } = await import('../../src/core/config-schema.js');
    setNestedValue(value, key, true);
    fs.writeFileSync(path.join(dir, 'config.yaml'), stringify(value));
    const result = await runCLI(['config', 'check', '--json'], { cwd: tempDir });
    expect(result.stderr.split('\n').filter(Boolean).map(line => JSON.parse(line))).toContainEqual(expect.objectContaining({ field: key, severity: 'error' }));
  });

  it('keeps global defaults free of project policies and preserves existing unknown settings', async () => {
    const fresh = await runCLI(['config', 'list', '--json']);
    expect(JSON.parse(fresh.stdout)).toEqual({ featureFlags: {} });
    const reset = await runCLI(['config', 'reset', '--all', '--yes']);
    expect(reset.exitCode).toBe(0);
    const file = path.join(tempDir, 'xirang', 'config.json');
    expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ featureFlags: {} });
    const existing = { custom: 'keep', apply: { defaultIsolation: 'worktree' }, git: { custom: true } };
    fs.writeFileSync(file, JSON.stringify(existing));
    const result = await runCLI(['config', 'list', '--json']);
    expect(JSON.parse(result.stdout)).toEqual({ featureFlags: {}, ...existing });
  });

  it('should use XDG_CONFIG_HOME for config path', async () => {
    const { getGlobalConfigPath } = await import('../../src/core/global-config.js');
    const configPath = getGlobalConfigPath();
    expect(configPath).toBe(path.join(tempDir, 'xirang', 'config.json'));
  });

  it('should save and load config correctly', async () => {
    const { getGlobalConfig, saveGlobalConfig } = await import('../../src/core/global-config.js');

    saveGlobalConfig({ featureFlags: { test: true } });
    const config = getGlobalConfig();
    expect(config.featureFlags).toEqual({ test: true });
  });

  it('should return defaults when config file does not exist', async () => {
    const { getGlobalConfig, getGlobalConfigPath } = await import('../../src/core/global-config.js');

    const configPath = getGlobalConfigPath();
    // Make sure config doesn't exist
    if (fs.existsSync(configPath)) {
      fs.unlinkSync(configPath);
    }

    const config = getGlobalConfig();
    expect(config.featureFlags).toEqual({});
  });

  it('should preserve unknown fields', async () => {
    const { getGlobalConfig, getGlobalConfigDir } = await import('../../src/core/global-config.js');

    const configDir = getGlobalConfigDir();
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(path.join(configDir, 'config.json'), JSON.stringify({
      featureFlags: {},
      customField: 'preserved',
    }));

    const config = getGlobalConfig();
    expect((config as Record<string, unknown>).customField).toBe('preserved');
  });

  it('should handle invalid JSON gracefully', async () => {
    const { getGlobalConfig, getGlobalConfigDir } = await import('../../src/core/global-config.js');

    const configDir = getGlobalConfigDir();
    fs.mkdirSync(configDir, { recursive: true });
    fs.writeFileSync(path.join(configDir, 'config.json'), '{ invalid json }');

    const config = getGlobalConfig();
    // Should return defaults
    expect(config.featureFlags).toEqual({});
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Invalid JSON'));
  });

  it('should reject retired propose paths even with --allow-unknown', async () => {
    const { registerConfigCommand } = await import('../../src/commands/config.js');
    const { getGlobalConfigPath } = await import('../../src/core/global-config.js');
    const program = new Command();
    registerConfigCommand(program);

    process.exitCode = undefined;
    await program.parseAsync([
      'node',
      'xirang',
      'config',
      'set',
      'propose.smartRouting',
      'false',
      '--allow-unknown',
    ]);

    expect(process.exitCode).toBe(1);
    expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('retired'));
    expect(fs.existsSync(getGlobalConfigPath())).toBe(false);
    process.exitCode = undefined;
  });
});

// NOTE: Shell completion registry tests moved to introspect-regression.test.ts

describe('config project command', () => {
  let tempDir: string;
  let originalCwd: string;
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tempDir = path.join(os.tmpdir(), `xirang-project-config-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    fs.mkdirSync(tempDir, { recursive: true });
    originalCwd = process.cwd();
    process.chdir(tempDir);
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { recursive: true, force: true });
    consoleLogSpy.mockRestore();
    vi.resetModules();
  });

  async function runProjectCommand(args: string[]): Promise<void> {
    const { registerConfigCommand } = await import('../../src/commands/config.js');
    const program = new Command();
    registerConfigCommand(program);
    await program.parseAsync(['node', 'xirang', 'config', 'project', ...args]);
  }

  it('selects current config fields and only matching artifact rules', async () => {
    const configDir = path.join(tempDir, '.xirang');
    fs.mkdirSync(configDir);
    const configPath = path.join(configDir, 'config.yaml');
    fs.writeFileSync(configPath, 'schema: semantic-model\nproseLanguage: 中文\nrules:\n  proposal: [Keep scope]\n  specs: [Keep behavior]\n');
    const args = ['--json', '--select', 'proseLanguage', '--select', 'rules', '--artifact', 'proposal'];
    await runProjectCommand(args);
    expect(JSON.parse(consoleLogSpy.mock.calls.at(-1)![0])).toEqual({ proseLanguage: '中文', rules: { proposal: ['Keep scope'] } });
    fs.writeFileSync(configPath, 'schema: semantic-model\nproseLanguage: English\nrules: {}\n');
    await runProjectCommand(args);
    expect(JSON.parse(consoleLogSpy.mock.calls.at(-1)![0])).toEqual({ proseLanguage: 'English', rules: {} });
  });

  it.each([
    ...['', '\n', '\n\n', '\r\n'].map(ending => {
      const newline = ending === '\r\n' ? '\r\n' : '\n';
      return {
        context: `first line${newline}rules: context content only${ending}`,
        rules: { proposal: [`first rule${newline}- still the same rule${ending}`] },
      };
    }),
    { context: 'Use # Root as a heading', rules: { proposal: ['- Required rollback plan', 'Include: rollback plan', '# Keep this heading'] } },
    { context: 'true', rules: { proposal: ['false', 'null', '123', '[]', '{key: value}', ' yes '] } },
    { context: '', rules: { proposal: ['Keep the empty context'] } },
  ])('preserves scalar contents and boundaries in text and JSON (%j)', async selected => {
    const source = { schema: 'semantic-model', ...selected, rules: { ...selected.rules, specs: ['Other artifact'] } };
    fs.mkdirSync(path.join(tempDir, '.xirang'), { recursive: true });
    const configPath = path.join(tempDir, '.xirang', 'config.yaml');
    const bytes = stringify(source);
    fs.writeFileSync(configPath, bytes);
    const args = ['--select', 'context', '--select', 'rules', '--artifact', 'proposal'];
    await runProjectCommand([...args, '--json']);
    expect(JSON.parse(String(consoleLogSpy.mock.calls.at(-1)![0]))).toEqual(selected);
    await runProjectCommand(args);
    expect(parse(`${consoleLogSpy.mock.calls.at(-1)![0]}\n`)).toEqual(selected);
    expect(fs.readFileSync(configPath, 'utf8')).toBe(bytes);
  });

  it.each([
    [undefined, 'no-ff', false],
    [{ schema: 'semantic-model' }, 'no-ff', false],
    [{ schema: 'semantic-model', git: { merge: { strategy: 'ff-only' }, branch: { deleteAfterArchive: true } } }, 'ff-only', true],
  ] as const)('reports effective Git defaults and respects explicit policy (%j)', async (config, strategy, deleteAfterArchive) => {
    if (config) {
      const dir = path.join(tempDir, '.xirang');
      fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, 'config.yaml'), stringify(config));
    }
    await runProjectCommand(['--json', '--select', 'git']);
    expect(JSON.parse(consoleLogSpy.mock.calls.at(-1)![0])).toEqual({ git: { merge: { strategy }, branch: { deleteAfterArchive } } });
  });

  it('distinguishes absent optional fields from invalid selections', async () => {
    await runProjectCommand(['--json', '--select', 'git.commitMessage.archive']);
    expect(JSON.parse(consoleLogSpy.mock.calls.at(-1)![0])).toEqual({});
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      consoleLogSpy.mockClear();
      await runProjectCommand(['--json', '--select', 'git.commitMessage.typo']);
      expect(process.exitCode).toBe(1);
      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(JSON.parse(error.mock.calls.at(-1)![0])).toMatchObject({ code: 'INVALID_CONFIG_SELECTION' });
    } finally {
      process.exitCode = undefined;
      error.mockRestore();
    }
  });

  it('prints normalized project config as JSON', async () => {
    fs.mkdirSync(path.join(tempDir, '.xirang'), { recursive: true });
    fs.writeFileSync(
      path.join(tempDir, '.xirang', 'config.yaml'),
      `schema: semantic-model
proseLanguage: 中文
context: Project context
decomposition: xirang-project-decomposition
optimization:
  enabled: false
  directionLimit: 2
  directionRetries: 1
propose:
  smartRouting: false
apply:
  defaultIsolation: branch
git:
  commitMessage:
    archive: docs/archive.md
    merge: docs/merge.md
  merge:
    strategy: squash
  branch:
    deleteAfterArchive: true
rules:
  proposal:
    - Keep it short
`,
      'utf-8'
    );

    await runProjectCommand(['--json']);

    const output = JSON.parse(consoleLogSpy.mock.calls[0][0]);
    expect(output).toEqual({
      schema: 'semantic-model',
      proseLanguage: '中文',
      context: 'Project context',
      decomposition: '.xirang/references/xirang-project-decomposition.md',
      architecture: {
        outline: {
          definitionDepth: 2,
        },
      },
      apply: {
        defaultIsolation: 'branch',
      },
      git: {
        commitMessage: {
          archive: 'docs/archive.md',
          merge: 'docs/merge.md',
        },
        merge: {
          strategy: 'squash',
        },
        branch: {
          deleteAfterArchive: true,
        },
      },
      rules: {
        proposal: ['Keep it short'],
      },
    });
  });

  it.each([undefined, { schema: 'semantic-model' }, { schema: 'semantic-model', context: '' }, { schema: 'semantic-model', proseLanguage: '中文', rules: {} }])('keeps complete text and JSON config equivalent without absent optional fields (%j)', async configured => {
    if (configured) {
      fs.mkdirSync(path.join(tempDir, '.xirang'), { recursive: true });
      fs.writeFileSync(path.join(tempDir, '.xirang', 'config.yaml'), stringify(configured));
    }
    await runProjectCommand(['--json']);
    const json = JSON.parse(String(consoleLogSpy.mock.calls.at(-1)![0]));
    expect(json).toEqual({
      schema: 'semantic-model',
      apply: { defaultIsolation: 'ask' },
      ...configured,
      ...(configured ? {
        decomposition: '.xirang/references/model/decomposition.md',
      } : {}),
      git: { merge: { strategy: 'no-ff' }, branch: { deleteAfterArchive: false } },
      architecture: { outline: { definitionDepth: 2 } },
      rules: {},
    });
    await runProjectCommand([]);
    expect(parse(`${consoleLogSpy.mock.calls.at(-1)![0]}\n`)).toEqual(json);
  });
});

describe('config key validation', () => {
  it('rejects unknown top-level keys', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('unknownKey').valid).toBe(false);
  });

  it('allows feature flag keys', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('featureFlags.someFlag').valid).toBe(true);
  });

  it('rejects deeply nested feature flag keys', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('featureFlags.someFlag.extra').valid).toBe(false);
  });

  it('rejects delivery key (removed field)', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('delivery').valid).toBe(false);
  });

  it('rejects workflows key (removed field)', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('workflows').valid).toBe(false);
  });

  it('rejects profile key (removed field)', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('profile').valid).toBe(false);
  });

  it('rejects retired propose routing keys', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('propose')).toMatchObject({ valid: false, retired: true });
    expect(validateConfigKeyPath('propose.smartRouting')).toMatchObject({ valid: false, retired: true });
    expect(validateConfigKeyPath('propose.requireExplore')).toMatchObject({ valid: false, retired: true });
  });

  it('rejects retired optimization.enabled key', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('optimization.enabled')).toMatchObject({ valid: false, retired: true });
  });

  it('rejects retired optimization direction limit keys', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('optimization.directionLimit')).toMatchObject({ valid: false, retired: true });
    expect(validateConfigKeyPath('optimization.directionRetries')).toMatchObject({ valid: false, retired: true });
  });

  it('rejects unsupported optimization nesting', async () => {
    const { validateConfigKeyPath } = await import('../../src/core/config-schema.js');
    expect(validateConfigKeyPath('optimization.enabled.extra').valid).toBe(false);
  });
});

describe('config schema validation', () => {
  it('config schema should accept config without delivery', async () => {
    const { validateConfig } = await import('../../src/core/config-schema.js');

    const result = validateConfig({ featureFlags: {} });
    expect(result.success).toBe(true);
  });
});
