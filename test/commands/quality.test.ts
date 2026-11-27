import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFile, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { runCLI } from '../helpers/run-cli.js';
import { removeTempDir } from '../helpers/quality-fixture.js';

const execFileAsync = promisify(execFile);

describe('quality v5 public CLI', () => {
  let root: string;
  let changeDir: string;
  let commit: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-quality-cli-v4-'));
    changeDir = path.join(root, '.xirang', 'changes', 'c1');
    await fs.mkdir(changeDir, { recursive: true });
    await fs.writeFile(path.join(changeDir, 'tasks.md'), '- [x] unchanged task\n');
    await fs.writeFile(path.join(root, 'src.ts'), 'export const value = 1;\n');
    await execFileAsync('git', ['init', '-q'], { cwd: root });
    await execFileAsync('git', ['config', 'user.name', 'Quality Test'], { cwd: root });
    await execFileAsync('git', ['config', 'user.email', 'quality@example.com'], { cwd: root });
    await execFileAsync('git', ['add', '.'], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'initial'], { cwd: root });
    commit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
  });

  afterEach(async () => removeTempDir(root));

  async function cli(args: string[]) {
    return runCLI(['quality', ...args], { cwd: root });
  }
  async function payload(result: Awaited<ReturnType<typeof cli>>) {
    if (result.exitCode !== 0) expect(result.stdout).toBe('');
    return JSON.parse((result.exitCode === 0 ? result.stdout : result.stderr).trim());
  }
  async function record(command: string, input: unknown, revision: number) {
    const result = await cli([command, 'c1', '--version', String(revision), '--json', '--input', JSON.stringify(input)]);
    expect(result.exitCode, result.stdout).toBe(0);
    return payload(result);
  }

  it('reports missing status read-only and does not inspect legacy protocol files', async () => {
    const legacy = Buffer.from('{ old snapshot bytes }');
    await fs.writeFile(path.join(changeDir, '.quality-state.json'), legacy);
    const before = await fs.readdir(changeDir);
    const result = await cli(['status', 'c1', '--json']);
    expect(result.exitCode, result.stdout).toBe(0);
    expect(await payload(result)).toMatchObject({
      status: 'needs_review', qualityStatus: 'missing', revision: 0, gaps: ['FULL_CHANGE_REVIEW_REQUIRED'],
    });
    expect(await fs.readFile(path.join(changeDir, '.quality-state.json'))).toEqual(legacy);
    expect(await fs.readdir(changeDir)).toEqual(before);
  });

  it('reports a distinct status gap for each category of failed Review', async () => {
    await record('review', { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] }, 0);
    const gaps = ['OPT_DISPOSITION_REQUIRED', 'SEAL_REQUIRED'];
    let revision = 1;
    for (const [reviewKind, code] of [
      ['incremental', 'INCREMENTAL_REVIEW_REQUIRED'],
      ['supplemental', 'SUPPLEMENTAL_REVIEW_REQUIRED'],
      ['full-change', 'FULL_CHANGE_REVIEW_REQUIRED'],
    ] as const) {
      await record('review', { reviewKind, commit, result: 'FAIL', summary: 'Corrections required.', findings: [] }, revision++);
      gaps.push(code);
      const result = await cli(['status', 'c1', '--json']);
      expect(result.exitCode, result.stderr).toBe(0);
      const status = await payload(result);
      expect(status).toMatchObject({ status: 'needs_review', qualityStatus: 'valid', revision });
      expect([...status.gaps].sort()).toEqual([...gaps].sort());
    }
  });

  it('projects the effective clarification without replacing the independent review or losing history', async () => {
    await record('review', { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: ['QUESTION [design D1: Input scope] Which inputs?'] }, 0);
    await fs.writeFile(path.join(changeDir, 'design.md'), 'Required inputs only.');
    await execFileAsync('git', ['add', '--', path.join(changeDir, 'design.md')], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'clarify wording'], { cwd: root });
    const b = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const clarification = { reviewKind: 'clarification', commit: b, basedOn: commit, result: 'PASS', summary: 'Clarified.', findings: [] };
    const { basedOn: _omitted, ...withoutBase } = clarification;
    for (const [invalid, diagnostic] of [
      [withoutBase, { path: 'basedOn', expected: 'string', actual: 'missing' }],
      [{ ...clarification, result: 'FAIL' }, { path: 'result', expected: '"PASS"', actual: '"FAIL"' }],
      [{ ...withoutBase, reviewKind: 'full-change', summary: 1 }, { path: 'summary', expected: 'string', actual: 'number' }],
      [{ ...clarification, reviewKind: 'full-change' }, { path: 'basedOn', expected: 'no unknown field' }],
    ] as const) {
      const result = await cli(['review', 'c1', '--version', '1', '--json', '--input', JSON.stringify(invalid)]);
      expect(result.exitCode).toBe(2);
      expect(await payload(result)).toMatchObject({ code: 'INVALID_INPUT', diagnostics: [{ ...diagnostic, fix: expect.stringMatching(/\S/) }] });
    }
    expect(await record('review', clarification, 1)).toEqual({ revision: 2 });
    expect(await payload(await cli(['status', 'c1', '--json']))).toMatchObject({ status: 'needs_optimize', reviews: {
      'full-change': { commit, result: 'PASS' }, clarification: { commit: b, basedOn: commit, result: 'PASS' },
    } });
    const list = async () => {
      const result = await runCLI(['list', '--json'], { cwd: root });
      expect(result.exitCode, result.stderr).toBe(0);
      return JSON.parse(result.stdout).changes[0];
    };
    expect(await list()).toMatchObject({ qualityStatus: 'dirty', qualityClarification: { commit: b, basedOn: commit } });
    await record('review', { reviewKind: 'full-change', commit: b, result: 'PASS', summary: 'Re-reviewed.', findings: [] }, 2);
    const resumed = await payload(await cli(['status', 'c1', '--history', '--json']));
    expect(resumed.reviews).not.toHaveProperty('clarification');
    expect(resumed.record.reviews[1]).toMatchObject(clarification);
    expect(await list()).not.toHaveProperty('qualityClarification');
  });

  it('records commit-bound Review by kind, explicit Opt disposition and Seal with CAS revisions', async () => {
    const tasksBefore = await fs.readFile(path.join(changeDir, 'tasks.md'));
    const findings = ['QUESTION [design D1: Supported inputs] Does this also include optional inputs?'];
    const review = await record('review', {
      reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed whole Change.', findings,
    }, 0);
    expect(review).toEqual({ revision: 1 });

    const status = await payload(await cli(['status', 'c1', '--json']));
    expect(status).toMatchObject({ status: 'needs_optimize', revision: 1 });
    expect(status.reviews['full-change']).toEqual({ commit, result: 'PASS' });
    const resumed = await payload(await cli(['status', 'c1', '--history', '--json']));
    expect(resumed.record.reviews).toMatchObject([{ reviewKind: 'full-change', commit, result: 'PASS', findings }]);
    await record('opt', { disposition: 'not_performed', reason: 'No optimization is warranted.' }, 1);
    const sealed = await record('seal', {
      commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'The committed result is runnable.',
    }, 2);
    expect(sealed).toEqual({ revision: 3 });
    const current = await payload(await cli(['status', 'c1', '--json']));
    expect(current.status).toBe('all_done');
    expect(current).not.toHaveProperty('record');
    const history = await payload(await cli(['status', 'c1', '--history', '--json']));
    expect(history.record.reviews).toHaveLength(1);
    expect(await fs.readFile(path.join(changeDir, 'tasks.md'))).toEqual(tasksBefore);
    const quality = JSON.parse(await fs.readFile(path.join(changeDir, '.quality.json'), 'utf8'));
    expect(quality).toMatchObject({ schemaVersion: 5, changeId: 'c1', revision: 3, opt: { disposition: 'not_performed' }, seal: { commit } });
    expect(quality.reviews).toEqual([{ reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed whole Change.', findings, recordedRevision: 1 }]);
    expect(await fs.readdir(changeDir)).toEqual(['.quality.json', 'tasks.md']);
  });

  it('seals a different existing commit without changed Opt and checks only the applicable Git objects in status', async () => {
    await record('review', { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] }, 0);
    await record('opt', { disposition: 'not_performed', reason: 'No Opt.' }, 1);
    await execFileAsync('git', ['commit', '--allow-empty', '-qm', 'delivery'], { cwd: root });
    const delivery = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    expect(delivery).not.toBe(commit);
    await record('seal', { commit: delivery, canRun: true, testsExpectedToPass: true, testScope: 'Tests', assessment: 'Reviewed.' }, 2);

    const file = path.join(changeDir, '.quality.json');
    const stored = JSON.parse(await fs.readFile(file, 'utf8'));
    const missing = '0'.repeat(commit.length);
    stored.reviews[0].commit = missing;
    const bytes = JSON.stringify(stored);
    await fs.writeFile(file, bytes);
    const status = await cli(['status', 'c1', '--json']);
    expect(status.exitCode, status.stderr).toBe(0);
    expect(await payload(status)).toMatchObject({
      status: 'all_done', revision: 3, reviews: { 'full-change': { commit: missing } }, seal: { commit: delivery },
    });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);

    stored.seal.commit = missing;
    await fs.writeFile(file, JSON.stringify(stored));
    const invalid = await cli(['status', 'c1', '--json']);
    expect(invalid.exitCode).toBe(1);
    expect(await payload(invalid)).toMatchObject({ code: 'GIT_COMMIT_NOT_FOUND' });
  });

  it('returns post-Opt gaps on successful reads and stops Git checks at a matching Review', async () => {
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const status = async () => {
      const result = await cli(['status', 'c1', '--json']);
      expect(result.exitCode, result.stderr).toBe(0);
      return payload(result);
    };
    await record('review', review, 0);
    expect(await status()).toMatchObject({ status: 'needs_optimize', gaps: ['OPT_DISPOSITION_REQUIRED', 'SEAL_REQUIRED'] });
    await execFileAsync('git', ['commit', '--allow-empty', '-qm', 'Opt result'], { cwd: root });
    const delivery = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    await record('opt', { disposition: 'delivered', opinions: [
      { opinionId: 'opt', baseCommit: commit, resultCommit: delivery, summary: 'Optimized.', findings: [] },
    ] }, 1);
    expect(await status()).toMatchObject({ status: 'needs_review', gaps: ['POST_OPT_REVIEW_REQUIRED', 'SEAL_REQUIRED'] });
    await record('review', { ...review, commit: delivery }, 2);
    await record('review', { ...review, reviewKind: 'incremental', commit: delivery }, 3);
    await record('seal', { commit: delivery, canRun: true, testsExpectedToPass: true, testScope: 'Tests', assessment: 'Verified.' }, 4);
    const file = path.join(changeDir, '.quality.json');
    const stored = JSON.parse(await fs.readFile(file, 'utf8'));
    stored.seal.commit = commit;
    await fs.writeFile(file, JSON.stringify(stored));
    expect(await status()).toMatchObject({ status: 'needs_review', gaps: ['SEAL_REVIEW_COMMIT_MISMATCH'] });

    stored.seal.commit = delivery;
    stored.reviews[2].commit = '0'.repeat(commit.length);
    const bytes = JSON.stringify(stored);
    await fs.writeFile(file, bytes);
    expect(await status()).toMatchObject({ status: 'all_done', gaps: [] });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);

    stored.reviews.splice(1, 1); // The remaining full-change PASS predates Opt.
    await fs.writeFile(file, JSON.stringify(stored));
    const invalid = await cli(['status', 'c1', '--json']);
    expect(invalid.exitCode).toBe(1);
    expect(await payload(invalid)).toMatchObject({ code: 'GIT_COMMIT_NOT_FOUND' });
  });

  it('returns the latest delivered Opt commit association without loading opinion history', async () => {
    await record('review', { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] }, 0);
    await execFileAsync('git', ['commit', '--allow-empty', '-qm', 'optimized'], { cwd: root });
    const resultCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    await record('opt', { disposition: 'delivered', opinions: [
      { opinionId: 'OPT-1', baseCommit: commit, resultCommit: commit, summary: 'First assessment.', findings: [] },
      { opinionId: 'OPT-2', baseCommit: commit, resultCommit, summary: 'Latest assessment.', findings: [] },
    ] }, 1);
    const current = await payload(await cli(['status', 'c1', '--json']));
    expect(current.opt).toEqual({ disposition: 'delivered', baseCommit: commit, resultCommit });
    expect(current).not.toHaveProperty('record');
    expect(JSON.stringify(current)).not.toContain('assessment');
    const history = await payload(await cli(['status', 'c1', '--history', '--json']));
    expect(history.record.opt.opinions).toHaveLength(2);
  });

  it('documents the effective gates and exit codes of Quality writes', async () => {
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const notRun = { disposition: 'not_performed', reason: 'No Opt.' };
    const delivered = { disposition: 'delivered', opinions: [
      { opinionId: 'inspection', baseCommit: commit, resultCommit: commit, summary: 'No changes.', findings: [] },
    ] };
    const assertDocumentedRejection = async (command: string, input: unknown, revision: number, code: string) => {
      const result = await cli([command, 'c1', '--version', String(revision), '--json', '--input', JSON.stringify(input)]);
      expect(result.exitCode).not.toBe(0);
      expect((await payload(result)).code).toBe(code);
      const help = await cli([command, '--help']);
      expect(help.stdout).toContain(`${code} (exit ${result.exitCode})`);
    };
    await assertDocumentedRejection('review', review, 1, 'STALE_QUALITY_REVISION');
    for (const opt of [notRun, delivered]) await assertDocumentedRejection('opt', opt, 0, 'FULL_CHANGE_REVIEW_REQUIRED');
    await record('review', review, 0);
    await record('opt', delivered, 1);
    await assertDocumentedRejection('opt', notRun, 2, 'OPT_ALREADY_DELIVERED');
    for (const key of ['canRun', 'testsExpectedToPass'] as const) {
      const seal = { commit, canRun: true, testsExpectedToPass: true, testScope: 'Tests', assessment: 'Reviewed.', [key]: false };
      await assertDocumentedRejection('seal', seal, 2, 'SEAL_ASSERTION_REQUIRED');
    }
    expect((await payload(await cli(['status', 'c1', '--json']))).revision).toBe(2);
  });

  it('accepts a piped payload without either input flag', () => {
    const executable = fileURLToPath(new URL('../../bin/xirang.js', import.meta.url));
    const input = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const result = spawnSync(process.execPath, [executable, 'quality', 'review', 'c1', '--version', '0', '--json'], {
      cwd: root, encoding: 'utf8', input: JSON.stringify(input), timeout: 10_000,
    });
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ revision: 1 });
  });

  it('requires an explicit JSON input source when stdin is a terminal', async () => {
    // Simulate only the terminal boundary; run the same registered CLI command as the pipe test.
    const stdin = process.stdin;
    const original = Object.getOwnPropertyDescriptor(stdin, 'isTTY');
    Object.defineProperty(stdin, 'isTTY', { value: true, configurable: true });
    try {
      const result = await cli(['review', 'c1', '--version', '0', '--json']);
      expect(result.exitCode).toBe(2);
      expect(await payload(result)).toMatchObject({ code: 'INVALID_INPUT', message: 'A JSON payload is required.' });
    } finally {
      if (original) Object.defineProperty(stdin, 'isTTY', original);
      else Reflect.deleteProperty(stdin, 'isTTY');
    }
    expect((await payload(await cli(['status', 'c1', '--json']))).revision).toBe(0);
  });

  it('accepts a decimal revision and rejects non-digit representations without writing', async () => {
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const args = ['review', 'c1', '--json', '--input', JSON.stringify(review)];
    for (const flags of [[], ['--version='], ['--version=0.0'], ['--version=-1'], ['--version=0x0'], ['--version=0e0']]) {
      const result = await cli([...args, ...flags]);
      expect(result.exitCode).toBe(2);
      expect(await payload(result)).toMatchObject({ code: 'INVALID_QUALITY_REVISION', message: 'A non-negative --version revision is required.' });
    }
    expect((await payload(await cli(['status', 'c1', '--json']))).revision).toBe(0);
    const accepted = await cli([...args, '--version', '00']);
    expect(accepted.exitCode).toBe(0);
    expect(await payload(accepted)).toEqual({ revision: 1 });
  });

  it('preserves empty-value behavior for inline, file and piped input', async () => {
    const source = path.join(root, 'opinion.json');
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const json = JSON.stringify(review);
    await fs.writeFile(source, json);
    const args = ['review', 'c1', '--json'];
    const conflict = await cli([...args, '--version', '0', '--input', json, '--from', source]);
    expect(conflict.exitCode).toBe(2);
    expect(await payload(conflict)).toMatchObject({ code: 'INVALID_INPUT_SOURCE', message: '--input and --from are mutually exclusive.' });
    const empty = await cli([...args, '--version', '0', '--input=', '--from=']);
    expect(empty.exitCode).toBe(2);
    expect(await payload(empty)).toMatchObject({ code: 'INVALID_INPUT', message: 'A JSON payload is required.' });
    for (const [revision, flags] of [['0', ['--input=', '--from', source]], ['1', ['--input', json, '--from=']]] as const) {
      const result = await cli([...args, '--version', revision, ...flags]);
      expect(result.exitCode, result.stderr).toBe(0);
      expect(await payload(result)).toEqual({ revision: Number(revision) + 1 });
    }
    const executable = fileURLToPath(new URL('../../bin/xirang.js', import.meta.url));
    const piped = spawnSync(process.execPath, [executable, 'quality', ...args, '--version', '2', '--from='], {
      cwd: root, encoding: 'utf8', input: json, timeout: 10_000,
    });
    expect(piped.error).toBeUndefined();
    expect(piped.status, piped.stderr).toBe(0);
    expect(JSON.parse(piped.stdout)).toEqual({ revision: 3 });
  });

  it('does not fall back to piped stdin when inline input is explicitly empty', () => {
    const executable = fileURLToPath(new URL('../../bin/xirang.js', import.meta.url));
    const input = JSON.stringify({ reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] });
    const args = [executable, 'quality', 'review', 'c1', '--version', '1', '--json'];
    const call = (flags: string[]) => spawnSync(process.execPath, [...args, ...flags], {
      cwd: root, encoding: 'utf8', input, timeout: 10_000,
    });
    // A stale revision ensures neither the control nor the regression case writes.
    const piped = call([]);
    expect(piped.error).toBeUndefined();
    expect(piped.status).toBe(1);
    expect(JSON.parse(piped.stderr)).toMatchObject({ code: 'STALE_QUALITY_REVISION' });
    const emptyInline = call(['--input=']);
    expect(emptyInline.error).toBeUndefined();
    expect(emptyInline.status).toBe(2);
    expect(JSON.parse(emptyInline.stderr)).toMatchObject({ code: 'INVALID_INPUT', message: 'A JSON payload is required.' });
  });

  it('reports invalid Changes and payloads with the documented diagnostic codes', async () => {
    const inputs = [
      [['review', 'missing', '--version', '0'], 'INVALID_CHANGE'],
      [['review', 'c1', '--version', '0', '--from', 'missing.json'], 'INVALID_INPUT_SOURCE'],
      [['review', 'c1', '--version', '0', '--input', '{'], 'INVALID_INPUT'],
      [['review', 'c1', '--version', '0', '--input', JSON.stringify({ reviewKind: 'full-change', commit, result: 'PASS', summary: ' ', findings: [] })], 'INVALID_INPUT'],
    ] as const;
    const help = await cli(['review', '--help']);
    for (const [args, code] of inputs) {
      const result = await cli([...args, '--json']);
      expect(result.exitCode).toBe(2);
      expect(await payload(result)).toMatchObject({ code });
      expect(help.stdout).toContain(`${code} (exit 2)`);
    }
    expect((await payload(await cli(['status', 'c1', '--json']))).revision).toBe(0);
  });

  it('rejects both Opt dispositions when a newer full-change FAIL supersedes PASS', async () => {
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    await record('review', review, 0);
    await record('review', { ...review, result: 'FAIL', findings: ['CRITICAL [design D1: Scope] Broken.'] }, 1);
    for (const input of [
      { disposition: 'not_performed', reason: 'No Opt.' },
      { disposition: 'delivered', opinions: [{ opinionId: 'one', baseCommit: commit, resultCommit: commit, summary: 'Unchanged.', findings: [] }] },
    ]) {
      const result = await cli(['opt', 'c1', '--version', '2', '--json', '--input', JSON.stringify(input)]);
      expect(result.exitCode).toBe(1);
      expect(await payload(result)).toMatchObject({ code: 'FULL_CHANGE_REVIEW_REQUIRED' });
    }
    expect((await payload(await cli(['status', 'c1', '--json']))).revision).toBe(2);
  });

  it('documents repeat Review and Opt baseline supersession', async () => {
    const review = { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] };
    const reject = async (command: string, input: unknown, revision: number, code: string) => {
      const result = await cli([command, 'c1', '--version', String(revision), '--json', '--input', JSON.stringify(input)]);
      expect((await payload(result)).code).toBe(code);
      expect((await cli([command, '--help'])).stdout).toContain(`${code} (exit ${result.exitCode})`);
    };
    await record('review', { ...review, result: 'FAIL', findings: ['CRITICAL [design D1: Scope] Broken.'] }, 0);
    await reject('review', review, 1, 'REVIEW_COMMIT_NOT_ADVANCED');

    async function advance(description: string) {
      await execFileAsync('git', ['commit', '--allow-empty', '-qm', description], { cwd: root });
      return (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    }
    const baseline = await advance('corrected');
    await record('review', { ...review, commit: baseline }, 1);
    const delivery = (opinionId: string, baseCommit: string, resultCommit = baseCommit) => ({ disposition: 'delivered', opinions: [
      { opinionId, baseCommit, resultCommit, summary: 'Delivered.', findings: [] },
    ] });
    const result = await advance('optimized');
    await record('opt', delivery('first', baseline, result), 2);
    const updated = await advance('review fixes');
    await record('review', { ...review, reviewKind: 'incremental', commit: updated }, 3);
    await reject('opt', delivery('first', updated), 4, 'DUPLICATE_OPT_ID');
    await reject('opt', delivery('next', result), 4, 'OPT_COMMIT_SEQUENCE_INVALID');
    await record('opt', delivery('next', updated), 4);
  });

  it('preserves explicit lookup of the archive directory through Quality', async () => {
    await fs.mkdir(path.join(root, '.xirang', 'changes', 'archive'));
    const result = await cli(['status', 'archive', '--json']);
    expect(result.exitCode, result.stderr).toBe(0);
    expect(await payload(result)).toMatchObject({ qualityStatus: 'missing', revision: 0 });
  });

  it('documents stable record diagnostics for readers and writers without changing stored bytes', async () => {
    const file = path.join(changeDir, '.quality.json');
    const requests = {
      status: null,
      review: { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [] },
      opt: { disposition: 'not_performed', reason: 'No Opt.' },
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'Tests', assessment: 'Reviewed.' },
    };
    for (const [command, input] of Object.entries(requests)) {
      const help = await cli([command, '--help']);
      for (const [bytes, code, exit] of [
        ['{', 'MALFORMED_QUALITY_RECORD', 2],
        ['{"schemaVersion":4}', 'UNSUPPORTED_QUALITY_VERSION', 1],
        ['{"schemaVersion":5}', 'INVALID_QUALITY_RECORD', 2],
      ] as const) {
        await fs.writeFile(file, bytes);
        const flags = input ? ['--version', '0', '--input', JSON.stringify(input)] : [];
        const result = await cli([command, 'c1', '--json', ...flags]);
        expect(result.exitCode, result.stderr).toBe(exit);
        expect(await payload(result)).toMatchObject({ code });
        expect(help.stdout).toContain(`${code} (exit ${exit})`);
        expect(await fs.readFile(file, 'utf8')).toBe(bytes);
      }
    }
  });

  it('requires full-change before Opt, rejects legacy opinion fields and preserves v3 records', async () => {
    const noReview = await cli(['opt', 'c1', '--version', '0', '--json', '--input', JSON.stringify({ disposition: 'not_performed', reason: 'No Opt.' })]);
    expect(noReview.exitCode).not.toBe(0);
    expect((await payload(noReview)).code).toBe('FULL_CHANGE_REVIEW_REQUIRED');

    const oldPayload = await cli(['review', 'c1', '--version', '0', '--json', '--input', JSON.stringify({
      reviewId: 'REV-1', scope: 'baseline', commit, result: 'PASS', summary: 'obsolete', findings: [],
    })]);
    expect(oldPayload.exitCode).toBe(2);
    expect((await payload(oldPayload)).code).toBe('INVALID_INPUT');

    const missingCommit = await cli(['review', 'c1', '--version', '0', '--json', '--input', JSON.stringify({
      reviewKind: 'full-change', commit: 'f'.repeat(40), result: 'PASS', summary: 'not real', findings: [],
    })]);
    expect(missingCommit.exitCode).not.toBe(0);
    expect((await payload(missingCommit)).code).toBe('GIT_COMMIT_NOT_FOUND');

    const file = path.join(changeDir, '.quality.json');
    const v3 = Buffer.from(JSON.stringify({ schemaVersion: 3, changeId: 'c1', revision: 0, reviews: [], opt: null, seal: null }));
    await fs.writeFile(file, v3);
    const status = await cli(['status', 'c1', '--json']);
    expect(status.exitCode).not.toBe(0);
    expect((await payload(status)).code).toBe('UNSUPPORTED_QUALITY_VERSION');
    expect(await fs.readFile(file)).toEqual(v3);
  });
});
