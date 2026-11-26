import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { select } from '@inquirer/prompts';
import { runCLI } from '../helpers/run-cli.js';
import { elementUnit, minimalModel, writeChangeDelta, writeProjectModel } from '../helpers/model-fixture.js';

vi.mock('@inquirer/prompts', async importOriginal => ({
  ...await importOriginal<typeof import('@inquirer/prompts')>(), select: vi.fn(),
}));

const ALPHA_CONTRACT = [
  '## Specification',
  '',
  '### Section: Alpha module SHALL produce deterministic output',
  'The alpha module SHALL produce a deterministic response for validation.',
  '',
  '#### Acceptance Case: Deterministic alpha run',
  '- **GIVEN** a configured alpha module',
  '- **WHEN** the module runs the default flow',
  '- **THEN** the output matches the expected fixture result',
].join('\n');

const ALPHA_DELTA = [
  '---',
  'operation: MODIFIED',
  'entity: element-declaration',
  'identity: alpha.id',
  'kind: capability',
  'parent: root',
  'title: Alpha',
  'definition: Alpha summary',
  '---',
  '',
  '## ADDED Sections',
  '### Section: Validator SHALL support alpha change deltas',
  'The validator SHALL accept deltas provided by the test harness.',
  '',
  '#### Acceptance Case: Apply alpha delta',
  '- **GIVEN** the test change delta',
  '- **WHEN** xirang validate runs',
  '- **THEN** the validator reports the change as valid',
  '',
].join('\n');

