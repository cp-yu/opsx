import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  QUALITY_FILE,
  QualityEngineError,
  readQualityRecord,
  readQualityRecordStatus,
  readQualitySeal,
  recordQualityOpt,
  recordQualityReview,
  recordQualitySeal,
  transactQualityRecord,
} from '../../../src/core/quality/engine.js';
import { removeTempDir } from '../../helpers/quality-fixture.js';

import { renderDesignRecord } from '../../../src/core/record/document.js';

const execFileAsync = promisify(execFile);

describe('quality v5 single-file protocol', () => {
  let root: string;
  let changeDir: string;
  let commit: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-quality-v3-'));
    changeDir = path.join(root, '.xirang', 'changes', 'c1');
    await fs.mkdir(path.join(changeDir, 'elements'), { recursive: true });
    await fs.writeFile(path.join(root, 'source.ts'), 'export const value = 1;\n');
    await execFileAsync('git', ['init', '-q'], { cwd: root });
    await execFileAsync('git', ['config', 'user.name', 'Quality Test'], { cwd: root });
    await execFileAsync('git', ['config', 'user.email', 'quality@example.com'], { cwd: root });
    await execFileAsync('git', ['add', '.'], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'initial'], { cwd: root });
    commit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
  });

  afterEach(async () => removeTempDir(root));

  it('uses one record with revision CAS, serialized writers and atomic replacement', async () => {
    const legacySnapshot = Buffer.from('legacy snapshot bytes\n');
    await fs.writeFile(path.join(changeDir, '.quality-state.json'), legacySnapshot);
    const initial = await readQualityRecord(changeDir);
    expect(initial).toMatchObject({ schemaVersion: 5, changeId: 'c1', revision: 0, reviews: [], opt: null, seal: null });

    const first = await transactQualityRecord(changeDir, 0, current => ({ ...current, revision: 1 }));
    expect(first.revision).toBe(1);
    expect(JSON.parse(await fs.readFile(path.join(changeDir, QUALITY_FILE), 'utf8'))).toEqual(first);
    const race = await Promise.allSettled([
      transactQualityRecord(changeDir, 1, current => ({ ...current, revision: 2 })),
      transactQualityRecord(changeDir, 1, current => ({ ...current, revision: 2 })),
    ]);
    expect(race.filter(result => result.status === 'fulfilled')).toHaveLength(1);
    expect(race.filter(result => result.status === 'rejected')).toHaveLength(1);
    expect((await readQualityRecord(changeDir)).revision).toBe(2);

    const before = await fs.readFile(path.join(changeDir, QUALITY_FILE));
    await expect(transactQualityRecord(changeDir, 2, current => ({ ...current, revision: 3 }), {
      beforeReplace: async () => { throw new Error('simulated interruption'); },
    })).rejects.toThrow('simulated interruption');
    expect(await fs.readFile(path.join(changeDir, QUALITY_FILE))).toEqual(before);
    expect((await fs.readdir(changeDir)).sort()).toEqual(['.quality-state.json', QUALITY_FILE, 'elements']);
    expect(await fs.readFile(path.join(changeDir, '.quality-state.json'))).toEqual(legacySnapshot);
  });

  it('records commit-bound Review by kind and requires a different commit after a same-kind failure', async () => {
    const failed = await recordQualityReview({
      changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'FAIL', summary: 'A correction is required.', findings: ['Missing behavior'],
    });
    await expect(recordQualityReview({
      changeDir, projectRoot: root, expectedRevision: failed.revision, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Cannot reuse failed commit.', findings: [],
    })).rejects.toMatchObject({ code: 'REVIEW_COMMIT_NOT_ADVANCED' });

    await fs.writeFile(path.join(root, 'source.ts'), 'export const value = 2;\n');
    await execFileAsync('git', ['add', 'source.ts'], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'fix review finding'], { cwd: root });
    const nextCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const passed = await recordQualityReview({
      changeDir, projectRoot: root, expectedRevision: failed.revision, reviewKind: 'full-change', commit: nextCommit,
      result: 'PASS', summary: 'The correction is present.', findings: [],
    });
    expect(passed.reviews).toHaveLength(2);
    expect(passed.reviews.map(item => item.commit)).toEqual([commit, nextCommit]);
  });

  it('requires explicit Opt disposition and seals only with a valid full commit object', async () => {
    await expect(recordQualitySeal({
      changeDir, projectRoot: root, expectedRevision: 0,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    })).rejects.toMatchObject({ code: 'FULL_CHANGE_REVIEW_REQUIRED' });
    const review = await recordQualityReview({
      changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline passes.', findings: [],
    });
    await expect(recordQualitySeal({
      changeDir, projectRoot: root, expectedRevision: review.revision,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    })).rejects.toMatchObject({ code: 'OPT_DISPOSITION_REQUIRED' });
    const opt = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: review.revision, disposition: 'not_performed', reason: 'No optimization is warranted.' });
    const sealed = await recordQualitySeal({
      changeDir, projectRoot: root, expectedRevision: opt.revision,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    });
    expect(sealed.seal?.commit).toBe(commit);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
  });

  it('validates Opt commit sequence and leaves a failed CAS unchanged', async () => {
    const review = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline passes.', findings: [] });
    const before = await fs.readFile(path.join(changeDir, QUALITY_FILE));
    await expect(recordQualityOpt({
      changeDir, projectRoot: root, expectedRevision: review.revision, disposition: 'delivered',
      opinions: [{ opinionId: 'OPT-1', baseCommit: 'f'.repeat(40), resultCommit: commit, summary: 'Optimized.', findings: [] }],
    })).rejects.toMatchObject({ code: 'OPT_COMMIT_SEQUENCE_INVALID' });
    expect(await fs.readFile(path.join(changeDir, QUALITY_FILE))).toEqual(before);
    await expect(recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: 0, disposition: 'not_performed', reason: 'stale' }))
      .rejects.toMatchObject({ code: 'STALE_QUALITY_REVISION' });
  });

  const question = 'QUESTION [design D1: Check supported inputs.] Include optional inputs?';
  const sealAt = (commit: string) => ({ commit, canRun: true, testsExpectedToPass: true, testScope: 'supported inputs', assessment: 'Verified.' });
  const context = (expectedRevision: number) => ({ changeDir, projectRoot: root, expectedRevision });
  const git = async (...args: string[]) => (await execFileAsync('git', args, { cwd: root })).stdout.trim();
  const commitPaths = async (...paths: string[]) => {
    await git('add', '-A', '--', ...paths);
    await git('commit', '-qm', 'test revision');
    return git('rev-parse', 'HEAD');
  };
  const revise = async (content: string, file = path.join(changeDir, 'design.md')) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, content);
    return commitPaths(file);
  };
  const review = (revision: number, at: string, findings = [question], result: 'PASS' | 'FAIL' = 'PASS') =>
    recordQualityReview({ ...context(revision), reviewKind: 'full-change', commit: at, result, summary: 'Review.', findings });
  const clarify = (revision: number, basedOn: string, at: string) => recordQualityReview({
    ...context(revision), reviewKind: 'clarification', commit: at, basedOn, result: 'PASS', summary: 'Clarified the reviewed reading.', findings: [],
  });
  const deliver = (revision: number, base: string, result = base) => recordQualityOpt({
    ...context(revision), disposition: 'delivered', opinions: [{ opinionId: 'inspection', baseCommit: base, resultCommit: result, summary: 'Optimizer delivered.', findings: [] }],
  });
  const rejectUnchanged = async (action: () => Promise<unknown>, code: string, message?: string) => {
    const file = path.join(changeDir, QUALITY_FILE);
    const before = await fs.readFile(file);
    await expect(action()).rejects.toMatchObject({ code, ...(message === undefined ? {} : { message }) });
    expect(await fs.readFile(file)).toEqual(before);
  };

  it('starts a no-change first Opt at the latest clarification and preserves the actual reviewed commit', async () => {
    await review(0, commit);
    const b = await revise('Supported required inputs.');
    const c = await revise('Required inputs, excluding optional ones.');
    expect((await clarify(1, commit.toUpperCase(), b.toUpperCase())).reviews.at(-1)).toMatchObject({ basedOn: commit, commit: b });
    const recorded = await clarify(2, commit, c);
    expect(recorded.reviews).toMatchObject([
      { reviewKind: 'full-change', commit, result: 'PASS' },
      { reviewKind: 'clarification', commit: b, basedOn: commit, recordedRevision: 2 },
      { reviewKind: 'clarification', commit: c, basedOn: commit, recordedRevision: 3 },
    ]);
    for (const staleBase of [commit, b]) await rejectUnchanged(() => deliver(3, staleBase), 'OPT_COMMIT_SEQUENCE_INVALID');
    await deliver(3, c);
    await recordQualitySeal({ ...context(4), seal: sealAt(c) });
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
  });

  it('supersedes a clarification with a new full-change opinion, even on the same reviewed commit', async () => {
    await review(0, commit);
    const b = await revise('Required inputs.');
    await clarify(1, commit, b);
    await review(2, commit);
    await rejectUnchanged(() => deliver(3, b), 'OPT_COMMIT_SEQUENCE_INVALID');
    await deliver(3, commit);
  });

  it('requires post-Opt independent Review when the clarified Opt base is changed', async () => {
    await review(0, commit);
    const b = await revise('Required inputs.');
    await clarify(1, commit, b);
    const c = await revise('export const value = 2;', path.join(root, 'source.ts'));
    await deliver(2, b, c);
    await rejectUnchanged(() => recordQualitySeal({ ...context(3), seal: sealAt(c) }), 'POST_OPT_REVIEW_REQUIRED',
      'A later full-change or incremental PASS on the delivered result or its Git descendant is required.');
    // A persisted later clarification must not count, even with qualifying ancestry and revision.
    await transactQualityRecord(changeDir, 3, current => ({ ...current, reviews: [
      ...current.reviews, { reviewKind: 'clarification', commit: c, basedOn: commit, result: 'PASS', summary: 'Not a Review.', findings: [], recordedRevision: 4 },
    ] }));
    await rejectUnchanged(() => recordQualitySeal({ ...context(4), seal: sealAt(c) }), 'POST_OPT_REVIEW_REQUIRED');
    await recordQualityReview({ ...context(4), reviewKind: 'incremental', commit: c, result: 'PASS', summary: 'Reviewed Opt.', findings: [] });
    expect((await recordQualitySeal({ ...context(5), seal: sealAt(c) })).seal?.commit).toBe(c);
  });

  it('preserves a non-full-change failure across clarification and leaves no-change Seal commit selection to the caller', async () => {
    await review(0, commit);
    const b = await revise('Required inputs.');
    const independent = { reviewKind: 'supplemental' as const, summary: 'Reviewed.', findings: [] };
    await recordQualityReview({ ...context(1), ...independent, commit, result: 'FAIL' });
    await clarify(2, commit, b);
    await deliver(3, b);
    await rejectUnchanged(() => recordQualitySeal({ ...context(4), seal: sealAt(b) }), 'FULL_CHANGE_REVIEW_REQUIRED');
    await recordQualityReview({ ...context(4), ...independent, commit: b, result: 'PASS' });
    const c = await revise('Different existing commit.');
    expect((await recordQualitySeal({ ...context(5), seal: sealAt(c) })).seal?.commit).toBe(c);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
  });

  it('reads a legacy version 5 record with only Review A, not_performed and Seal B', async () => {
    const b = await revise('Required inputs.');
    const legacy = { schemaVersion: 5, revision: 3, changeId: 'c1', reviews: [
      { reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed A.', findings: [question], recordedRevision: 1 },
    ], opt: { disposition: 'not_performed', reason: 'Wording revision.' }, seal: sealAt(b) };
    const file = path.join(changeDir, QUALITY_FILE);
    const bytes = JSON.stringify(legacy);
    await fs.writeFile(file, bytes);
    expect(await readQualityRecordStatus(changeDir, root)).toMatchObject({ status: 'all_done', record: legacy });
    expect(await fs.readFile(file, 'utf8')).toBe(bytes);
  });

  it('checks clarification ancestry and paths before an existing Opt disposition', async () => {
    await review(0, commit);
    await deliver(1, commit);
    await rejectUnchanged(() => clarify(2, commit, commit), 'CLARIFICATION_COMMIT_SEQUENCE_INVALID');
    const outside = await revise('Changed source.', path.join(root, 'source.ts'));
    await rejectUnchanged(() => clarify(2, commit, outside), 'CLARIFICATION_PATH_SCOPE_INVALID');
  });

  it.each(['no question', 'failed full-change', 'stale base', 'same commit', 'unrelated commit', 'outside code', 'sibling directory', 'not performed', 'delivered'] as const)(
    'rejects clarification without advancing the revision: %s', async scenario => {
      await review(0, commit, scenario === 'no question' ? [] : [question], scenario === 'failed full-change' ? 'FAIL' : 'PASS');
      let b: string;
      let base = commit;
      let revision = 1;
      let code = 'CLARIFICATION_PATH_SCOPE_INVALID';
      if (scenario === 'same commit' || scenario === 'unrelated commit') {
        b = commit;
        if (scenario === 'unrelated commit') {
          base = await revise('Reviewed descendant.');
          await review(revision++, base);
        }
        code = 'CLARIFICATION_COMMIT_SEQUENCE_INVALID';
      } else {
        b = await revise('Clarified wording.', scenario === 'outside code' ? path.join(root, 'source.ts') :
          scenario === 'sibling directory' ? path.join(path.dirname(changeDir), 'c1-old', 'design.md') : undefined);
      }
      if (scenario === 'stale base') await review(revision++, b);
      if (['no question', 'failed full-change', 'stale base'].includes(scenario)) code = 'CLARIFICATION_FULL_CHANGE_REQUIRED';
      if (scenario === 'not performed' || scenario === 'delivered') {
        if (scenario === 'delivered') await deliver(revision++, commit);
        else await recordQualityOpt({ ...context(revision++), disposition: 'not_performed', reason: 'No Opt.' });
        code = 'CLARIFICATION_OPT_ALREADY_RECORDED';
      }
      await rejectUnchanged(() => clarify(revision, base, b), code, code === 'CLARIFICATION_OPT_ALREADY_RECORDED'
        ? 'Clarification cannot be recorded after an Opt disposition. Do not reset Opt history; return to the applicable Review path.'
        : undefined);
    },
  );

  it.each(['PASS', 'FAIL'] as const)('does not fall back to an older full-change PASS with a QUESTION (latest: %s)', async result => {
    await review(0, commit, [question]);
    const newest = await revise('Newest review.');
    await review(1, newest, [], result);
    const wording = await revise('Clarified wording.');
    await rejectUnchanged(() => clarify(2, commit, wording), 'CLARIFICATION_FULL_CHANGE_REQUIRED',
      'Clarification must reference the latest passing full-change Review with a QUESTION finding.');
  });

  function boundRecord(change: string | undefined, content: string) {
    return renderDesignRecord({
      metadata: { entity: 'confirmed-design-record', semanticModelFingerprint: 'f'.repeat(64), ...(change ? { change } : {}) },
      payload: { schemaVersion: 4, context: 'change', relatedIdentities: [], entries: [{ identity: 'ruling', nature: 'normative', decision: 'accepted', content }],
        structure: { elements: [], relationships: [], elementKinds: [], relationshipKinds: [] } },
      baseline: { modelState: 'present', objects: {} },
    });
  }

  it.each(['into', 'out of', 'within'] as const)('checks both paths when Git is configured to detect renames %s the Change', async direction => {
    await git('config', 'diff.renames', 'true');
    const inside = path.join(changeDir, 'design.md');
    const outside = path.join(root, direction === 'into' ? 'source.ts' : 'moved.md');
    const from = direction === 'into' ? outside : inside;
    const to = direction === 'into' ? inside : direction === 'out of' ? outside : path.join(changeDir, '新设计.md');
    const a = direction === 'into' ? commit : await revise('Same content to rename.', inside);
    await review(0, a);
    await fs.rename(from, to);
    const b = await commitPaths(from, to);
    if (direction === 'within') expect((await clarify(1, a, b)).reviews.at(-1)?.commit).toBe(b);
    else await rejectUnchanged(() => clarify(1, a, b), 'CLARIFICATION_PATH_SCOPE_INVALID');
  });

  it('accepts nested project paths but does not let diff.relative hide changes at the Git root', async () => {
    await git('config', 'diff.relative', 'true');
    const nested = path.join(root, 'project');
    changeDir = path.join(nested, '.xirang', 'changes', 'c1');
    const nestedContext = (r: number) => ({ ...context(r), projectRoot: nested });
    const nestedClarify = (r: number, b: string) => recordQualityReview({ ...nestedContext(r), reviewKind: 'clarification',
      commit: b, basedOn: commit, result: 'PASS', summary: 'Clarified.', findings: [] });
    await fs.mkdir(changeDir, { recursive: true });
    await recordQualityReview({ ...nestedContext(0), reviewKind: 'full-change', commit, result: 'PASS', summary: 'Reviewed.', findings: [question] });
    const b = await revise('Clarified inside the nested project.');
    expect((await nestedClarify(1, b)).reviews.at(-1)?.commit).toBe(b);
    const lookalike = path.join(root, '.xirang', 'changes', 'c1', 'design.md');
    const c = await revise('Outside the nested project.', lookalike);
    await rejectUnchanged(() => nestedClarify(2, c), 'CLARIFICATION_PATH_SCOPE_INVALID');
  });

  it('does not let Git config ignore an outside gitlink', async () => {
    await git('config', 'diff.ignoreSubmodules', 'all');
    await review(0, commit);
    await git('update-index', '--add', '--cacheinfo', `160000,${commit},external`);
    await git('commit', '-qm', 'add outside gitlink');
    const b = await git('rev-parse', 'HEAD');
    await rejectUnchanged(() => clarify(1, commit, b), 'CLARIFICATION_PATH_SCOPE_INVALID');
  });

  it('reads a committed diff larger than the default Git child-process buffer', async () => {
    await review(0, commit);
    const blob = await git('rev-parse', 'HEAD:source.ts');
    const update = execFileAsync('git', ['update-index', '--index-info'], { cwd: root });
    update.child.stdin!.end(Array.from({ length: 4500 }, (_, idx) =>
      `100644 ${blob}\t.xirang/changes/c1/fixture-${idx}-${'a'.repeat(150)}.md\n`).join(''));
    await update;
    await git('commit', '-qm', 'commit large allowed path list');
    const b = await git('rev-parse', 'HEAD');
    expect((await clarify(1, commit, b)).reviews.at(-1)?.commit).toBe(b);
  });

  it('reads committed bound Records larger than the default Git child-process buffer', async () => {
    const recordPath = path.join(root, '.xirang', 'records', 'ruling.md');
    const a = await revise(boundRecord('c1', 'a'.repeat(1024 * 1024)), recordPath);
    await review(0, a);
    const b = await revise(boundRecord('c1', 'b'.repeat(1024 * 1024)), recordPath);
    expect((await clarify(1, a, b)).reviews.at(-1)).toMatchObject({ commit: b, basedOn: a });
  });

  it.each(['add', 'update', 'delete', 'other owner', 'unbound', 'rebind', 'invalid Record', 'invalid filename', 'nonregular addition', 'nonregular replacement'] as const)(
    'checks active Record ownership and validity from both committed trees: %s', async scenario => {
      const recordPath = path.join(root, '.xirang', 'records', scenario === 'invalid filename' ? 'ruling.txt' : 'ruling.md');
      let a = commit;
      if (['update', 'delete', 'rebind', 'nonregular replacement'].includes(scenario)) {
        a = await revise(boundRecord(scenario === 'rebind' ? 'other' : 'c1', 'Original.'), recordPath);
      }
      await review(0, a);
      const wording = path.join(changeDir, 'design.md');
      await fs.writeFile(wording, 'Reviewed reading only.');
      await fs.mkdir(path.dirname(recordPath), { recursive: true });
      if (scenario === 'delete') await fs.unlink(recordPath);
      else await fs.writeFile(recordPath, scenario === 'invalid Record' ? 'Not a Design Record' : boundRecord(
        scenario === 'other owner' ? 'other' : scenario === 'unbound' ? undefined : 'c1', 'Clarified.'));
      let b: string;
      if (scenario === 'nonregular addition' || scenario === 'nonregular replacement') {
        const blob = await git('hash-object', '-w', recordPath);
        await git('add', '--', wording);
        // Put the valid Record bytes in a non-regular Git entry without creating a platform symlink.
        await git('update-index', '--add', '--cacheinfo', `120000,${blob},.xirang/records/ruling.md`);
        await git('commit', '-qm', 'commit a nonregular Record');
        b = await git('rev-parse', 'HEAD');
      } else b = await commitPaths(wording, recordPath);
      if (scenario === 'add' || scenario === 'update') {
        await fs.unlink(recordPath); // A missing working file cannot invalidate committed ownership.
        expect((await clarify(1, a, b)).reviews.at(-1)).toMatchObject({ commit: b, basedOn: a });
      } else {
        await fs.writeFile(recordPath, boundRecord('c1', 'Correct only in working copy.'));
        await rejectUnchanged(() => clarify(1, a, b), 'CLARIFICATION_PATH_SCOPE_INVALID');
      }
    },
  );

  it('requires a full-change PASS at the revised first Opt base, not supplemental or incremental PASS', async () => {
    const review = (revision: number, reviewKind: 'full-change' | 'incremental' | 'supplemental', at: string) =>
      recordQualityReview({ changeDir, projectRoot: root, expectedRevision: revision, reviewKind, commit: at,
        result: 'PASS', summary: 'Verification passed.', findings: [] });
    const a = await review(0, 'full-change', commit);
    const tasks = path.join(changeDir, 'tasks.md');
    await fs.writeFile(tasks, 'Verify the real CLI outcome and exit status.\n');
    await execFileAsync('git', ['add', '--', tasks], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'change verification directions'], { cwd: root });
    const b = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const deliver = (revision: number) => recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: revision,
      disposition: 'delivered', opinions: [{ opinionId: 'first-inspection', baseCommit: b, resultCommit: b,
        summary: 'No retained changes.', findings: [] }] });
    const supplemental = await review(a.revision, 'supplemental', b);
    await expect(deliver(supplemental.revision)).rejects.toMatchObject({ code: 'OPT_COMMIT_SEQUENCE_INVALID' });
    const incremental = await review(supplemental.revision, 'incremental', b);
    await expect(deliver(incremental.revision)).rejects.toMatchObject({ code: 'OPT_COMMIT_SEQUENCE_INVALID' });
    const full = await review(incremental.revision, 'full-change', b);
    expect((await deliver(full.revision)).opt).toMatchObject({ disposition: 'delivered', opinions: [{ baseCommit: b, resultCommit: b }] });
  });

  it('requires cumulative post-Opt Review and binds Seal to the reviewed descendant', async () => {
    const review = (revision: number, at: string, result: 'PASS' | 'FAIL' = 'PASS', reviewKind: 'full-change' | 'incremental' | 'supplemental' = 'incremental') =>
      recordQualityReview({ changeDir, projectRoot: root, expectedRevision: revision, reviewKind, commit: at, result, summary: 'Independent assessment.', findings: [] });
    const deliver = (revision: number, base: string, result: string, id: string) => recordQualityOpt({
      changeDir, projectRoot: root, expectedRevision: revision, disposition: 'delivered',
      opinions: [{ opinionId: id, baseCommit: base, resultCommit: result, summary: 'Actual delivery.', findings: [] }],
    });
    const save = async (value: number) => {
      await fs.writeFile(path.join(root, 'source.ts'), `export const value = ${value};\n`);
      await execFileAsync('git', ['add', 'source.ts'], { cwd: root });
      await execFileAsync('git', ['commit', '-qm', `value ${value}`], { cwd: root });
      return (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    };
    const seal = (revision: number, at: string) => recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: revision,
      seal: { commit: at, canRun: true, testsExpectedToPass: true, testScope: 'affected behavior', assessment: 'Verified.' } });
    const baseline = await review(0, commit, 'PASS', 'full-change');
    const inspection = await deliver(baseline.revision, commit, commit, 'inspection');
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('needs_optimize');
    expect(inspection.opt).toMatchObject({ opinions: [{ recordedRevision: 2 }] });
    const b = await save(2);
    const changed = await deliver(inspection.revision, commit, b, 'implementation');
    await expect(seal(changed.revision, b)).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
    const unchanged = await deliver(changed.revision, b, b, 'inspection-2');
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('needs_review');
    const oldReview = await review(unchanged.revision, commit);
    await expect(seal(oldReview.revision, b)).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
    const supplemental = await review(oldReview.revision, b, 'PASS', 'supplemental');
    await expect(seal(supplemental.revision, b)).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
    const failed = await review(supplemental.revision, b, 'FAIL');
    const c = await save(3);
    const corrected = await review(failed.revision, c);
    await expect(seal(corrected.revision, b)).rejects.toMatchObject({ code: 'SEAL_REVIEW_COMMIT_MISMATCH' });
    const sealed = await seal(corrected.revision, c);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
    expect(sealed.reviews.at(-1)).toMatchObject({ recordedRevision: corrected.revision, commit: c });
    const next = await deliver(sealed.revision, c, c, 'inspection-after-correction');
    await expect(recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: next.revision,
      disposition: 'not_performed', reason: 'Cannot erase delivery history.' })).rejects.toMatchObject({ code: 'OPT_ALREADY_DELIVERED' });
    const d = await save(4);
    const further = await deliver(next.revision, c, d, 'implementation-2');
    await expect(seal(further.revision, d)).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
  });

  it('requires Review to be recorded after delivery even when it already assessed the exact result commit', async () => {
    const baseline = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline.', findings: [] });
    await execFileAsync('git', ['commit', '--allow-empty', '-qm', 'Opt result'], { cwd: root });
    const resultCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const premature = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: baseline.revision, reviewKind: 'incremental', commit: resultCommit,
      result: 'PASS', summary: 'Recorded before delivery.', findings: [] });
    const delivered = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: premature.revision, disposition: 'delivered',
      opinions: [{ opinionId: 'late-delivery', baseCommit: commit, resultCommit, summary: 'Delivery recorded after the earlier Review.', findings: [] }],
    });
    const file = path.join(changeDir, QUALITY_FILE);
    const before = await fs.readFile(file);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('needs_review');
    await expect(recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: delivered.revision,
      seal: { commit: resultCommit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Needs later Review.' },
    })).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
    expect(await fs.readFile(file)).toEqual(before);
    const reviewed = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: delivered.revision, reviewKind: 'incremental', commit: resultCommit,
      result: 'PASS', summary: 'Recorded after delivery.', findings: [] });
    await recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: reviewed.revision,
      seal: { commit: resultCommit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Later Review covers delivery.' },
    });
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
  });

  it('assigns one write revision to a batch and preserves the last changed obligation across no-change deliveries', async () => {
    const baseline = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline.', findings: [] });
    await execFileAsync('git', ['commit', '--allow-empty', '-qm', 'new delivery state'], { cwd: root });
    const b = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const batch = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: baseline.revision, disposition: 'delivered',
      opinions: [
        { opinionId: 'change', baseCommit: commit, resultCommit: b, summary: 'Changed delivery.', findings: [] },
        { opinionId: 'inspection', baseCommit: b, resultCommit: b, summary: 'Inspection only.', findings: [] },
      ],
    });
    expect(batch.opt).toMatchObject({ opinions: [{ recordedRevision: 2 }, { recordedRevision: 2 }] });
    expect((await readQualityRecordStatus(changeDir, root)).gaps).toContain('POST_OPT_REVIEW_REQUIRED');
    const file = path.join(changeDir, QUALITY_FILE);
    const before = await fs.readFile(file);
    await expect(recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: batch.revision, disposition: 'delivered',
      opinions: [
        { opinionId: 'valid', baseCommit: b, resultCommit: b, summary: 'Valid first item.', findings: [] },
        { opinionId: 'invalid', baseCommit: commit, resultCommit: b, summary: 'Broken chain.', findings: [] },
      ],
    })).rejects.toMatchObject({ code: 'OPT_COMMIT_SEQUENCE_INVALID' });
    expect(await fs.readFile(file)).toEqual(before);
    // Independent root commit cannot cover the delivered result merely by being written later.
    const tree = (await execFileAsync('git', ['rev-parse', `${b}^{tree}`], { cwd: root })).stdout.trim();
    const unrelated = (await execFileAsync('git', ['commit-tree', tree, '-m', 'rewritten root'], { cwd: root })).stdout.trim();
    const review = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: batch.revision, reviewKind: 'incremental', commit: unrelated,
      result: 'PASS', summary: 'Rewritten history.', findings: [] });
    await expect(recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: review.revision,
      seal: { commit: unrelated, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Not a descendant.' },
    })).rejects.toMatchObject({ code: 'POST_OPT_REVIEW_REQUIRED' });
  });

  it('rejects missing and impossible persisted opinion revisions without rewriting the record', async () => {
    const result = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline.', findings: [] });
    const file = path.join(changeDir, QUALITY_FILE);
    for (const sequence of [undefined, 0, result.revision + 1]) {
      const invalid = structuredClone(result);
      Object.assign(invalid.reviews[0], { recordedRevision: sequence });
      const bytes = JSON.stringify(invalid);
      await fs.writeFile(file, bytes);
      await expect(readQualityRecord(changeDir)).rejects.toMatchObject({ code: 'INVALID_QUALITY_RECORD' });
      expect(await fs.readFile(file, 'utf8')).toBe(bytes);
    }
  });

  it.each(['decreasing Review', 'duplicate Review', 'decreasing Opt', 'shared Review/Opt'])
    ('rejects %s revisions in persisted history without rewriting bytes', async malformed => {
      const first = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
        result: 'PASS', summary: 'Baseline.', findings: [] });
      const reviewed = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: first.revision, reviewKind: 'incremental', commit,
        result: 'PASS', summary: 'Independent assessment.', findings: [] });
      const opinion = { baseCommit: commit, resultCommit: commit, summary: 'Read-only inspection.', findings: [] };
      const batch = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: reviewed.revision, disposition: 'delivered',
        opinions: [{ ...opinion, opinionId: 'inspection-1' }, { ...opinion, opinionId: 'inspection-2' }] });
      const valid = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: batch.revision, disposition: 'delivered',
        opinions: [{ ...opinion, opinionId: 'inspection-3' }] });
      expect(await readQualityRecord(changeDir)).toEqual(valid);
      if (valid.opt?.disposition !== 'delivered') throw new Error('Expected delivered fixture');
      expect(valid.opt.opinions.map(item => item.recordedRevision)).toEqual([3, 3, 4]);
      const invalid = structuredClone(valid);
      if (invalid.opt?.disposition !== 'delivered') throw new Error('Expected delivered fixture');
      if (malformed === 'decreasing Review') {
        invalid.reviews[0].recordedRevision = 2;
        invalid.reviews[1].recordedRevision = 1;
      } else if (malformed === 'duplicate Review') {
        invalid.reviews[0].recordedRevision = 2;
      } else if (malformed === 'decreasing Opt') {
        invalid.opt.opinions[0].recordedRevision = 4;
      } else {
        invalid.opt.opinions[0].recordedRevision = 2;
      }
      const file = path.join(changeDir, QUALITY_FILE);
      const bytes = JSON.stringify(invalid);
      await fs.writeFile(file, bytes);
      await expect(readQualityRecord(changeDir)).rejects.toMatchObject({ code: 'INVALID_QUALITY_RECORD' });
      expect(await fs.readFile(file, 'utf8')).toBe(bytes);
    });

  it.each(['canRun', 'testsExpectedToPass'] as const)('rejects a stored Seal with %s=false', async field => {
    const review = await recordQualityReview({
      changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Baseline passes.', findings: [],
    });
    const opt = await recordQualityOpt({
      changeDir, projectRoot: root, expectedRevision: review.revision,
      disposition: 'not_performed', reason: 'No optimization is warranted.',
    });
    await recordQualitySeal({
      changeDir, projectRoot: root, expectedRevision: opt.revision,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    });
    const file = path.join(changeDir, QUALITY_FILE);
    const record = JSON.parse(await fs.readFile(file, 'utf8'));
    record.seal[field] = false;
    await fs.writeFile(file, JSON.stringify(record));

    await expect(readQualityRecordStatus(changeDir, root)).rejects.toMatchObject({ code: 'INVALID_QUALITY_RECORD' });
    await expect(readQualitySeal(changeDir, root)).rejects.toMatchObject({ code: 'INVALID_QUALITY_RECORD' });
  });

  it('rejects a symlinked .xirang/changes parent before creating Quality storage', async () => {
    const changesDir = path.join(root, '.xirang', 'changes');
    const outsideDir = path.join(root, 'outside');
    await fs.rm(changesDir, { recursive: true, force: true });
    await fs.mkdir(outsideDir);
    await fs.symlink(outsideDir, changesDir, 'junction');

    await expect(transactQualityRecord(changeDir, 0, current => current))
      .rejects.toMatchObject({ code: 'UNSAFE_SYMLINK' });
    await expect(fs.access(path.join(outsideDir, 'c1'))).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('requires a passing full-change Review and all latest kinds to pass before sealing', async () => {
    await expect(recordQualitySeal({
      changeDir, projectRoot: root, expectedRevision: 0,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    })).rejects.toMatchObject({ code: 'FULL_CHANGE_REVIEW_REQUIRED' });
    const fullChange = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Whole Change passes.', findings: [] });
    const incrementalFailure = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: fullChange.revision, reviewKind: 'incremental', commit,
      result: 'FAIL', summary: 'Opt update needs correction.', findings: ['Affected path is incorrect'] });
    await expect(recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: incrementalFailure.revision,
      seal: { commit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    })).rejects.toMatchObject({ code: 'FULL_CHANGE_REVIEW_REQUIRED' });
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('needs_review');

    await fs.writeFile(path.join(root, 'source.ts'), 'export const value = 2;\n');
    await execFileAsync('git', ['add', 'source.ts'], { cwd: root });
    await execFileAsync('git', ['commit', '-qm', 'fix incremental finding'], { cwd: root });
    const nextCommit = (await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root })).stdout.trim();
    const incrementalPass = await recordQualityReview({ changeDir, projectRoot: root, expectedRevision: incrementalFailure.revision, reviewKind: 'incremental', commit: nextCommit,
      result: 'PASS', summary: 'Opt update is correct.', findings: [] });
    expect(incrementalPass.reviews.map(item => item.reviewKind)).toEqual(['full-change', 'incremental', 'incremental']);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('needs_optimize');
    const opt = await recordQualityOpt({ changeDir, projectRoot: root, expectedRevision: incrementalPass.revision, disposition: 'not_performed', reason: 'No further optimization.' });
    const sealed = await recordQualitySeal({ changeDir, projectRoot: root, expectedRevision: opt.revision,
      seal: { commit: nextCommit, canRun: true, testsExpectedToPass: true, testScope: 'unit tests', assessment: 'Ready.' },
    });
    expect(sealed.schemaVersion).toBe(5);
    expect((await readQualityRecordStatus(changeDir, root)).status).toBe('all_done');
  });

  it.each([3, 4])('rejects v%s .quality.json explicitly without changing its bytes', async version => {
    const file = path.join(changeDir, QUALITY_FILE);
    const v3Bytes = Buffer.from(JSON.stringify({ schemaVersion: version, changeId: 'c1', revision: 0, reviews: [], opt: null, seal: null }, null, 2));
    await fs.writeFile(file, v3Bytes);
    await expect(readQualityRecordStatus(changeDir, root)).rejects.toMatchObject({ code: 'UNSUPPORTED_QUALITY_VERSION' });
    await expect(recordQualityReview({ changeDir, projectRoot: root, expectedRevision: 0, reviewKind: 'full-change', commit,
      result: 'PASS', summary: 'Must not migrate.', findings: [] })).rejects.toMatchObject({ code: 'UNSUPPORTED_QUALITY_VERSION' });
    expect(await fs.readFile(file)).toEqual(v3Bytes);
  });

  it('does not read legacy files and fails closed for malformed or mismatched v5 JSON', async () => {
    const legacyLog = Buffer.from('legacy log bytes\n');
    await fs.writeFile(path.join(changeDir, '.quality-log.jsonl'), legacyLog);
    expect((await readQualityRecordStatus(changeDir, root)).qualityStatus).toBe('missing');
    expect(await fs.readFile(path.join(changeDir, '.quality-log.jsonl'))).toEqual(legacyLog);
    await fs.writeFile(path.join(changeDir, QUALITY_FILE), '{broken');
    await expect(readQualityRecord(changeDir)).rejects.toMatchObject({ code: 'MALFORMED_QUALITY_RECORD' });
    await fs.writeFile(path.join(changeDir, QUALITY_FILE), JSON.stringify({ schemaVersion: 5, changeId: 'other', revision: 0, reviews: [], opt: null, seal: null }));
    await expect(readQualityRecord(changeDir)).rejects.toMatchObject({ code: 'QUALITY_CHANGE_MISMATCH' });
    await expect(readQualityRecord(path.join(root, 'outside'))).rejects.toBeInstanceOf(QualityEngineError);
  });
});
