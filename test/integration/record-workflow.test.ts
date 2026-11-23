import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { elementUnit, minimalModel, writeChangeDelta, writeProjectModel } from '../helpers/model-fixture.js';

const cli = path.resolve('bin/xirang.js');
const roots: string[] = [];
afterEach(async () => { while (roots.length) await fs.rm(roots.pop()!, { recursive: true, force: true }); });
async function workspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-record-flow-'));
  roots.push(root);
  return root;
}
function run(root: string, args: string[], status = 0): any {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', XIRANG_INTERACTIVE: '0' } });
  expect(result.status, result.stderr || result.stdout).toBe(status);
  if (status !== 0) {
    expect(result.stdout).toBe('');
    return JSON.parse(result.stderr);
  }
  expect(result.stderr).toBe('');
  if (!args.includes('--json')) return result.stdout;
  return result.stdout ? JSON.parse(result.stdout) : undefined;
}
async function input(root: string, name: string, data: unknown) {
  const file = path.join(root, name);
  await fs.writeFile(file, JSON.stringify(data));
  return file;
}

describe('built Record CLI workflow', () => {
  it.each(['LF', 'CRLF'] as const)('promotes exact Build source bytes with %s and retains them in history', async eol => {
    const root = await workspace();
    const payload = await input(root, 'payload.json', { schemaVersion: 4, context: 'build', entries: [
      { identity: 'scope', nature: 'normative', decision: 'accepted', content: 'A confirmed project root scope.' },
      { identity: 'future', nature: 'normative', decision: 'pending', content: 'Future independent direction' },
    ] });
    const filename = 'initial-build.md';
    expect(run(root, ['record', 'create', filename, '--from', payload, '--json'])).toBeUndefined();
    const source = path.join(root, '.xirang/records', filename);
    if (eol === 'CRLF') await fs.writeFile(source, (await fs.readFile(source, 'utf8')).replaceAll('\n', '\r\n'));
    const bytes = await fs.readFile(source);
    run(root, ['candidate', 'init', '--from', 'clean', '--json']);
    const definition = path.join(root, '.xirang/candidate/elements/project.root.md');
    await fs.writeFile(definition, (await fs.readFile(definition, 'utf8')).replace(/^definition:.*$/m, 'definition: "Cafe\\u0301"'));
    expect(run(root, ['candidate', 'validate', '--json']).reviewDigest).toBeDefined();
    const quote = 'Cafe\u0301';
    const coverage = await input(root, 'coverage.json', { entries: [
      { identity: 'future', result: 'pending', affectsTarget: false, reason: 'Independent future work at cafe\u0301: a \"quoted\" emoji ☕️ and slash \\.' },
      { identity: 'scope', result: 'covered', details: [{ detail: 'scope of cafe\u0301', location: { element: 'project.root' }, quote }] },
    ] });
    expect(run(root, ['record', 'coverage', filename, '--candidate', '--from', coverage, '--json'])).toBeUndefined();
    const receipt = await fs.readFile(path.join(root, '.xirang/candidate/record-coverage.json'), 'utf8');
    expect(JSON.parse(receipt).entries).toEqual(JSON.parse(await fs.readFile(coverage, 'utf8')).entries);
    expect(receipt).toBe(receipt.normalize('NFC'));
    expect(await fs.readFile(source)).toEqual(bytes);
    await fs.copyFile(source, path.join(root, '.xirang', 'candidate', 'record-source.md'));
    const validation = run(root, ['candidate', 'validate', '--json']);
    expect(Object.keys(validation)).toEqual(['reviewDigest']);
    const details = run(root, ['candidate', 'validate', '--details', '--json']);
    expect(details.reviewDigest).toBe(validation.reviewDigest);
    expect(details.comparison.baseline).toBe('absent');
    const rejected = run(root, ['candidate', 'promote', '--digest', '0'.repeat(64), '--json'], 1);
    expect(rejected.message).toMatch(/digest mismatch/i);
    expect(rejected.message).toMatch(/no active Build Record was removed/i);
    expect(await fs.readFile(source)).toEqual(bytes);
    const promotion = run(root, ['candidate', 'promote', '--digest', validation.reviewDigest, '--json']);
    expect(promotion.record).toEqual({ filename, status: 'removed' });
    expect(await fs.readFile(path.join(root, promotion.historyPath, 'record-source.md'))).toEqual(bytes);
    await expect(fs.access(path.join(root, promotion.historyPath, 'record-coverage.json'))).resolves.toBeUndefined();
    expect(run(root, ['record', 'list', '--json'])).toEqual({ records: [] });
  });

  it('queries drift as data, rebases with partial CLI updates and keeps the bound Record active through status', async () => {
    const root = await workspace();
    await writeProjectModel(root, minimalModel());
    const filename = 'root-scope.md';
    const entries = [{ identity: 'boundary', nature: 'normative', decision: 'accepted', content: 'Target root boundary.' }];
    const payload = await input(root, 'payload.json', { schemaVersion: 4, context: 'change', relatedIdentities: ['root'], entries });
    run(root, ['record', 'create', filename, '--from', payload, '--json']);
    await fs.writeFile(path.join(root, '.xirang/model/elements/root.md'), elementUnit({ identity: 'root', kind: 'project', parent: null, title: 'Root', definition: 'Concurrent definition.' }));
    expect(run(root, ['record', 'status', filename, '--json'])).toMatchObject({ drift: 'relevant-drift', changed: expect.arrayContaining(['element:root']) });
    expect(run(root, ['record', 'validate', filename, '--json'], 1).code).toBe('INVALID_RECORD');
    const patch = await input(root, 'patch.json', { entries: { upsert: entries } });
    expect(run(root, ['record', 'update', filename, '--from', patch, '--json'])).toBeUndefined();
    expect(run(root, ['record', 'status', filename, '--json']).drift).toBe('fresh');
    run(root, ['record', 'validate', filename, '--json']);
    const directory = await writeChangeDelta(root, 'root-change', {
      'proposal.md': '## Why\n\nThe confirmed root definition becomes canonical.\n\n## What Changes\n\n- Update root scope.\n',
      'elements/root.md': `---\noperation: MODIFIED\n${elementUnit({ identity: 'root', kind: 'project', parent: null, title: 'Root', definition: 'Target root definition.' }).slice(4)}`,
    });
    const coverage = await input(root, 'coverage.json', { entries: [{ identity: 'boundary', result: 'covered', details: [{ detail: 'boundary', location: { element: 'root' }, quote: 'Target root definition.' }] }] });
    run(root, ['record', 'bind', filename, '--change', 'root-change', '--json']);
    expect(run(root, ['record', 'list', '--json'])).toEqual({ records: [{ filename, context: 'change', change: 'root-change' }] });
    const status = () => run(root, ['status', '--change', 'root-change', '--no-quality', '--json']);
    const before = status();
    expect(before.records).toEqual([{ filename, coverage: 'missing' }]);
    run(root, ['record', 'coverage', filename, '--change', 'root-change', '--from', coverage, '--json']);
    expect(status()).toEqual({ ...before, records: [{ filename, coverage: 'current' }] });
    const statusLines = () => run(root, ['status', '--change', 'root-change', '--no-quality']).split(/\r?\n/)
      .filter((line: string) => line.startsWith('Record '));
    expect(statusLines()).toEqual([`Record ${filename}: current`]);
    const formal = path.join(root, '.xirang/model/elements/root.md');
    const baseline = await fs.readFile(formal);
    await fs.writeFile(formal, elementUnit({ identity: 'root', kind: 'project', parent: null, title: 'Root', definition: 'Further related drift.' }));
    expect(statusLines()).toEqual([`Record ${filename}: current (relevant drift: root)`]);
    await fs.writeFile(formal, baseline);
    const receipt = path.join(directory, 'records', 'root-scope.coverage.json');
    await fs.unlink(receipt);
    await fs.mkdir(receipt);
    const { records: _records, ...artifactsOnly } = before;
    expect(run(root, ['status', '--change', 'root-change', '--no-quality', '--no-records', '--json'])).toEqual(artifactsOnly);
    expect(run(root, ['validate', '--change', 'root-change', '--json'])).toBeUndefined();
  });

  it.each(['unchanged', 'renamed-before', 'staged-binding-before-rename', 'renamed-after'] as const)('delivers an initially tracked Record (%s) through Worktree archive, merge and cleanup', async mode => {
    const root = await workspace();
    const destination = await workspace();
    const git = (...args: string[]): string => {
      const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
      expect(result.status, result.stderr).toBe(0);
      return result.stdout;
    };
    await writeProjectModel(root, minimalModel());
    git('init');
    await fs.writeFile(path.join(root, '.gitattributes'), '* text=auto eol=lf\n');
    git('add', '.gitattributes', '.xirang/model');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Formal model');
    const change = 'root-change';
    const changeDir = await writeChangeDelta(root, change, {
      'proposal.md': '## Why\n\nThe confirmed root definition becomes canonical.\n\n## What Changes\n\n- Update root scope.\n',
      'elements/root.md': `---\noperation: MODIFIED\n${elementUnit({ identity: 'root', kind: 'project', parent: null, definition: 'A confirmed boundary.' }).slice(4)}`,
    });
    const originalName = 'handoff.md';
    const renamedName = mode === 'unchanged' ? originalName : 'handoff-new.md';
    const beforeIsolation = mode === 'renamed-before' || mode === 'staged-binding-before-rename';
    const stagedBinding = mode === 'staged-binding-before-rename';
    const filename = beforeIsolation ? renamedName : originalName;
    const ignored = 'ignored.md';
    const keep = 'unrelated.md';
    const payload = await input(root, 'payload.json', { schemaVersion: 4, context: 'change', entries: [
      { identity: 'boundary', nature: 'normative', decision: 'accepted', content: 'A confirmed boundary.' },
    ] });
    const coverage = await input(root, 'coverage.json', { entries: [{ identity: 'boundary', result: 'covered', details: [
      { detail: 'boundary', location: { element: 'root' }, quote: 'A confirmed boundary.' },
    ] }] });
    for (const file of [originalName, ignored, keep]) {
      run(root, ['record', 'create', file, '--from', payload, '--json']);
      if (file !== keep && !(file === originalName && stagedBinding)) {
        run(root, ['record', 'bind', file, '--change', change, '--json']);
        run(root, ['record', 'coverage', file, '--change', change, '--from', coverage, '--json']);
      }
    }
    const status = (directory: string) => run(directory, ['status', '--change', change, '--no-quality', '--json']).records;
    const relative = (file: string) => path.join('.xirang', 'records', file);
    await fs.writeFile(path.join(root, '.gitignore'), `${relative(ignored).split(path.sep).join('/')}\n`);
    git('add', '--', '.gitignore', relative(originalName), relative(keep));
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Tracked Record');
    const baseCommit = git('rev-parse', 'HEAD').trim();
    const routesTo = (blob: string) => blob.split('---')[1]?.split(/\r?\n/).includes(`change: ${change}`) ?? false;
    if (stagedBinding) {
      run(root, ['record', 'bind', originalName, '--change', change, '--json']);
      git('add', '--', relative(originalName));
      expect(routesTo(git('show', `${baseCommit}:${relative(originalName).split(path.sep).join('/')}`))).toBe(false);
      expect(routesTo(git('show', `:${relative(originalName).split(path.sep).join('/')}`))).toBe(true);
    }
    if (beforeIsolation) {
      run(root, ['record', 'rename', originalName, filename, '--json']);
      run(root, ['record', 'coverage', filename, '--change', change, '--from', coverage, '--json']);
    }
    const expected = status(root);
    expect(expected).toEqual([filename, ignored].map(filename => ({ filename, coverage: 'current' })));
    git('worktree', 'add', '-b', 'change-worktree', destination);
    const targetChange = path.join(destination, '.xirang', 'changes', change);
    await fs.cp(changeDir, targetChange, { recursive: true });
    expect(status(destination)).not.toEqual(expected);
    const bytes = new Map<string, Buffer>();
    for (const file of [filename, ignored]) bytes.set(file, await fs.readFile(path.join(root, relative(file))));
    const obsolete = git('diff', baseCommit, '--no-renames', '--diff-filter=D', '--name-only', '-z', '--', '.xirang/records/')
      .split('\0').filter(Boolean).filter(file => {
        const staged = spawnSync('git', ['show', `:${file}`], { cwd: root, encoding: 'utf8' });
        return routesTo(staged.status === 0 ? staged.stdout : git('show', `${baseCommit}:${file}`));
      });
    if (beforeIsolation) await fs.copyFile(path.join(root, relative(filename)), path.join(destination, relative(filename)));
    await fs.copyFile(path.join(root, relative(ignored)), path.join(destination, relative(ignored)));
    for (const [file, content] of bytes) expect(await fs.readFile(path.join(destination, relative(file)))).toEqual(content);
    if (stagedBinding) expect(status(destination)).toEqual(expected); // Bound-only status cannot see the leftover unbound file.
    for (const file of obsolete) await fs.unlink(path.join(destination, file));
    expect(status(destination)).toEqual(expected);
    const movedNames = beforeIsolation ? [...obsolete, relative(filename)] : [];
    git('-C', destination, 'add', '-A', '--', targetChange, ...movedNames);
    git('-C', destination, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Apply transfer checkpoint');
    if (beforeIsolation) expect(git('-C', destination, 'ls-tree', 'HEAD', '--', relative(originalName))).toBe('');
    await fs.unlink(path.join(root, relative(ignored)));
    if (beforeIsolation) {
      await fs.unlink(path.join(root, relative(filename)));
      git('restore', '--source=HEAD', '--staged', '--worktree', '--', relative(originalName));
      expect(run(root, ['record', 'list', '--json']).records).toContainEqual({ filename: originalName, context: 'change', ...(!stagedBinding && { change }) });
      expect(git('diff', '--cached', '--name-only', '--', relative(originalName))).toBe('');
    }

    if (mode === 'renamed-after') {
      run(destination, ['record', 'rename', originalName, renamedName, '--json']);
      const renamedPath = path.join(destination, relative(renamedName));
      const crlf = (await fs.readFile(renamedPath, 'utf8')).replaceAll('\n', '\r\n');
      await fs.writeFile(renamedPath, crlf);
      bytes.delete(originalName);
      bytes.set(renamedName, Buffer.from(crlf));
      run(destination, ['record', 'coverage', renamedName, '--change', change, '--from', coverage, '--json']);
      expect(status(destination)).toContainEqual({ filename: renamedName, coverage: 'current' });
      // A deleted tracked Record without this binding must not hitchhike in the archive commit.
      await fs.unlink(path.join(destination, relative(keep)));
    }
    if (mode === 'renamed-after') git('-C', destination, 'add', '-u', '--', relative(originalName));
    const earlier = new Set([
      ...git('-C', destination, 'diff', 'HEAD', '--no-renames', '--diff-filter=D', '--name-only', '--', '.xirang/records/').trim().split('\n'),
      ...git('-C', destination, 'ls-files', '--deleted', '--', '.xirang/records/').trim().split('\n'),
    ].filter(Boolean));
    const earlierBound = [...earlier].filter(file => {
      const staged = spawnSync('git', ['-C', destination, 'show', `:${file}`], { cwd: root, encoding: 'utf8' });
      const tracked = staged.status === 0 ? staged.stdout : git('-C', destination, 'show', `HEAD:${file}`);
      return routesTo(tracked);
    });
    expect(earlierBound).toEqual(mode === 'renamed-after' ? [relative(originalName).split(path.sep).join('/')] : []);

    const archive = spawnSync(process.execPath, [cli, 'archive', change, '--quick', '--yes', '--json'], { cwd: destination, encoding: 'utf8' });
    expect(archive.status, archive.stderr).toBe(0);
    expect(JSON.parse(archive.stderr)).toMatchObject({ code: 'QUALITY_SKIPPED' });
    const result = JSON.parse(archive.stdout);
    expect(result.movedRecords).toEqual([renamedName, ignored]);
    git('-C', destination, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--only', '--allow-empty', '-m', 'Semantic boundary');
    expect(git('-C', destination, 'diff', '--name-only', 'HEAD^', 'HEAD')).toBe('');
    if (mode === 'renamed-after') {
      expect(git('-C', destination, 'diff', '--cached', '--name-only').trim()).toBe(relative(originalName).split(path.sep).join('/'));
    }
    const tracked = spawnSync('git', ['ls-files', '-z', '--', ...result.movedRecords.map(relative)], { cwd: destination, encoding: 'utf8' });
    expect(tracked.status, tracked.stderr).toBe(0);
    const recordDeletions = tracked.stdout.split('\0').filter(Boolean);
    expect(recordDeletions).toEqual(mode === 'renamed-after' ? [] : [relative(filename).split(path.sep).join('/')]);
    const attr = path.join('.xirang', 'changes', 'archive', '.gitattributes');
    await fs.writeFile(path.join(destination, attr), '**/records/*.md -text -filter -ident -working-tree-encoding\n');
    const alreadyStaged = new Set(git('-C', destination, 'diff', '--cached', '--no-renames', '--diff-filter=D', '--name-only').trim().split('\n').filter(Boolean));
    const unstagedDeletions = [...new Set([...recordDeletions, ...earlierBound])].filter(file => !alreadyStaged.has(file));
    git('-C', destination, 'add', '-A', '--', result.archive, attr, '.xirang/model', targetChange, ...unstagedDeletions);
    const archivedPaths = [...bytes.keys()].map(file => path.posix.join(result.archive.split(path.sep).join('/'), 'records', file));
    const rawIds = archivedPaths.map(file => git('-C', destination, 'hash-object', '--no-filters', '--', file).trim());
    expect(archivedPaths.map(file => git('-C', destination, 'rev-parse', `:${file}`).trim())).toEqual(rawIds);
    if (mode === 'renamed-after') {
      expect(git('-C', destination, 'diff', '--cached', '--name-only', '--', relative(keep))).toBe('');
      git('-C', destination, 'restore', '--', relative(keep));
    }
    git('-C', destination, '-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Archive with Record deletion');
    expect(archivedPaths.map(file => git('-C', destination, 'rev-parse', `HEAD:${file}`).trim())).toEqual(rawIds);
    const deletions = git('-C', destination, 'diff', 'HEAD^', 'HEAD', '--no-renames', '--diff-filter=D', '--name-only', '--', '.xirang/records/').trim().split('\n').filter(Boolean);
    expect(deletions).toEqual([...new Set([...recordDeletions, ...earlierBound])]);
    // The fixture’s active Change directory and tool inputs started untracked; leave them outside the merge.
    await fs.rm(changeDir, { recursive: true });
    git('merge', '--ff-only', 'change-worktree');
    expect(run(root, ['record', 'list', '--json'])).toEqual({ records: [{ filename: keep, context: 'change' }] });
    for (const [file, content] of bytes) expect(await fs.readFile(path.join(root, result.archive, 'records', file))).toEqual(content);
    git('worktree', 'remove', destination);
  });

  it.each([
    '.xirang/records/transferred.md',
    '.xirang/changes/archive/2020-01-01-sample/records/snapshot.md',
  ])('checks the proposed and committed trees rather than live attributes for %s', async file => {
    const root = await workspace();
    const destination = await workspace();
    const git = (cwd: string, args: string[], env = process.env) => {
      const result = spawnSync('git', args, { cwd, env });
      expect(result.status, result.stderr.toString()).toBe(0);
      return result.stdout;
    };
    git(root, ['init']);
    git(root, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--allow-empty', '-m', 'Initialize']);
    git(root, ['worktree', 'add', '-b', 'delivery', destination]);
    const record = path.join(destination, file);
    const attributes = path.join(path.dirname(record), '.gitattributes');
    const lf = Buffer.from('Record snapshot\n');
    const crlf = Buffer.from('Record snapshot\r\n');
    await fs.mkdir(path.dirname(record), { recursive: true });
    await fs.writeFile(attributes, '*.md text eol=crlf\n');
    await fs.writeFile(record, lf);
    git(destination, ['add', '--', file, path.relative(destination, attributes)]);
    const proposed = git(destination, ['write-tree']).toString().trim();
    git(destination, ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Record checkpoint']);
    // The unstaged attributes hide the conversion from checks against the live Worktree.
    await fs.writeFile(attributes, '*.md -text\n');
    const oid = git(destination, ['rev-parse', `HEAD:${file}`]).toString().trim();
    expect(git(destination, ['cat-file', 'blob', oid])).toEqual(lf);
    expect(git(destination, ['cat-file', '--filters', `--path=${file}`, oid])).toEqual(lf);
    expect(await fs.readFile(record)).toEqual(lf);
    const gitDir = git(destination, ['rev-parse', '--absolute-git-dir']).toString().trim();
    for (const tree of [proposed, 'HEAD']) {
      const temp = await workspace();
      const scratch = path.join(temp, 'checkout');
      await fs.mkdir(scratch);
      const env = { ...process.env, GIT_DIR: gitDir, GIT_WORK_TREE: scratch, GIT_INDEX_FILE: path.join(temp, 'index') };
      git(scratch, ['read-tree', tree], env);
      git(scratch, ['checkout-index', '--', file], env);
      expect(await fs.readFile(path.join(scratch, file))).toEqual(crlf);
    }
    expect(await fs.readFile(record)).toEqual(lf);
    expect(git(destination, ['diff', '--cached', '--name-only']).toString()).toBe('');
  });

  it('detects a staged Record that differs from verified CRLF transfer bytes', async () => {
    const root = await workspace();
    const git = (...args: string[]) => {
      const result = spawnSync('git', args, { cwd: root });
      expect(result.status, result.stderr.toString()).toBe(0);
      return result.stdout;
    };
    git('init');
    const file = '.xirang/records/transferred.md';
    const expected = Buffer.from('Record snapshot\r\n');
    await fs.mkdir(path.join(root, '.xirang', 'records'), { recursive: true });
    await fs.writeFile(path.join(root, '.gitattributes'), '* text=auto eol=lf\n');
    await fs.writeFile(path.join(root, file), expected);
    git('add', '--', '.gitattributes', file);
    const oid = git('rev-parse', `:${file}`).toString().trim();
    expect(await fs.readFile(path.join(root, file))).toEqual(expected);
    expect(git('cat-file', 'blob', oid)).toEqual(Buffer.from('Record snapshot\n'));
    expect(git('cat-file', '--filters', `--path=${file}`, oid)).not.toEqual(expected);
  });

  it('exposes a raw Record mismatch hidden by an empty staged diff', async () => {
    const root = await workspace();
    const git = (...args: string[]) => {
      const result = spawnSync('git', args, { cwd: root });
      expect(result.status, result.stderr.toString()).toBe(0);
      return result.stdout;
    };
    git('init');
    const file = '.xirang/records/tracked.md';
    const expected = Buffer.from('Record snapshot\r\n');
    await fs.mkdir(path.join(root, '.xirang/records'), { recursive: true });
    await fs.writeFile(path.join(root, '.gitattributes'), '* text=auto eol=lf\n');
    await fs.writeFile(path.join(root, file), 'Record snapshot\n');
    git('add', '--', '.gitattributes', file);
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-m', 'Tracked LF');
    await fs.writeFile(path.join(root, file), expected);
    git('add', '--', file);
    expect(git('diff', '--cached', '--name-only').toString()).toBe('');
    const head = git('rev-parse', `HEAD:${file}`).toString().trim();
    expect(git('rev-parse', `:${file}`).toString().trim()).toBe(head);
    expect(git('cat-file', '--filters', `--path=${file}`, head)).not.toEqual(expected);
    expect(await fs.readFile(path.join(root, file))).toEqual(expected);
  });

  it('preserves unsupported records and rejects retired commands', async () => {
    const root = await workspace();
    for (const args of [['framing', 'list'], ['record', 'consume', 'design.md', '--candidate']]) {
      const legacy = spawnSync(process.execPath, [cli, ...args], { cwd: root, encoding: 'utf8' });
      expect(legacy.status).not.toBe(0);
      expect(legacy.stderr).toMatch(/unknown command/i);
    }
    const records = path.join(root, '.xirang/records');
    await fs.mkdir(records, { recursive: true });
    const file = path.join(records, 'old.md');
    const unsupported = '---\nentity: confirmed-design-record\nsemanticModelFingerprint: ' + 'f'.repeat(64) + '\n---\nschemaVersion: 3\n';
    await fs.writeFile(file, unsupported);
    expect(run(root, ['record', 'list', '--json'], 1).code).toBeTruthy();
    expect(await fs.readFile(file, 'utf8')).toBe(unsupported);
  });
});