describe('top-level validate command', () => {
  const projectRoot = process.cwd();
  const testDir = path.join(projectRoot, 'test-validate-command-tmp');
  const changesDir = path.join(testDir, '.xirang', 'changes');

  beforeEach(async () => {
    await fs.mkdir(changesDir, { recursive: true });
    await writeProjectModel(testDir, minimalModel({
      elements: [{ identity: 'alpha.id', parent: 'root', title: 'Alpha', definition: 'Alpha summary', sections: ALPHA_CONTRACT }],
    }));

    const changeContent = `# Test Change\n\n## Why\nBecause reasons that are sufficiently long for validation.\n\n## What Changes\n- **alpha:** Add something`;
    await fs.mkdir(path.join(changesDir, 'c1'), { recursive: true });
    await fs.writeFile(path.join(changesDir, 'c1', 'proposal.md'), changeContent, 'utf-8');
    await writeChangeDelta(testDir, 'c1', { 'elements/alpha.id.md': ALPHA_DELTA });

    // A change whose name collides with an Element identity, for the ambiguity test.
    await fs.mkdir(path.join(changesDir, 'alpha.id'), { recursive: true });
    await fs.writeFile(path.join(changesDir, 'alpha.id', 'proposal.md'), changeContent, 'utf-8');
    await writeChangeDelta(testDir, 'alpha.id', { 'elements/alpha.id.md': ALPHA_DELTA });
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it('prints a helpful hint when no args in non-interactive mode', async () => {
    const result = await runCLI(['validate'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('Nothing to validate. Try one of:');
  });

  it.each(['', '\n'])('rejects a present tasks.md with no goals (%j)', async content => {
    await fs.writeFile(path.join(changesDir, 'c1', 'tasks.md'), content);
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({
      path: 'tasks.md', message: expect.stringContaining('unsupported-task-format'),
    }));
  });

  it('reports an unreadable tasks source without discarding the computed preview', async () => {
    await fs.mkdir(path.join(changesDir, 'c1', 'tasks.md'));
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr)).toEqual({ id: 'c1', type: 'change', issues: [expect.objectContaining({
      path: 'tasks.md', message: expect.stringContaining('UNREADABLE_TASKS'),
    })] });
    expect(JSON.parse(result.stdout).entries).toEqual([
      { kind: 'section', operation: 'ADDED', identity: 'alpha.id#Validator SHALL support alpha change deltas' },
    ]);
  });

  it('reports task structure issues from tasks.md in change validation', async () => {
    const tasksContent = `### Task 1: Legacy

**Goal**: Create a file.

**Files**:
- Create: src/shared.ts

#### Checks
- [ ] C1 Verify
  - Test action: reuse
`;
    await fs.writeFile(path.join(changesDir, 'c1', 'tasks.md'), tasksContent, 'utf-8');

    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    const json = JSON.parse(result.stderr.trim());
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe('');
    expect(json.issues.some((issue: { message: string }) => issue.message.includes('unsupported-task-format'))).toBe(true);
    expect(json.issues.some((issue: { path: string }) => issue.path === 'tasks.md')).toBe(true);

    const preview = await runCLI(['validate', '--change', 'c1', '--preview'], { cwd: testDir });
    expect(preview.exitCode).toBe(1);
    expect(preview.stdout).toContain('Status: Failed');
    expect(preview.stdout).toContain('+ section alpha.id#Validator SHALL support alpha change deltas');
  });

  it('rejects legacy Test action tasks through the CLI', async () => {
    const tasks = `### Task 1: Verify alpha\n\n**Goal**: Verify the alpha change.\n**Files**:\n- Modify: src/alpha.ts\n**Sections**:\n- Verify target behavior\n\n#### Checks\n\n- [ ] C1 Verify alpha\n  - Verifies: elements/alpha.id.md / Section "Validator SHALL support alpha change deltas"\n  - Test action: one-time\n  - Command: pnpm test\n`;
    await fs.writeFile(path.join(changesDir, 'c1', 'tasks.md'), tasks);
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    const json = JSON.parse(result.stderr.trim());
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe('');
    expect(json.issues.some((issue: { message: string }) => issue.message.includes('unsupported-task-format'))).toBe(true);
  });

  it('resolves goal references against Expected and Formal Sections', async () => {
    const split = 'Validator SHALL support alpha change deltas';
    const formal = 'Alpha module SHALL produce deterministic output';
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': `${ALPHA_DELTA}\n## REMOVED Sections\n\n### Section: ${formal}\n`,
    });
    const tasks = path.join(changesDir, 'c1', 'tasks.md');
    const write = (newline: string, ...references: Array<[string, string]>) => fs.writeFile(tasks, [
      '## Goals', '', '- [ ] G1: Verify behavior',
      ...references.map(([host, title]) => `  - Contract: \`${host}\` / Section "${title}"`),
      '  - Verify: The stated result is observable.', '',
    ].join(newline));
    const validate = () => runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    for (const newline of ['\n', '\r\n']) {
      await write(newline, ['alpha.id', split], ['alpha.id', ` ${formal} `]);
      expect(await validate()).toMatchObject({ exitCode: 0, stderr: '' });
    }
    await write('\n', ['alpha.id', split], ['alpha.id', 'Imaginary']);
    const invalid = await validate();
    expect(invalid.exitCode).toBe(1);
    expect(JSON.parse(invalid.stderr).issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'tasks.md', line: 5, identity: 'alpha.id#Imaginary' }),
    ]));
  });

  it('treats a case-only title mismatch as invalid and uncovered', async () => {
    const title = 'Validator SHALL support alpha change deltas';
    await fs.writeFile(path.join(changesDir, 'c1', 'tasks.md'), `## Goals\n\n- [ ] G1: Verify the addition\n  - Contract: \`alpha.id\` / Section " ${title.toLowerCase()} "\n  - Verify: The added rule is observable.\n`);
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([
      expect.objectContaining({ level: 'ERROR', path: 'tasks.md', line: 4, identity: `alpha.id#${title.toLowerCase()}` }),
      expect.objectContaining({ level: 'WARNING', path: 'tasks.md', identity: `alpha.id#${title}` }),
    ]);
  });

  it('reports each unreferenced Delta Section and clears warnings when goals reference them', async () => {
    const added = 'Validator SHALL support alpha change deltas';
    const modified = 'Keep policy';
    const removed = 'Alpha module SHALL produce deterministic output';
    await fs.appendFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'),
      `\n\n### Section: ${modified}\nAlpha SHALL retain its policy.\n\n### Section: Unchanged\nAlpha SHALL work elsewhere.\n`);
    const dir = await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': `${ALPHA_DELTA}\n## MODIFIED Sections\n\n### Section: ${modified}\nAlpha SHALL keep its updated policy.\n\n## REMOVED Sections\n\n### Section: ${removed}\n`,
    });
    const tasks = path.join(dir, 'tasks.md');
    const write = (...goals: string[][]) => fs.writeFile(tasks, ['## Goals', '', ...goals.flatMap((titles, index) => [
      `- [ ] G${index + 1}: Verify changed behavior`,
      ...titles.map(title => `  - Contract: \`alpha.id\` / Section "${title}"`),
      '  - Verify: The updated behavior is observable.', '',
    ])].join('\n'));
    const validate = (...flags: string[]) => runCLI(['validate', '--change', 'c1', '--json', ...flags], { cwd: testDir });
    await write(['Unchanged']);
    const regular = await validate();
    expect(regular.exitCode).toBe(0);
    expect(regular.stderr).not.toBe('');
    expect(JSON.parse(regular.stderr).issues).toEqual([added, modified, removed].map(title => expect.objectContaining({
      path: 'tasks.md', level: 'WARNING', identity: `alpha.id#${title}`,
      message: expect.stringContaining(`alpha.id#${title}`),
    })));
    expect(await validate('--strict')).toMatchObject({ exitCode: 1, stderr: regular.stderr });
    // Coverage is the union of references across goals.
    await write([added, modified]);
    const partial = await validate();
    expect(JSON.parse(partial.stderr).issues).toEqual([expect.objectContaining({ identity: `alpha.id#${removed}` })]);
    await write([added, modified], [removed]);
    expect(await validate('--strict')).toMatchObject({ exitCode: 0, stderr: '' });
    await fs.rm(tasks);
    expect(await validate('--strict')).toMatchObject({ exitCode: 0, stderr: '' });
  });

  it.each(['Declaration only', 'explicit Section removals'])('warns once for an uncovered removed Element (%s)', async representation => {
    const removedSections = representation === 'explicit Section removals'
      ? '\n## REMOVED Sections\n\n### Section: Alpha module SHALL produce deterministic output\n\n### Section: Also removed\n' : '';
    const dir = await writeChangeDelta(testDir, 'removed-elements', {
      'proposal.md': '# Remove elements\n',
      'elements/alpha.id.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: alpha.id\n---\n' + removedSections,
      'elements/empty.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: empty\n---\n',
    });
    await fs.appendFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'),
      '\n\n### Section: Another\nAlpha SHALL keep another rule.\n\n### Section: Also removed\nAlpha SHALL keep a third rule.\n');
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/empty.md'), elementUnit({ identity: 'empty' }));
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/kept.md'), elementUnit({ identity: 'kept', sections: ALPHA_CONTRACT }));
    const tasks = path.join(dir, 'tasks.md');
    const write = (host: string, section = 'Alpha module SHALL produce deterministic output') => fs.writeFile(tasks, '## Goals\n\n- [ ] G1: Retain observable behavior\n'
      + `  - Contract: \`${host}\` / Section "${section}"\n`
      + '  - Verify: The resulting behavior is observable.\n');
    const validate = () => runCLI(['validate', '--change', 'removed-elements', '--json'], { cwd: testDir });
    await write('kept');
    const regular = await validate();
    expect(regular.exitCode).toBe(0);
    expect(regular.stderr).not.toBe('');
    expect(JSON.parse(regular.stderr).issues).toEqual([expect.objectContaining({
      path: 'tasks.md', level: 'WARNING', identity: 'alpha.id', message: expect.stringContaining('alpha.id'),
    })]);
    // A non-first Formal Section that is not listed among explicit REMOVED entries still covers the removal.
    await write('alpha.id', 'Another');
    expect(await validate()).toMatchObject({ exitCode: 0, stderr: '' });
  });

  it('keeps the host and Section title distinct in task references containing #', async () => {
    const title = 'Policy#Retention';
    const tasks = (host: string, section: string) => `## Goals\n\n- [ ] G1: Verify retention\n  - Contract: \`${host}\` / Section "${section}"\n  - Verify: The rule holds.\n`;
    const source = await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': ALPHA_DELTA.replace('Validator SHALL support alpha change deltas', title),
      'tasks.md': tasks('alpha.id', title),
    });
    const validate = () => runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(await validate()).toMatchObject({ exitCode: 0, stderr: '' });
    await fs.writeFile(path.join(source, 'tasks.md'), tasks('alpha.id#Policy', 'Retention'));
    const invalid = await validate();
    expect(invalid.exitCode).toBe(1);
    expect(JSON.parse(invalid.stderr).issues).toEqual([
      expect.objectContaining({ level: 'ERROR', path: 'tasks.md', line: 4, message: expect.stringContaining('alpha.id#Policy') }),
      expect.objectContaining({ level: 'WARNING', path: 'tasks.md', identity: `alpha.id#${title}` }),
    ]);
  });

  it('does not count a reference to the same Section title on a different Element as coverage', async () => {
    const title = 'Validator SHALL support alpha change deltas';
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/beta.md'), elementUnit({
      identity: 'beta', sections: `## Specification\n\n### Section: ${title}\nBeta SHALL preserve its own behavior.`,
    }));
    await fs.writeFile(path.join(changesDir, 'c1', 'tasks.md'), [
      '## Goals', '', '- [ ] G1: Verify beta behavior',
      `  - Contract: \`beta\` / Section "${title}"`, '  - Verify: Beta behavior is observable.', '',
    ].join('\n'));
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(0);
    expect(result.stderr).not.toBe('');
    expect(JSON.parse(result.stderr).issues).toEqual([
      expect.objectContaining({ level: 'WARNING', path: 'tasks.md', identity: `alpha.id#${title}` }),
    ]);
  });

  it('does not assume a missing task target when a separate Delta unit cannot be parsed', async () => {
    const title = 'Validator SHALL support alpha change deltas';
    const source = await writeChangeDelta(testDir, 'c1', { 'views/broken.md': '---\nentity: authored-view\nidentity: [broken\n---\n' });
    const task = `## Goals\n\n- [ ] G1: Verify the addition\n  - Contract: \`alpha.id\` / Section "${title}"\n`;
    const tasks = path.join(source, 'tasks.md');
    const validate = () => runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    await fs.writeFile(tasks, task + '  - Verify: The added rule is observable.\n');
    const validTask = await validate();
    expect(validTask.exitCode).toBe(1);
    expect(JSON.parse(validTask.stdout).entries).toContainEqual({ kind: 'section', operation: 'ADDED', identity: `alpha.id#${title}` });
    expect(JSON.parse(validTask.stderr).issues).toEqual([
      expect.objectContaining({ path: 'views/broken.md', message: expect.stringContaining('MALFORMED_FRONTMATTER') }),
    ]);
    await fs.writeFile(tasks, task);
    const invalidTask = await validate();
    expect(JSON.parse(invalidTask.stderr).issues).toContainEqual(expect.objectContaining({
      path: 'tasks.md', line: 3, message: expect.stringContaining('missing-goal-verification'),
    }));
  });

  it.each([
    ['invalid View', Buffer.from('---\noperation: ADDED\nentity: authored-view\nidentity: opaque\ninclude: 42\n---\n'), 'INVALID_VIEW_INCLUDE', ['opaque', 'ghost']],
    ['unreadable new Element', Buffer.concat([Buffer.from(elementUnit({ identity: 'opaque' }).replace(/^---/, '---\noperation: ADDED')), Buffer.from([0xff])]), 'NON_UTF8_UNIT_CONTENT', ['ghost']],
    ['unreadable Section-only body', Buffer.concat([Buffer.from(elementUnit({ identity: 'opaque' })), Buffer.from([0xff])]), 'NON_UTF8_UNIT_CONTENT', ['opaque', 'ghost']],
    ['unreadable owner', Buffer.from([0xff]), 'NON_UTF8_UNIT_CONTENT', []],
    ['malformed header', Buffer.from('---\nentity: [broken\n---\n'), 'MALFORMED_FRONTMATTER', []],
    ['invalid relationship list', Buffer.from('relationships: 42\n'), 'MALFORMED_UNIT', ['opaque', 'ghost']],
  ] as const)('checks decidable task references alongside an %s', async (_kind, bytes, sourceCode, absent) => {
    const references = [
      ['alpha.id', 'Alpha module SHALL produce deterministic output'], ['alpha.id', 'Validator SHALL support alpha change deltas'],
      ['opaque', 'Never exists'], ['ghost', 'Never exists'],
    ];
    const dir = await writeChangeDelta(testDir, 'c1', { 'tasks.md': '## Goals\n\n' + references.map(([host, title], i) =>
      `- [ ] G${i + 1}: Verify behavior\n  - Contract: \`${host}\` / Section "${title}"\n  - Verify: The result is observable.\n`).join('\n') });
    await fs.writeFile(path.join(dir, 'elements/damaged.md'), bytes);
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    const issues = JSON.parse(result.stderr).issues;
    expect(issues).toContainEqual(expect.objectContaining({ path: 'elements/damaged.md', message: expect.stringContaining(sourceCode) }));
    expect(issues.filter((issue: { path: string }) => issue.path === 'tasks.md')).toEqual(
      absent.map(host => expect.objectContaining({ identity: `${host}#Never exists`, message: expect.stringContaining('unknown-goal-contract') })),
    );
  });

  it.each([true, false])('reports the damaged Kind that blocks Contract validation or discovery (authored: %s)', async authored => {
    const model = path.join(testDir, '.xirang/model');
    const file = 'metamodel/capability.md';
    await fs.writeFile(path.join(model, file), '---\nentity: element-kind\ncontract: required\ncontractFormat: business-specification\n---\n');
    if (!authored) await fs.writeFile(path.join(model, 'elements/alpha.id.md'), elementUnit({ identity: 'alpha.id' }));
    await fs.writeFile(path.join(model, 'elements/known.md'), elementUnit({ identity: 'known', kind: 'domain', sections: ALPHA_CONTRACT }));
    for (const selection of [['alpha.id', '--type', 'contract'], ['--contracts']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect.soft(result.exitCode).toBe(1);
      const reports = result.stderr.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
      expect.soft(reports).toEqual([expect.objectContaining({ issues: expect.arrayContaining([expect.objectContaining({
        path: file, message: expect.stringContaining('MISSING_IDENTITY'),
      })]) })]);
    }
    expect(await runCLI(['validate', 'known', '--type', 'contract', '--json'], { cwd: testDir })).toMatchObject({ exitCode: 0, stderr: '' });
    await fs.writeFile(path.join(model, 'metamodel/resolved.md'), '---\nentity: element-kind\nidentity: capability\ncontract: optional\n---\n');
    expect(await runCLI(['validate', '--contracts', '--json'], { cwd: testDir })).toMatchObject({ exitCode: 0, stderr: '' });
  });

  it('validates empty Contracts but only completes nonempty Contracts and business-kind Elements', async () => {
    const model = path.join(testDir, '.xirang/model');
    await fs.writeFile(path.join(model, 'metamodel/business.md'), '---\nentity: element-kind\nidentity: business\ncontract: required\ncontractFormat: business-specification\n---\n');
    await fs.writeFile(path.join(model, 'elements/biz.md'), elementUnit({ identity: 'biz', kind: 'business' }));
    await fs.writeFile(path.join(model, 'elements/empty.md'), elementUnit({ identity: 'empty', sections: '## Specification' }));
    const validation = await runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
    expect(validation.exitCode).toBe(1);
    expect(validation.stderr.trim().split('\n').map(line => JSON.parse(line))).toMatchObject([
      { id: 'biz', type: 'contract' }, { id: 'empty', type: 'contract' },
    ]);
    const completion = await runCLI(['__complete', 'contracts'], { cwd: testDir });
    expect(completion).toMatchObject({ exitCode: 0, stderr: '' });
    expect(completion.stdout.trim().split('\n')).toEqual(['alpha.id\tElement Contract', 'biz\tElement Contract']);
  });

  it.each(['Delta', 'Formal'])('keeps a calculable preview when one %s unit is not UTF-8', async source => {
    const file = 'views/broken.md';
    const directory = source === 'Delta' ? path.join(changesDir, 'c1') : path.join(testDir, '.xirang/model');
    await fs.mkdir(path.join(directory, 'views'), { recursive: true });
    await fs.writeFile(path.join(directory, file), Buffer.from([0x80]));
    const selections = source === 'Formal' ? [['--change', 'c1'], ['c1'], ['c1', '--type', 'change']] : [['--change', 'c1']];
    for (const selection of selections) {
      const result = await runCLI(['validate', ...selection, '--preview', '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr).issues).toEqual([
        expect.objectContaining({ path: file, message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }),
      ]);
      expect(JSON.parse(result.stdout).entries).toContainEqual({
        kind: 'section', operation: 'ADDED', identity: 'alpha.id#Validator SHALL support alpha change deltas',
      });
    }
  });

  it.each(['elements/broken.md', 'views/broken.md'])('reports an unidentifiable Formal Contract by file (%s) while validating discovered Contracts', async file => {
    const model = path.join(testDir, '.xirang/model');
    await fs.writeFile(path.join(model, file), '---\nentity: element-declaration\nidentity: broken\ntitle: [broken\n---\n\n## Specification\n\n### Section: Rule\n\nBroken MUST follow the rule.\n');
    const validate = () => runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
    const broken = await validate();
    expect(broken).toMatchObject({ exitCode: 1, stdout: '' });
    const report = JSON.parse(broken.stderr);
    expect(report).toMatchObject({ id: file, type: 'contract', issues: [expect.objectContaining({
      path: file, message: expect.stringContaining('MALFORMED_FRONTMATTER'),
    })] });
    expect(report.issues[0]).not.toHaveProperty('identity');

    const contract = path.join(model, 'elements/alpha.id.md');
    await fs.writeFile(contract, (await fs.readFile(contract, 'utf8')).replace(
      'The alpha module SHALL produce a deterministic response for validation.', 'The alpha module may answer.'));
    const both = await validate();
    expect(both).toMatchObject({ exitCode: 1, stdout: '' });
    expect(both.stderr.trim().split('\n').map(line => JSON.parse(line))).toEqual([report, expect.objectContaining({
      id: 'alpha.id', type: 'contract', issues: expect.arrayContaining([
        expect.objectContaining({ path: 'elements/alpha.id.md', identity: 'alpha.id#Alpha module SHALL produce deterministic output' }),
      ]),
    })]);
  });

  it.each(['--contracts', '--all'])('reports lost Contract discovery and still validates readable Contracts with %s', async flag => {
    await fs.rm(changesDir, { recursive: true });
    const model = path.join(testDir, '.xirang/model');
    await fs.rm(path.join(model, 'elements'), { recursive: true });
    await fs.writeFile(path.join(model, 'elements'), 'Not a directory.');
    const validate = () => runCLI(['validate', flag, '--json'], { cwd: testDir });
    const onlyDiscovery = await validate();
    expect(onlyDiscovery).toMatchObject({ exitCode: 1, stdout: '' });
    const report = JSON.parse(onlyDiscovery.stderr);
    expect(report).toEqual({ id: 'elements', type: 'contract', issues: [expect.objectContaining({
      path: 'elements', message: expect.stringContaining('INVALID_SEMANTIC_DIRECTORY'),
    })] });
    expect(report.issues[0]).not.toHaveProperty('identity');

    await fs.writeFile(path.join(model, 'views/alpha.md'), elementUnit({ identity: 'alpha.id', sections:
      '## Specification\n\n### Section: Rule\n\nNormative keyword intentionally missing.' }));
    const both = await validate();
    expect(both).toMatchObject({ exitCode: 1, stdout: '' });
    expect(both.stderr.trim().split('\n').map(line => JSON.parse(line))).toEqual([report, expect.objectContaining({
      id: 'alpha.id', type: 'contract', issues: expect.arrayContaining([expect.objectContaining({
        path: 'views/alpha.md', identity: 'alpha.id#Rule', message: expect.stringContaining('must contain SHALL or MUST'),
      })]),
    })]);
  });

  it('reports an authored Contract without its Specification wrapper in bulk validation', async () => {
    const elements = path.join(testDir, '.xirang/model/elements');
    await fs.writeFile(path.join(elements, 'plain.md'), elementUnit({ identity: 'plain' }));
    await fs.writeFile(path.join(elements, 'misplaced.md'), elementUnit({ identity: 'misplaced',
      sections: '### Section: Misplaced\n\nThe system SHALL keep the rule.' }));
    const result = await runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
    expect(result).toMatchObject({ exitCode: 1, stdout: '' });
    expect(JSON.parse(result.stderr)).toEqual({ id: 'misplaced', type: 'contract', issues: expect.arrayContaining([expect.objectContaining({
      path: 'elements/misplaced.md', identity: 'misplaced', message: expect.stringContaining('UNSUPPORTED_CONTRACT_CONTENT'),
    })]) });
  });

  it('does not silently omit a Contract with a broken frontmatter delimiter', async () => {
    const file = 'views/damaged.md';
    const unit = elementUnit({ identity: 'damaged', sections: '## Specification\n\n### Section: Rule\n\nDamaged MUST keep the rule.' });
    await fs.writeFile(path.join(testDir, '.xirang/model', file), unit.replace(/^---/, '-----'));
    const result = await runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr)).toEqual({ id: file, type: 'contract', issues: [expect.objectContaining({
      path: file, message: expect.stringContaining('MALFORMED_FRONTMATTER'),
    })] });
  });

  it.each(['elements', 'views', 'metamodel', 'relationships'])('reports incomplete Contract discovery for an unreadable %s unit without inferring its identity', async partition => {
    const file = `${partition}/damaged.md`;
    const location = path.join(testDir, '.xirang/model', file);
    await fs.writeFile(location, elementUnit({ identity: 'damaged', sections: ALPHA_CONTRACT }));
    const readFile = fs.readFile;
    const spy = vi.spyOn(fs, 'readFile').mockImplementation((requested, options) => requested === location
      ? Promise.reject(Object.assign(new Error('Permission denied'), { code: 'EACCES' }))
      : readFile(requested, options));
    try {
      const result = await runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
      expect(result).toMatchObject({ exitCode: 1, stdout: '' });
      const report = JSON.parse(result.stderr);
      expect(report).toEqual({ id: file, type: 'contract', issues: [expect.objectContaining({
        path: file, message: expect.stringContaining('UNREADABLE_SEMANTIC_UNIT'),
      })] });
      expect(report.issues[0]).not.toHaveProperty('identity');
    } finally {
      spy.mockRestore();
    }
  });

  it('distinguishes Formal and Delta diagnostics at the same relative path', async () => {
    const file = 'views/broken.md';
    const source = '---\nentity: authored-view\nidentity: [broken\n---\n';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), source);
    await writeChangeDelta(testDir, 'c1', { [file]: source });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual(['formal', 'delta'].map(source => expect.objectContaining({
      path: file, source, message: expect.stringContaining('MALFORMED_FRONTMATTER'),
    })));
  });

  it('reports a bad UTF-8 Contract by file without using replacement text as model data', async () => {
    const model = path.join(testDir, '.xirang/model');
    const file = 'views/damaged.md';
    const damaged = elementUnit({ identity: 'damaged', sections: '## Specification\n\n### Section: Rule\n\nDamaged MUST keep ' });
    await fs.writeFile(path.join(model, file), Buffer.concat([Buffer.from(damaged.trimEnd()), Buffer.from([0x80])]));
    const contract = path.join(model, 'elements/alpha.id.md');
    await fs.writeFile(contract, (await fs.readFile(contract, 'utf8')).replace(
      'The alpha module SHALL produce a deterministic response for validation.', 'The alpha module may answer.'));
    const result = await runCLI(['validate', '--contracts', '--json'], { cwd: testDir });
    expect(result).toMatchObject({ exitCode: 1, stdout: '' });
    const reports = result.stderr.trim().split('\n').map(line => JSON.parse(line));
    expect(reports).toEqual([
      { id: file, type: 'contract', issues: [expect.objectContaining({ path: file, message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') })] },
      expect.objectContaining({ id: 'alpha.id', type: 'contract' }),
    ]);
    expect(reports[0].issues[0]).not.toHaveProperty('identity');
  });

  it.each([true, false])('requires evidence of Formal absence before previewing an addition (readable header: %s)', async identifiesOwner => {
    const file = 'views/opaque.md';
    const prefix = identifiesOwner ? elementUnit({ identity: 'existing', sections: ALPHA_CONTRACT }) : '';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), Buffer.concat([Buffer.from(prefix), Buffer.from([0x80])]));
    const add = (id: string) => elementUnit({ identity: id }).replace('---', '---\noperation: ADDED');
    await writeChangeDelta(testDir, 'c1', { 'elements/one.md': add('existing'), 'elements/two.md': add('other') });
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ source: 'formal', path: file, message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }));
    expect(JSON.parse(result.stdout).entries.map((entry: { identity: string }) => entry.identity).sort()).toEqual([
      'alpha.id#Validator SHALL support alpha change deltas', ...(identifiesOwner ? ['other'] : []),
    ]);
  });

  it('preserves direct and inferred selection of an identifiable Contract with damaged content', async () => {
    const file = 'views/noncanonical.md';
    const unit = elementUnit({ identity: 'damaged', sections: ALPHA_CONTRACT });
    await fs.writeFile(path.join(testDir, '.xirang/model', file), Buffer.concat([Buffer.from(unit), Buffer.from([0x80])]));
    for (const selection of [['damaged', '--type', 'contract'], ['damaged']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr)).toMatchObject({ id: 'damaged', type: 'contract', issues: [
        { path: file, identity: 'damaged', message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') },
      ] });
    }
  });

  it('does not turn an unparseable Formal header into proof of absence', async () => {
    const file = 'views/noncanonical.md';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), elementUnit({ identity: 'damaged', sections: ALPHA_CONTRACT }).replace('title: "damaged"', 'title: ['));
    await writeChangeDelta(testDir, 'c1', { 'elements/added.md': elementUnit({ identity: 'damaged' }).replace('---', '---\noperation: ADDED') });
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ source: 'formal', path: file, message: expect.stringContaining('MALFORMED_FRONTMATTER') }));
    expect(JSON.parse(result.stdout).entries.map((entry: { identity: string }) => entry.identity)).toEqual(['alpha.id#Validator SHALL support alpha change deltas']);
    const direct = await runCLI(['validate', 'damaged', '--type', 'contract', '--json'], { cwd: testDir });
    expect(JSON.parse(direct.stderr).issues).toContainEqual(expect.objectContaining({ path: file, message: expect.stringContaining('MALFORMED_FRONTMATTER') }));
  });

  it('uses intact frontmatter rather than the partition to exclude an unreadable non-Contract from Contract discovery', async () => {
    const file = path.join(testDir, '.xirang/model/elements/damaged.md');
    await fs.writeFile(file, Buffer.concat([Buffer.from('---\nentity: authored-view\nidentity: overview\ninclude: "*"\n---\n'), Buffer.from([0x80])]));
    expect(await runCLI(['validate', '--contracts', '--json'], { cwd: testDir })).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
    expect(await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir })).toMatchObject({ exitCode: 1, stderr: expect.stringContaining('NON_UTF8_UNIT_CONTENT') });
  });

  it('excludes disputed Delta addresses without blocking independent types or identities', async () => {
    const view = (id: string, selector: string) => `---\nentity: authored-view\noperation: ADDED\nidentity: ${id}\ninclude: "${selector}"\n---\n`;
    const source = await writeChangeDelta(testDir, 'c1', {
      'views/first.md': view('overview', '*'), 'views/second.md': view('overview', 'root'), 'views/other.md': view('other', '*'),
      'elements/independent.md': elementUnit({ identity: 'overview' }).replace('---', '---\noperation: ADDED'),
    });
    await fs.appendFile(path.join(source, 'views/second.md'), Buffer.from([0x80]));
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ path: 'views/second.md', source: 'delta', message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }));
    expect(JSON.parse(result.stdout).entries.map(({ kind, identity }: { kind: string; identity: string }) => `${kind}:${identity}`).sort()).toEqual([
      'authored-view:other', 'element-declaration:overview', 'section:alpha.id#Validator SHALL support alpha change deltas',
    ]);
  });

  it.each([false, true])('withholds disputed Sections without inventing a Declaration conflict (operation present: %s)', async claimsDeclaration => {
    const second = claimsDeclaration ? ALPHA_DELTA : ALPHA_DELTA.replace('operation: MODIFIED\n', '');
    const source = await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': ALPHA_DELTA.replace('title: Alpha', 'title: Renamed'),
      'elements/conflict.md': second.replace('The validator SHALL accept deltas provided by the test harness.', 'Alpha MUST do something different.'),
      'elements/root-rule.md': elementUnit({ identity: 'root', kind: 'project', parent: null, sections: '## ADDED Sections\n\n### Section: Independent\n\nRoot MUST remain.' }),
    });
    await fs.appendFile(path.join(source, 'elements/conflict.md'), Buffer.from([0x80]));
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([expect.objectContaining({ path: 'elements/conflict.md', message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') })]);
    expect(JSON.parse(result.stdout).entries).toEqual([
      ...(claimsDeclaration ? [] : [{ kind: 'element-declaration', identity: 'alpha.id', operation: 'MODIFIED' }]),
      { kind: 'section', identity: 'root#Independent', operation: 'ADDED' },
    ]);
  });

  it.each(['ordinary', 'business'])('defers missing %s Contract diagnostics only for the unreadable Section host', async format => {
    await fs.writeFile(path.join(testDir, '.xirang/model/metamodel/required.md'), `---\nentity: element-kind\nidentity: required\ncontract: required\n${format === 'business' ? 'contractFormat: business-specification\n' : ''}---\n`);
    const declaration = (identity: string) => elementUnit({ identity, kind: 'required' }).replace(/^---/, '---\noperation: ADDED');
    const file = 'elements/sections.md';
    const dir = await writeChangeDelta(testDir, 'c1', {
      'elements/covered.md': declaration('covered'), 'elements/empty.md': declaration('empty'),
      [file]: elementUnit({ identity: 'covered', sections: '## ADDED Sections\n\n### Section: Rule\n\nCovered MUST act.' }),
    });
    await fs.appendFile(path.join(dir, file), Buffer.from([0xff]));
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    const issues = JSON.parse(result.stderr).issues;
    expect(issues).toContainEqual(expect.objectContaining({ path: file, message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }));
    expect(issues).toContainEqual(expect.objectContaining({ identity: 'empty', message: expect.stringContaining('MISSING_REQUIRED_CONTRACT') }));
    expect(issues.filter((issue: { identity?: string }) => issue.identity?.split('#')[0] === 'covered')).toEqual([]);
  });

  it.each(['ADDED', 'MODIFIED', 'REMOVED', 'none'])('checks View and task references against an omitted %s Declaration', async operation => {
    const unit = elementUnit({ identity: 'new' });
    const source = await writeChangeDelta(testDir, 'c1', {
      'elements/new.md': operation === 'none' ? unit : unit.replace('---', `---\noperation: ${operation}`),
      'views/select.md': '---\nentity: authored-view\nidentity: select\noperation: ADDED\ninclude: [new, absent]\n---\n',
      'tasks.md': '## Goals\n\n- [ ] G1: Verify it\n  - Contract: `new` / Section "Rule"\n  - Contract: `alpha.id` / Section "Validator SHALL support alpha change deltas"\n  - Verify: The rules hold.\n',
    });
    await fs.appendFile(path.join(source, 'elements/new.md'), Buffer.from([0x80]));
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([
      expect.objectContaining({ path: 'elements/new.md', message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }),
      ...(operation === 'ADDED' ? ['absent'] : ['new', 'absent']).map(id => expect.objectContaining({
        path: 'views/select.md', message: expect.stringContaining(`undeclared Element ${id}`),
      })),
      ...(operation === 'ADDED' ? [] : [expect.objectContaining({ path: 'tasks.md', identity: 'new#Rule', message: expect.stringContaining('unknown-goal-contract') })]),
    ]);
  });

  it.each(['MODIFIED', 'REMOVED'])('distinguishes an omitted %s of an existing host from a missing Project Root', async operation => {
    const root = elementUnit({ identity: 'root', kind: 'project', parent: 'alpha.id' });
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/root.md'), root);
    const source = await writeChangeDelta(testDir, 'c1', { 'elements/root.md': elementUnit({ identity: 'root', kind: 'project', parent: null })
      .replace('---', `---\noperation: ${operation}`) });
    await fs.appendFile(path.join(source, 'elements/root.md'), Buffer.from([0x80]));
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('NON_UTF8_UNIT_CONTENT');
    expect(result.stderr.includes('MISSING_PROJECT_ROOT')).toBe(operation === 'REMOVED');
  });

  it.each(['formal', 'delta'])('locates each malformed %s Relationship before its identity is complete', async origin => {
    const file = 'relationships/links.yaml';
    const dir = origin === 'formal' ? path.join(testDir, '.xirang/model') : path.join(changesDir, 'c1');
    await fs.mkdir(path.join(dir, 'relationships'), { recursive: true });
    await fs.writeFile(path.join(dir, file), '# Edges\nrelationships:\n  - source: root\n    kind: uses\n\n  - { kind: uses, target: root }\n');
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([
      expect.objectContaining({ path: file, source: origin, line: 3, message: expect.stringContaining('relationships[0].target') }),
      expect.objectContaining({ path: file, source: origin, line: 6, message: expect.stringContaining('relationships[1].source') }),
    ]);
  });

  it('locates diagnostics grouped under a Contract at the Relationship source in direct, bulk and Change validation', async () => {
    const file = 'relationships/deps.yaml';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), 'relationships:\n  - source: alpha.id\n    kind: absent\n    target: root\n');
    for (const selection of [['alpha.id', '--type', 'contract'], ['--contracts'], ['--change', 'c1']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ path: file, identity: 'alpha.id\0absent\0root', message: expect.stringContaining('UNDECLARED_RELATIONSHIP_KIND') }));
    }
  });

  it('checks proven missing references but not references to a known omitted owner', async () => {
    const model = path.join(testDir, '.xirang/model');
    await fs.writeFile(path.join(model, 'views/parent.md'), Buffer.concat([Buffer.from(elementUnit({ identity: 'parent', sections: ALPHA_CONTRACT })), Buffer.from([0x80])]));
    await fs.writeFile(path.join(model, 'elements/alpha.id.md'), elementUnit({ identity: 'alpha.id', parent: 'parent', sections: ALPHA_CONTRACT }));
    await writeChangeDelta(testDir, 'c1', { 'elements/alpha.id.md': ALPHA_DELTA.replace('parent: root', 'parent: parent') });
    await fs.writeFile(path.join(model, 'elements/orphan.md'), elementUnit({ identity: 'orphan', parent: 'absent', sections: ALPHA_CONTRACT }));
    await fs.writeFile(path.join(model, 'views/known-bad.md'), '---\nentity: authored-view\nidentity: mixed\ninclude: [parent, absent]\n---\n');
    for (const selection of [['--change', 'c1'], ['--contracts']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      const issues = result.stderr.trim().split('\n').flatMap(report => JSON.parse(report).issues);
      expect(issues).toContainEqual(expect.objectContaining({ path: 'views/parent.md', message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }));
      expect(issues).toContainEqual(expect.objectContaining({ path: 'elements/orphan.md', message: expect.stringContaining('MISSING_PARENT') }));
      expect(issues).not.toContainEqual(expect.objectContaining({ message: expect.stringContaining('missing parent parent') }));
      if (selection[0] === '--change') {
        expect(issues).toContainEqual(expect.objectContaining({ message: expect.stringContaining('undeclared Element absent') }));
        expect(issues).not.toContainEqual(expect.objectContaining({ message: expect.stringContaining('undeclared Element parent') }));
      }
    }
  });

  it.each([true, false])('checks each duplicate Section’s own body (normative first: %s)', async normativeFirst => {
    const bodies = ['One MUST act.', 'No keyword.'];
    if (!normativeFirst) bodies.reverse();
    const file = 'elements/alpha.id.md';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), elementUnit({ identity: 'alpha.id',
      sections: ['## Specification', ...bodies.map(body => `### Section: Rule\n\n${body}`)].join('\n\n'),
    }));
    const result = await runCLI(['validate', 'alpha.id', '--type', 'contract', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([
      expect.objectContaining({ path: file, identity: 'alpha.id#Rule', message: expect.stringContaining('SHALL or MUST') }),
      expect.objectContaining({ path: file, identity: 'alpha.id#Rule', message: expect.stringContaining('DUPLICATE_SECTION_NAME') }),
    ]);
  });

  it('locates inherited multiple roots at their Formal units, not at a Delta that only edits a title', async () => {
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/other.md'), elementUnit({ identity: 'second', kind: 'project', parent: null }));
    await writeChangeDelta(testDir, 'c1', { 'elements/title.md': elementUnit({ identity: 'root', kind: 'project', parent: null, title: 'Retitled' })
      .replace('entity: element-declaration', 'operation: MODIFIED\nentity: element-declaration') });
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    const issues = JSON.parse(result.stderr).issues;
    expect(issues).toHaveLength(2);
    expect(issues).toEqual(expect.arrayContaining([['root', 'elements/root.md'], ['second', 'elements/other.md']].map(([identity, file]) =>
      expect.objectContaining({ source: 'formal', path: file, identity, message: expect.stringContaining('MULTIPLE_PROJECT_ROOTS') }))));
  });

  it('reports an ambiguous Contract once without assigning its Sections to an arbitrary file', async () => {
    const model = path.join(testDir, '.xirang/model');
    await fs.writeFile(path.join(model, 'elements/alpha.id.md'), elementUnit({ identity: 'alpha.id', sections: '## Specification\n\n### Section: Only here\n\nNo keyword.' }));
    await fs.writeFile(path.join(model, 'elements/z.md'), elementUnit({ identity: 'alpha.id' }));
    for (const selection of [['alpha.id', '--type', 'contract'], ['--contracts']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr)).toMatchObject({ id: 'alpha.id', issues: [
        { path: 'elements/z.md', message: expect.stringContaining('DUPLICATE_FORMAL_IDENTITY') },
      ] });
    }
  });

  it('prints the task source line in default text output', async () => {
    await writeChangeDelta(testDir, 'c1', { 'tasks.md': '## Goals\n\n- [ ] G1: Test.\n  - Other: Unknown field.\n' });
    const result = await runCLI(['validate', '--change', 'c1'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('tasks.md:4: unsupported-task-format');
  });

  it('resolves the complete quoted Section identity from a goal in Formal and Expected', async () => {
    const title = 'Policy "A"';
    const tasks = (name: string) => `## Goals\n\n- [ ] G1: Keep the policy.\n  - Contract: \`alpha.id\` / Section "${name}"\n  - Verify: Policy applies.\n`;
    const location = path.join(testDir, '.xirang/model/elements/alpha.id.md');
    const change = path.join(changesDir, 'c1');
    await fs.writeFile(location, elementUnit({ identity: 'alpha.id', sections: `## Specification\n\n### Section: ${title}\n\nAlpha MUST act.` }));
    await fs.writeFile(path.join(change, 'elements/alpha.id.md'), ALPHA_DELTA.replace('Validator SHALL support alpha change deltas', title + ' updated'));
    for (const name of [title, title + ' updated', title + ' absent']) {
      await fs.writeFile(path.join(change, 'tasks.md'), tasks(name));
      const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
      if (name.endsWith(' absent')) expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ identity: `alpha.id#${name}`, message: expect.stringContaining('unknown-goal-contract') }));
      else {
        expect(result.exitCode).toBe(0);
        if (name === title) expect(JSON.parse(result.stderr).issues).toEqual([
          expect.objectContaining({ level: 'WARNING', identity: `alpha.id#${title} updated` }),
        ]);
        else expect(result.stderr).toBe('');
      }
    }
  });

  it('locates a Kind error at its actual source in direct and bulk Contract validation', async () => {
    const file = 'views/noncanonical.md';
    const model = path.join(testDir, '.xirang/model');
    await fs.rename(path.join(model, 'metamodel/capability.md'), path.join(model, file));
    await fs.writeFile(path.join(model, file), '---\nentity: element-kind\nidentity: capability\ncontract: optional\nparents: [missing]\n---\n');
    for (const selection of [['alpha.id', '--type', 'contract'], ['--contracts']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({
        path: file, identity: 'capability', message: expect.stringContaining('UNRESOLVED_KIND_REFERENCE'),
      }));
    }
  });

  it('gives a usable Section Delta skeleton and authoring reference for a missing operation heading', async () => {
    const file = 'elements/alpha.id.md';
    await writeChangeDelta(testDir, 'c1', { [file]: ALPHA_DELTA.replace('## ADDED Sections\n', '') });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({ path: file, source: 'delta',
      message: expect.stringMatching(/xirang-semantic-authoring\.md[\s\S]*## ADDED Sections\s+### Section: [^\n]+\s+[^\n]*SHALL/),
    }));
  });

  it('ignores a same-identity View error when validating a Contract', async () => {
    const file = 'views/alpha.md';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), '---\nentity: authored-view\nidentity: alpha.id\ninclude: 42\n---\n');
    for (const selection of [['--contracts'], ['alpha.id', '--type', 'contract']]) {
      expect(await runCLI(['validate', ...selection, '--json'], { cwd: testDir })).toMatchObject({
        exitCode: 0, stdout: '', stderr: '',
      });
    }
    const change = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(change.exitCode).toBe(1);
    expect(JSON.parse(change.stderr).issues).toContainEqual(expect.objectContaining({
      path: file, identity: 'alpha.id', message: expect.stringContaining('INVALID_VIEW_INCLUDE'),
    }));
  });

  it('ignores an unrelated malformed Formal View in a clean --contracts run', async () => {
    await fs.writeFile(path.join(testDir, '.xirang/model/views/broken.md'), '---\nentity: authored-view\nidentity: [broken\n---\n\n```md\n## Specification\n```\n');
    expect(await runCLI(['validate', '--contracts', '--json'], { cwd: testDir })).toMatchObject({
      exitCode: 0, stdout: '', stderr: '',
    });
  });

  it('distinguishes incomplete bulk discovery from validation of a known Contract', async () => {
    const file = 'views/broken.md';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), Buffer.from([0x80]));
    const contract = path.join(testDir, '.xirang/model/elements/alpha.id.md');
    await fs.writeFile(contract, (await fs.readFile(contract, 'utf8')).replace(
      'The alpha module SHALL produce a deterministic response for validation.', 'The alpha module may answer.'));
    const issues = {
      contract: expect.objectContaining({ id: 'alpha.id', type: 'contract', issues: expect.arrayContaining([
        expect.objectContaining({ path: 'elements/alpha.id.md', identity: 'alpha.id#Alpha module SHALL produce deterministic output' }),
      ]) }),
      unreadable: expect.objectContaining({ issues: expect.arrayContaining([
        expect.objectContaining({ path: file, message: expect.stringContaining('NON_UTF8_UNIT_CONTENT') }),
      ]) }),
    };
    for (const args of [['alpha.id', '--type', 'contract'], ['--contracts'], ['--all']]) {
      const result = await runCLI(['validate', ...args, '--json'], { cwd: testDir });
      expect(result).toMatchObject({ exitCode: 1, stdout: '' });
      const reports = result.stderr.trim().split('\n').map(line => JSON.parse(line));
      expect(reports).toContainEqual(issues.contract);
      if (args[0] === '--all' || args[0] === '--contracts') expect(reports).toContainEqual(issues.unreadable);
      else expect(reports).not.toContainEqual(issues.unreadable);
      if (args[0] === '--all') expect(reports).toContainEqual(expect.objectContaining({ type: 'change', id: 'c1' }));
    }
  });

  it.each([
    ['Read [the guide](/guide "MUST").'],
    ['Read https://example.invalid/MUST.'],
    ['Read www.example.invalid/MUST.'],
    ['Contact MUST@example.invalid.'],
    ['Read the guide.\n\n#### Acceptance Case: Example outcome\n\nAlpha MUST keep the record.'],
  ])('does not count a keyword outside the Section’s own Formal prose (%j)', async body => {
    const formal = elementUnit({ identity: 'alpha.id', sections: `## Specification\n\n### Section: Reading\n\n${body}` });
    await fs.writeFile(path.join(testDir, '.xirang', 'model', 'elements', 'alpha.id.md'), formal);
    const result = await runCLI(['validate', 'alpha.id', '--type', 'contract', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({
      path: 'elements/alpha.id.md', identity: 'alpha.id#Reading', message: expect.stringContaining('Example:'),
    }));
  });

  it.each([
    ['an authored link label in a table', '| Example | Rule |\n| --- | --- |\n| https://example.invalid/guide | [Alpha MUST keep the record](/guide) |'],
    ['a reference to a local footnote', 'See the condition.[^condition]\n\n[^condition]: Alpha MUST keep the record.'],
  ])('counts %s as Section prose', async (_description, body) => {
    const sections = `## Specification\n\n### Section: Reading\n\n${body}`;
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'), elementUnit({ identity: 'alpha.id', sections }));
    expect(await runCLI(['validate', 'alpha.id', '--type', 'contract'], { cwd: testDir })).toMatchObject({
      exitCode: 0, stdout: '', stderr: '',
    });
  });

  it.each([
    ['ADDED', 'Alpha module SHALL produce deterministic output', 'MODIFIED'],
    ['MODIFIED', 'New rule', 'ADDED'],
  ])('suggests the valid operation when %s cannot map a Section', async (operation, section, suggested) => {
    const file = 'elements/alpha.id.md';
    const unit = elementUnit({ identity: 'alpha.id', sections: `## ${operation} Sections\n\n### Section: ${section}\n\nRoot SHALL preserve behavior.` });
    await writeChangeDelta(testDir, 'c1', { [file]: unit });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toContainEqual(expect.objectContaining({
      path: file, identity: `alpha.id#${section}`, message: expect.stringContaining(`Use ## ${suggested} Sections`),
    }));
  });

  it('accepts a no-delta change carrying the .delta-noop marker', async () => {
    await fs.mkdir(path.join(changesDir, 'c-nodelta'), { recursive: true });
    await fs.writeFile(path.join(changesDir, 'c-nodelta', 'proposal.md'), '# No Delta\n\n## Why\nMarker-only change.\n', 'utf-8');
    await fs.writeFile(path.join(changesDir, 'c-nodelta', '.delta-noop'), '', 'utf-8');

    const result = await runCLI(['validate', '--change', 'c-nodelta', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(0);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe('');
  });

  it('reports a no-delta change without the .delta-noop marker', async () => {
    await fs.mkdir(path.join(changesDir, 'c-empty'), { recursive: true });
    await fs.writeFile(path.join(changesDir, 'c-empty', 'proposal.md'), '# Empty\n\n## Why\nEmpty change.\n', 'utf-8');

    const result = await runCLI(['validate', '--change', 'c-empty', '--json'], { cwd: testDir });
    const json = JSON.parse(result.stderr.trim());
    expect(result.stdout).toBe('');
    expect(json.issues.some((issue: { message: string }) => issue.message.includes('at least one delta'))).toBe(true);
  });

  it('validates explicit --change with the same semantics as the positional form', async () => {
    const positional = await runCLI(['validate', 'c1', '--type', 'change', '--json'], { cwd: testDir });
    const explicit = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });

    expect(explicit.exitCode).toBe(positional.exitCode);
    expect(explicit).toMatchObject({ stdout: '', stderr: '' });
    expect(positional).toMatchObject({ stdout: '', stderr: '' });
  });

  it('accepts removing an Element together with its complete Contract', async () => {
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: alpha.id\n---\n',
    });

    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });

    expect(result.exitCode).toBe(0);
    expect(result).toMatchObject({ stdout: '', stderr: '' });
  });

  it.each([
    ['Alpha summary', 0],
    ['Unstated change to the definition', 1],
  ])('validates a navigation-only declaration against Formal (%s)', async (definition, exitCode) => {
    const unit = 'elements/alpha.id.md';
    const delta = ALPHA_DELTA.split('\n## ADDED Sections')[0]
      .replace('operation: MODIFIED\n', '').replace('definition: Alpha summary', `definition: ${definition}`);
    await writeChangeDelta(testDir, 'c1', { [unit]: delta });
    const commands = [
      ['validate', '--change', 'c1', '--preview', '--json'],
      ['arch', 'validate', '--change', 'c1', '--json'],
      ['show', 'c1', '--json'],
      ['show', 'c1', '--review', '--json'],
    ];
    for (const command of commands) {
      const result = await runCLI(command, { cwd: testDir });
      expect(result.exitCode, command.join(' ')).toBe(exitCode);
      if (exitCode) expect(result.stderr, command.join(' ')).toContain('MISSING_OPERATION');
      else {
        expect(result.stderr, command.join(' ')).toBe('');
        if (command[0] === 'validate') expect(JSON.parse(result.stdout).entries).toEqual([]);
      }
    }
  });

  it('previews a leading-dot Delta filename as an ordinary added Element', async () => {
    const source = ALPHA_DELTA.split('\n## ADDED Sections')[0]
      .replace('operation: MODIFIED', 'operation: ADDED').replace('identity: alpha.id', 'identity: .alpha');
    await writeChangeDelta(testDir, 'dot-element', { 'elements/.alpha.md': source, 'proposal.md': '# Dot Element' });
    const result = await runCLI(['validate', '--change', 'dot-element', '--preview', '--json'], { cwd: testDir });
    expect(result).toMatchObject({ exitCode: 0, stderr: '' });
    expect(JSON.parse(result.stdout).entries).toEqual([{ kind: 'element-declaration', identity: '.alpha', operation: 'ADDED' }]);
  });

  it('rejects prose that cannot be attributed to an operation or a Section', async () => {
    const delta = ALPHA_DELTA.replace('## ADDED Sections\n', '## ADDED Sections\n- ### Section: Omitted\nUnscoped content.\n');
    await writeChangeDelta(testDir, 'c1', { 'elements/alpha.id.md': delta });
    const result = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('UNSCOPED_SECTION_CONTENT');
  });

  it('shows a concise effective preview without partitions and without writing the artifact', async () => {
    const human = await runCLI(['validate', '--change', 'c1', '--preview'], { cwd: testDir });
    const jsonResult = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });

    expect(human.exitCode).toBe(0);
    expect(human.stdout).toContain('Change: c1');
    expect(human.stdout).toContain('Semantic Delta');
    expect(human.stdout).not.toMatch(/^Specs$/m);
    expect(jsonResult.exitCode).toBe(0);
    const json = JSON.parse(jsonResult.stdout);
    expect(json.summary).toBeDefined();
    expect(json.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'section', operation: 'ADDED' }),
    ]));
    expect(json.entries[0]).not.toHaveProperty('before');
    expect(json.entries[0]).not.toHaveProperty('scope');
    await expect(fs.access(path.join(changesDir, 'c1', 'effective-change.md'))).rejects.toThrow();
  });

  it('no longer accepts the removed --artifacts option', async () => {
    const result = await runCLI(['validate', '--change', 'c1', '--artifacts', 'specs'], { cwd: testDir });

    expect(result.exitCode).toBe(1);
    expect(`${result.stdout}\n${result.stderr}`).toContain("unknown option '--artifacts'");
  });

  it('directs invalid changes to structured validation output without referencing diff', async () => {
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': ALPHA_DELTA.replace('The validator SHALL accept deltas provided by the test harness.', 'No normative keyword here.'),
    });

    const result = await runCLI(['validate', '--change', 'c1'], { cwd: testDir });

    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('elements/alpha.id.md');
    expect(result.stderr).not.toContain('xirang diff');

    const preview = await runCLI(['validate', '--change', 'c1', '--preview'], { cwd: testDir });
    expect(preview.exitCode).toBe(1);
    expect(preview.stdout).toContain('Status: Failed');
    expect(preview.stdout).toContain('+ section alpha.id#Validator SHALL support alpha change deltas');
    expect(preview.stdout).not.toContain('SECTION_NO_NORMATIVE_KEYWORD');
    expect(preview.stderr).toContain('SECTION_NO_NORMATIVE_KEYWORD');
  });

  it.each([
    ['### Section: ###', 'MALFORMED_SECTION_HEADER'],
    ['#### Acceptance Case:', 'MALFORMED_ACCEPTANCE_CASE_HEADER'],
  ])('rejects %j as structure in both Formal and Delta without crediting its prose', async (marker, code) => {
    const section = `### Section: Earlier\n\nAn ordinary sentence.\n\n${marker}\n\nAlpha MUST not contribute this text.`;
    const declaration = { identity: 'alpha.id', title: 'Alpha', definition: 'Alpha summary' };
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'),
      elementUnit({ ...declaration, sections: `## Specification\n\n${section}` }));
    const formal = await runCLI(['validate', 'alpha.id', '--type', 'contract', '--json'], { cwd: testDir });
    expect(formal.exitCode).toBe(1);
    expect(JSON.parse(formal.stderr).issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'elements/alpha.id.md', line: 16, message: expect.stringContaining(code) }),
      expect.objectContaining({ identity: 'alpha.id#Earlier', message: expect.stringContaining('must contain SHALL or MUST') }),
    ]));

    await fs.writeFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'),
      elementUnit({ ...declaration, sections: ALPHA_CONTRACT }));
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': elementUnit({ ...declaration, sections: `## ADDED Sections\n\n${section}` }).replaceAll('\n', '\r\n'),
    });
    const delta = await runCLI(['validate', '--change', 'c1', '--preview', '--json'], { cwd: testDir });
    expect(delta.exitCode).toBe(1);
    expect(JSON.parse(delta.stderr).issues).toContainEqual(
      expect.objectContaining({ path: 'elements/alpha.id.md', line: 16, message: expect.stringContaining(code) }),
    );
    if (code === 'MALFORMED_ACCEPTANCE_CASE_HEADER') {
      expect(JSON.parse(delta.stdout).entries).toEqual([]);
    } else {
      expect(JSON.parse(delta.stderr).issues).toContainEqual(expect.objectContaining({
        identity: 'alpha.id#Earlier', message: expect.stringContaining('SECTION_NO_NORMATIVE_KEYWORD'),
      }));
    }
  });

  it.each(['ADDED/ADDED/ADDED', 'MODIFIED/MODIFIED', 'REMOVED/REMOVED', 'ADDED/REMOVED'])('reports one located conflict for %s on the same Section', async sequence => {
    const file = 'elements/alpha.id.md';
    const sections = sequence.split('/').flatMap((op, i, ops) => [
      ...(op === ops[i - 1] ? [] : [`## ${op} Sections`]), `### Section: A${op === 'REMOVED' ? '' : '\n\nAlpha MUST act.'}`,
    ]).join('\n\n');
    await writeChangeDelta(testDir, 'c1', { [file]: elementUnit({ identity: 'alpha.id', sections }) });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([expect.objectContaining({
      level: 'ERROR', source: 'delta', path: file, identity: 'alpha.id#A', message: expect.stringContaining('CONFLICTING_OPERATIONS'),
    })]);
  });

  it('reports an empty operation once at its heading', async () => {
    const file = 'elements/alpha.id.md';
    const source = elementUnit({ identity: 'alpha.id', sections: '## REMOVED Sections' });
    await writeChangeDelta(testDir, 'c1', { [file]: source });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues).toEqual([expect.objectContaining({
      path: file, line: source.split('\n').indexOf('## REMOVED Sections') + 1, message: expect.stringContaining('EMPTY_OPERATION_BLOCK'),
    })]);
  });

  it('reports one actionable diagnostic on a retired operation heading', async () => {
    const file = 'elements/alpha.id.md';
    await writeChangeDelta(testDir, 'c1', { [file]: ALPHA_DELTA.replace('## ADDED Sections', '## RENAMED Sections') });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues.filter((item: { line?: number }) => item.line === 11)).toEqual([
      expect.objectContaining({ path: file, message: expect.stringMatching(/UNSUPPORTED_OPERATION:.*REMOVED old Section plus ADDED/) }),
    ]);
  });

  it('reports an operation header once at its absolute file line', async () => {
    const file = 'elements/alpha.id.md';
    await writeChangeDelta(testDir, 'c1', { [file]: elementUnit({ identity: 'alpha.id',
      sections: 'ADDED Sections\n--------------\n\n### Section: New\n\nRoot SHALL keep the record.',
    }) });
    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stderr).issues.filter((item: { line?: number }) => item.line === 10)).toEqual([
      expect.objectContaining({ path: file, message: expect.stringMatching(/^MALFORMED_SECTION_OPERATION_HEADER:/) }),
    ]);
  });

  it.each(['missing-change', 'retired', 'archive'])('rejects inactive explicit Change %j without a preview', async id => {
    await writeChangeDelta(testDir, 'archive/2026-01-01-retired', { 'proposal.md': '# Retired' });
    for (const args of [['--change', id], [id, '--type', 'change']]) {
      const result = await runCLI(['validate', ...args, '--preview'], { cwd: testDir });
      expect(result).toMatchObject({ exitCode: 1, stdout: '', stderr: expect.stringContaining(`Unknown change '${id}'`) });
    }
  });

  it('validates all with --all and outputs JSON summary', async () => {
    const result = await runCLI(['validate', '--all', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(0);
    expect(result).toMatchObject({ stdout: '', stderr: '' });
  });

  it.each([1, 2])('caps overlapping Change validation at --concurrency %s', async limit => {
    const roots = new Set(['alpha.id', 'c1'].map(id => path.join(changesDir, id)));
    const lstat = fs.lstat;
    let jobs = 0;
    let active = 0;
    let peak = 0;
    const inspect = vi.spyOn(fs, 'lstat').mockImplementation(async (location, options) => {
      if (typeof location !== 'string' || !roots.has(location)) return lstat(location, options);
      jobs++;
      peak = Math.max(peak, ++active);
      try {
        await new Promise<void>(resolve => setImmediate(resolve));
        return await lstat(location, options);
      } finally {
        active--;
      }
    });
    try {
      const result = await runCLI(['validate', '--changes', '--json', '--concurrency', String(limit)], {
        cwd: testDir, env: { XIRANG_CONCURRENCY: '2' },
      });
      expect(result).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
      expect(jobs).toBe(2);
      expect(peak).toBe(limit);
    } finally {
      inspect.mockRestore();
    }
  });

  it('keeps invalid active Changes and Formal Contracts in their selected bulk scopes, never the archive', async () => {
    const nonNormative = ALPHA_DELTA.replace('The validator SHALL accept deltas provided by the test harness.', 'No normative keyword here.');
    await writeChangeDelta(testDir, 'c1', { 'elements/alpha.id.md': nonNormative });
    await writeChangeDelta(testDir, 'archive', { 'proposal.md': '# Archive directory', 'elements/alpha.id.md': nonNormative });
    await writeChangeDelta(testDir, 'archive/2026-01-01-retired', { 'proposal.md': '# Retired', 'elements/alpha.id.md': nonNormative });
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'), elementUnit({
      identity: 'alpha.id', title: 'Alpha', definition: 'Alpha summary',
      sections: ALPHA_CONTRACT.replace('The alpha module SHALL produce a deterministic response for validation.', 'No normative keyword here.'),
    }));

    const change = { id: 'c1', type: 'change' };
    const contract = { id: 'alpha.id', type: 'contract' };
    for (const [flag, expected] of [['--all', [contract, change]], ['--changes', [change]], ['--contracts', [contract]]] as const) {
      const result = await runCLI(['validate', flag, '--json'], { cwd: testDir });
      expect(result).toMatchObject({ exitCode: 1, stdout: '' });
      const items = result.stderr.trim().split('\n').map(line => JSON.parse(line)).map(({ id, type }) => ({ id, type }));
      expect(items).toEqual(expected);
    }
  });

  describe.each(['Delta', 'Formal'])('%s validation', source => {
    it.each(['  ', '\\'])('does not hide a malformed Section header after a Markdown hard break (%j)', async hardBreak => {
      const file = 'elements/alpha.id.md';
      const formal = source === 'Formal';
      const selection = formal ? ['alpha.id', '--type', 'contract'] : ['--change', 'c1'];
      const location = path.join(formal ? path.join(testDir, '.xirang/model') : path.join(changesDir, 'c1'), file);
      const sections = `${formal ? '## Specification' : '## ADDED Sections'}\n\n### Section: A\n\nDetails:${hardBreak}\n###Section: B\nB MUST apply.`;
      const unit = elementUnit({ identity: 'alpha.id', title: 'Alpha', definition: 'Alpha summary', sections });
      await fs.writeFile(location, unit);
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      expect(JSON.parse(result.stderr).issues).toEqual(expect.arrayContaining([
        expect.objectContaining({ path: file, line: unit.split('\n').indexOf('###Section: B') + 1, message: expect.stringContaining('MALFORMED_SECTION_HEADER') }),
        expect.objectContaining({ identity: 'alpha.id#A', message: expect.stringContaining('must contain SHALL or MUST') }),
      ]));
      await fs.writeFile(location, unit.replace('###Section: B\n', ''));
      expect(await runCLI(['validate', ...selection, '--json'], { cwd: testDir })).toMatchObject({ exitCode: 0, stderr: '' });
    });
  });

  it('discovers an ordinary Formal Contract even when every Section marker is malformed', async () => {
    const file = 'elements/alpha.id.md';
    await fs.writeFile(path.join(testDir, '.xirang/model', file), elementUnit({ identity: 'alpha.id',
      sections: '## Specification\n\n### Section: ###\n\nNo valid Section follows.',
    }));
    await fs.rm(path.join(changesDir, 'alpha.id'), { recursive: true });
    for (const selection of [['--contracts'], ['alpha.id']]) {
      const result = await runCLI(['validate', ...selection, '--json'], { cwd: testDir });
      expect(result.exitCode).toBe(1);
      const report = JSON.parse(result.stderr);
      expect(report).toMatchObject({ id: 'alpha.id', type: 'contract' });
      expect(report.issues).toContainEqual(expect.objectContaining({ path: file, message: expect.stringContaining('MALFORMED_SECTION_HEADER') }));
    }
  });

  it('validates one Element Contract with --type contract', async () => {
    const result = await runCLI(['validate', 'alpha.id', '--type', 'contract', '--json'], { cwd: testDir });

    expect(result.exitCode).toBe(0);
    expect(result).toMatchObject({ stdout: '', stderr: '' });
  });

  it.each([
    ['--specs'],
    ['alpha.id', '--type', 'spec'],
  ])('rejects the removed spec validation form: %s', async (...args) => {
    const result = await runCLI(['validate', ...args], { cwd: testDir });

    expect(result.exitCode).not.toBe(0);
  });

  it('suggests the closest Contract when an explicit Contract identity is unknown', async () => {
    const result = await runCLI(['validate', 'alpha.i', '--type', 'contract', '--json'], { cwd: testDir });
    expect(result).toMatchObject({ exitCode: 1, stdout: '' });
    expect(JSON.parse(result.stderr)).toMatchObject({ id: 'alpha.i', type: 'contract', issues: [
      expect.objectContaining({ message: expect.stringContaining('Did you mean: alpha.id?') }),
    ] });
  });

  it('offers a minimal Contract and the shared writing reference when an ordinary Kind requires one', async () => {
    const kind = path.join(testDir, '.xirang/model/metamodel/capability.md');
    await fs.writeFile(kind, (await fs.readFile(kind, 'utf8')).replace('contract: optional', 'contract: required'));
    await fs.writeFile(path.join(testDir, '.xirang/model/elements/alpha.id.md'), elementUnit({ identity: 'alpha.id' }));
    const result = await runCLI(['validate', 'alpha.id', '--type', 'contract', '--json'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    for (const issue of JSON.parse(result.stderr).issues) {
      expect(issue).toMatchObject({ identity: 'alpha.id', path: 'elements/alpha.id.md' });
      expect(issue.message).toContain('.xirang/references/xirang-semantic-authoring.md');
      expect(issue.message).toContain('## Specification\n\n### Section: ');
      expect(issue.message).toContain('SHALL');
    }
    expect(JSON.parse(result.stderr).issues.some((issue: { message: string }) => issue.message.includes('MISSING_REQUIRED_CONTRACT'))).toBe(true);
  });

  it('errors on ambiguous item names and suggests type override', async () => {
    const result = await runCLI(['validate', 'alpha.id'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('Ambiguous item');
    expect(result.stderr).toContain('Pass --type change|contract.');
  });

  it('does not register the removed acceptanceCase-labels command', async () => {
    const result = await runCLI(['acceptanceCase-labels', 'c1', '--preview'], { cwd: testDir });

    expect(result.exitCode).not.toBe(0);
    expect(`${result.stdout}\n${result.stderr}`).toContain("unknown command 'acceptanceCase-labels'");
  });

  it('rejects RENAMED Sections with REMOVED plus ADDED guidance', async () => {
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': [
        '---', 'operation: MODIFIED', 'entity: element-declaration', 'identity: alpha.id',
        'kind: capability', 'parent: root', 'title: Alpha', 'definition: Alpha summary', '---', '',
        '## RENAMED Sections', '',
        'FROM: ### Section: Alpha module SHALL produce deterministic output',
        'TO: ### Section: Alpha module SHALL produce renamed output',
        '',
      ].join('\n'),
    });

    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });

    expect(result.exitCode).toBe(1);
    const output = `${result.stdout}\n${result.stderr}`;
    expect(output).toContain('RENAMED Sections is unsupported');
    expect(output).toContain('REMOVED old Section plus ADDED new Section');
  });

  it('reports notation issues at the actual Element unit path', async () => {
    await writeChangeDelta(testDir, 'c1', {
      'elements/alpha.id.md': ALPHA_DELTA.replace('The validator SHALL accept deltas provided by the test harness.', 'No normative keyword here.'),
    });

    const result = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });

    expect(result.exitCode).toBe(1);
    const issues = JSON.parse(result.stderr).issues as Array<{ path: string }>;
    expect(issues.some(issue => issue.path === 'elements/alpha.id.md')).toBe(true);
    expect(issues.every(issue => issue.path !== 'architecture-delta.c4')).toBe(true);
  });

  it('reports model warnings on stderr and fails strict mode without requiring a preview', async () => {
    const kind = path.join(testDir, '.xirang/model/metamodel/capability.md');
    await fs.rename(kind, path.join(testDir, '.xirang/model/views/capability.md'));
    const regular = await runCLI(['validate', '--change', 'c1', '--json'], { cwd: testDir });
    expect(regular.exitCode).toBe(0);
    expect(regular.stdout).toBe('');
    expect(JSON.parse(regular.stderr).issues).toContainEqual(expect.objectContaining({ level: 'WARNING' }));
    const strict = await runCLI(['validate', '--change', 'c1', '--strict', '--json'], { cwd: testDir });
    expect(strict.exitCode).toBe(1);
    expect(strict.stdout).toBe('');
    expect(JSON.parse(strict.stderr).issues).toContainEqual(expect.objectContaining({ level: 'WARNING' }));

    for (const [flags, exitCode, status] of [[[], 0, 'Passed'], [['--strict'], 1, 'Failed']] as const) {
      const preview = await runCLI(['validate', 'c1', '--type', 'change', '--preview', ...flags], { cwd: testDir });
      expect(preview.exitCode).toBe(exitCode);
      expect(preview.stdout).toContain(`Status: ${status}`);
      expect(preview.stdout).toContain('+ section alpha.id#Validator SHALL support alpha change deltas');
    }
  });

  it('accepts change proposals saved with CRLF line endings', async () => {
    const changeId = 'crlf-change';
    const toCrlf = (segments: string[]) => segments.join('\n').replace(/\n/g, '\r\n');

    await fs.mkdir(path.join(changesDir, changeId), { recursive: true });
    await fs.writeFile(path.join(changesDir, changeId, 'proposal.md'), toCrlf([
      '# CRLF Proposal',
      '',
      '## Why',
      'This change verifies validation works with Windows line endings.',
      '',
      '## What Changes',
      '- **alpha:** Ensure validation passes on CRLF files',
    ]), 'utf-8');
    await writeChangeDelta(testDir, changeId, { 'elements/alpha.id.md': ALPHA_DELTA.replace(/\n/g, '\r\n') });

    const result = await runCLI(['validate', changeId], { cwd: testDir });
    expect(result.exitCode).toBe(0);
  });

  it('uses the selector in a TTY unless --no-interactive is passed', async () => {
    const stdin = process.stdin;
    const original = Object.getOwnPropertyDescriptor(stdin, 'isTTY');
    Object.defineProperty(stdin, 'isTTY', { configurable: true, value: true });
    const prompt = vi.mocked(select).mockResolvedValue('changes');
    const options = { cwd: testDir, env: { CI: undefined, XIRANG_INTERACTIVE: undefined } };
    try {
      expect(await runCLI(['validate', '--json'], options)).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
      expect(prompt).toHaveBeenCalledWith(expect.objectContaining({ message: 'What would you like to validate?' }));
      const direct = await runCLI(['validate', 'c1', '--json', '--preview'], options);
      expect(JSON.parse(direct.stdout).entries).toHaveLength(1);
      prompt.mockResolvedValueOnce('one').mockResolvedValueOnce({ type: 'change', id: 'c1' });
      expect(await runCLI(['validate', '--json', '--preview'], options)).toMatchObject({ exitCode: 0, stdout: direct.stdout, stderr: '' });
      prompt.mockClear();
      expect(await runCLI(['validate', '--no-interactive'], options)).toMatchObject({
        exitCode: 1, stdout: '', stderr: expect.stringContaining('Nothing to validate'),
      });
      expect(prompt).not.toHaveBeenCalled();
    } finally {
      prompt.mockReset();
      if (original) Object.defineProperty(stdin, 'isTTY', original);
      else Reflect.deleteProperty(stdin, 'isTTY');
    }
  });
});
