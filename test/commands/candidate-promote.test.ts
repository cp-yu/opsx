import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { recordCoverage } from '../../src/core/record/coverage.js';
import { createRecord, updateRecord } from '../../src/core/record/workspace.js';
import { readRecordSemanticContext } from '../../src/core/record/validator.js';
import { SetupCommand } from '../../src/core/setup.js';
import { initializeCandidate } from '../../src/core/candidate/workspace.js';
import { validateCandidate } from '../../src/core/candidate/validator.js';
import {
  promoteCandidate,
  recoverPendingCandidatePromotions,
} from '../../src/core/candidate/promotion.js';
import { SEMANTIC_DIRECTORY_JOURNAL, SEMANTIC_PARTITIONS } from '../../src/core/model/transaction.js';

async function exists(target: string): Promise<boolean> {
  return fs.lstat(target).then(() => true, () => false);
}

async function readFormalTree(root: string): Promise<Map<string, Buffer>> {
  const files = new Map<string, Buffer>();
  const visit = async (directory: string): Promise<void> => {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(target);
      else if (entry.isFile()) files.set(path.relative(root, target), await fs.readFile(target));
    }
  };
  for (const partition of SEMANTIC_PARTITIONS) await visit(path.join(root, '.xirang', 'model', partition));
  return files;
}

async function writeProvenance(root: string, candidate: string) {
  const record = await createRecord(root, 'promotion-source.md', {
    schemaVersion: 4, context: 'build', relatedIdentities: ['project.root'],
    entries: [{ identity: 'intent', nature: 'normative', decision: 'accepted', content: 'Preserve the confirmed exception.' }],
  }, await readRecordSemanticContext(root, 'build'));
  await recordCoverage(root, path.basename(record.path), { candidate: true }, { entries: [
    { identity: 'intent', result: 'not-applicable', reason: 'Provenance fixture' },
  ] });
  await fs.writeFile(path.join(candidate, 'record-source.md'), record.bytes);
  return record;
}

describe('Candidate promotion', () => {
  let root: string;
  let candidate: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-candidate-promote-'));
    await new SetupCommand({
      tools: 'none',
      force: true,
      projectDefinition: 'Candidate promotion test project.',
    }).execute(root);
    await initializeCandidate(root, { kind: 'current' });
    candidate = path.join(root, '.xirang', 'candidate');
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('backs up the complete preimage and replaces formal source exactly', async () => {
    const stale = path.join(root, '.xirang', 'model', 'views', 'stale', 'note.txt');
    await fs.mkdir(path.dirname(stale), { recursive: true });
    await fs.writeFile(stale, 'stale formal source\n');
    const validation = await validateCandidate(root);
    expect(validation.valid).toBe(true);

    const result = await promoteCandidate(root, validation.reviewDigest!, {
      now: () => new Date('2030-01-02T03:04:05.000Z'),
    });

    expect(result.reviewDigest).toBe(validation.reviewDigest);
    expect(await exists(candidate)).toBe(false);
    expect(await exists(path.dirname(stale))).toBe(false);
    const history = path.join(root, result.historyPath);
    expect(await fs.readFile(path.join(history, 'previous', 'views', 'stale', 'note.txt'), 'utf8'))
      .toBe('stale formal source\n');
    expect(await fs.readFile(path.join(history, 'build.md'), 'utf8')).toBe('\n');
    expect(await exists(path.join(history, 'candidate'))).toBe(false);
    const historyEntries = await fs.readdir(history);
    expect(historyEntries.sort()).toEqual(['build.md', 'previous', 'promotion.yaml']);
    const manifest = await fs.readFile(path.join(history, 'promotion.yaml'), 'utf8');
    expect(manifest).toContain(`reviewDigest: ${validation.reviewDigest}`);
    for (const partition of SEMANTIC_PARTITIONS) expect(manifest).toContain(`previous/${partition}`);
    expect(manifest).not.toContain('candidate:');
    expect(manifest).not.toContain(root);
  });

  it('promotes the first Semantic Model when comparison is unavailable', async () => {
    await fs.rm(path.join(root, '.xirang', 'model'), { recursive: true, force: true });
    const validation = await validateCandidate(root);

    expect(validation.comparison.diff).toBe('unavailable');
    expect(validation.diff).toBeUndefined();

    await promoteCandidate(root, validation.reviewDigest!);

    expect(await exists(candidate)).toBe(false);
    for (const partition of SEMANTIC_PARTITIONS) {
      expect(await exists(path.join(root, '.xirang', 'model', partition))).toBe(true);
    }
  });

  it.each(['build.md', 'candidate.yaml', 'record-source.md'])('rejects stale %s bytes without changing formal source or history', async (file) => {
    const record = file === 'record-source.md' ? await writeProvenance(root, candidate) : undefined;
    const validation = await validateCandidate(root);
    const before = await readFormalTree(root);
    const original = await fs.readFile(path.join(candidate, file), 'utf8');
    const edited = file === 'build.md' ? 'changed section\n'
      : file === 'candidate.yaml' ? original.replace(/createdAt: .+/, 'createdAt: 2030-01-01T00:00:00.000Z')
      : original.replace('Preserve', 'Retain');
    await fs.writeFile(path.join(candidate, file), edited);

    await expect(promoteCandidate(root, validation.reviewDigest!)).rejects.toThrow(record ? /digest mismatch[\s\S]*CANDIDATE_RECORD_COVERAGE/i : /digest mismatch/i);
    if (record) expect(await fs.readFile(record.absolutePath)).toEqual(record.bytes);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
    expect(await exists(path.join(root, '.xirang', 'history', 'builds'))).toBe(false);
  });

  it('reports digest mismatch when the model and build notes disappear but Candidate metadata remains', async () => {
    const reviewed = await validateCandidate(root);
    const before = await readFormalTree(root);
    await fs.unlink(path.join(candidate, 'build.md'));
    for (const partition of SEMANTIC_PARTITIONS) {
      const directory = path.join(candidate, partition);
      for (const name of await fs.readdir(directory)) await fs.rm(path.join(directory, name), { recursive: true });
    }
    await expect(promoteCandidate(root, reviewed.reviewDigest!)).rejects.toThrow(/digest mismatch[\s\S]*MISSING_PROJECT_ROOT/i);
    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(path.join(candidate, 'candidate.yaml'))).toBe(true);
    expect(await exists(path.join(root, '.xirang', 'history', 'builds'))).toBe(false);
  });

  it.each(['changed', 'missing'] as const)('promotes the reviewed snapshot without removing an active Record that is %s', async status => {
    const record = await writeProvenance(root, candidate);
    const reviewed = await validateCandidate(root);
    const current = record.bytes.toString('utf8').replace('Preserve', 'Keep');
    if (status === 'missing') await fs.rm(record.absolutePath);
    else await fs.writeFile(record.absolutePath, current);
    const promoted = await promoteCandidate(root, reviewed.reviewDigest!);
    expect(promoted.record).toEqual({ filename: path.basename(record.path), status });
    expect(await fs.readFile(path.join(root, promoted.historyPath, 'record-source.md'))).toEqual(record.bytes);
    if (status === 'missing') expect(await exists(record.absolutePath)).toBe(false);
    else expect(await fs.readFile(record.absolutePath, 'utf8')).toBe(current);
  });

  it('reports successful Record removal even if releasing the Record lock fails', async () => {
    const record = await writeProvenance(root, candidate);
    const review = await validateCandidate(root);
    const lock = path.join(root, '.xirang', '.record-write-lock');
    const rmdir = fs.rmdir.bind(fs);
    const release = vi.spyOn(fs, 'rmdir').mockImplementation(async (target, options) => {
      if (target === lock) throw new Error('injected release failure');
      await rmdir(target, options);
    });
    const warnings = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const promoted = await promoteCandidate(root, review.reviewDigest!);
      expect(promoted.record).toEqual({ filename: path.basename(record.path), status: 'removed' });
      expect(await exists(record.absolutePath)).toBe(false);
      expect(await exists(lock)).toBe(true);
      expect(warnings).toHaveBeenCalledWith(expect.stringMatching(/record write lock.*injected release failure/i));
    } finally { release.mockRestore(); warnings.mockRestore(); }
  });

  it('serializes CLI cleanup against an overlapping Record update', async () => {
    const record = await writeProvenance(root, candidate);
    const filename = path.basename(record.path);
    const review = await validateCandidate(root);
    const patch = { entries: { upsert: [{ ...record.document.payload.entries[0], content: 'New revision' }] } };
    const context = await readRecordSemanticContext(root, 'build');
    const unlink = fs.unlink.bind(fs);
    let rival: unknown;
    const boundary = vi.spyOn(fs, 'unlink').mockImplementation(async file => {
      if (file === record.absolutePath) {
        rival = await updateRecord(root, filename, patch, context).catch(error => error);
      }
      await unlink(file);
    });
    try {
      const promoted = await promoteCandidate(root, review.reviewDigest!);
      expect(rival).toMatchObject({ code: 'RECORD_WRITE_BUSY' });
      expect(promoted.record).toEqual({ filename, status: 'removed' });
      expect(await exists(record.absolutePath)).toBe(false);
      expect(await fs.readFile(path.join(root, promoted.historyPath, 'record-source.md'))).toEqual(record.bytes);
    } finally {
      boundary.mockRestore();
    }
  });

  it('rejects Candidate revalidation failures before formal writes', async () => {
    const validation = await validateCandidate(root);
    const before = await readFormalTree(root);
    await fs.writeFile(path.join(candidate, 'build.md'), Buffer.from('invalid  \r\n'));

    await expect(promoteCandidate(root, validation.reviewDigest!)).rejects.toThrow(/validation failed/i);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
  });

  it.each(['build.md', 'candidate.yaml', 'record-source.md'])('rolls back after post-write digest revalidation detects concurrent %s changes', async (file) => {
    const record = file === 'record-source.md' ? await writeProvenance(root, candidate) : undefined;
    const original = await fs.readFile(path.join(candidate, file), 'utf8');
    const modified = file === 'build.md' ? 'concurrent change\n'
      : file === 'candidate.yaml' ? original.replace(/createdAt: .+/, 'createdAt: 2030-01-01T00:00:00.000Z')
      : original.replace('Preserve', 'Retain');
    const validation = await validateCandidate(root);
    const before = await readFormalTree(root);

    await expect(promoteCandidate(root, validation.reviewDigest!, {
      transactionFilesystem: {
        rename: async (source, target) => {
          await fs.rename(source, target);
          if (target === path.join(root, '.xirang', 'model', 'views')
            && source.includes('.candidate-promotion-')
            && !source.includes('.backup-')) {
            const build = path.join(path.dirname(source), 'candidate', file);
            await fs.chmod(build, 0o644);
            await fs.writeFile(build, modified);
          }
        },
      },
    })).rejects.toThrow(record ? /digest mismatch during promotion[\s\S]*CANDIDATE_RECORD_COVERAGE/i : /digest mismatch during promotion/i);
    if (record) expect(await fs.readFile(record.absolutePath)).toEqual(record.bytes);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
    expect(await fs.readFile(path.join(candidate, file), 'utf8')).toBe(modified);
    expect(await fs.readdir(path.join(root, '.xirang', 'history', 'builds')).catch(() => [])).toEqual([]);
  });

  it('rejects and preserves files added after target installation', async () => {
    const validation = await validateCandidate(root);
    const before = await readFormalTree(root);

    await expect(promoteCandidate(root, validation.reviewDigest!, {
      transactionFilesystem: {
        rename: async (source, target) => {
          await fs.rename(source, target);
          if (target === path.join(root, '.xirang', 'model', 'views')
            && source.includes('.candidate-promotion-')
            && !source.includes('.backup-')) {
            await fs.writeFile(path.join(target, 'unreviewed.txt'), 'late formal edit\n');
          }
        },
      },
    })).rejects.toThrow(/does not exactly match/i);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
    const recoveryRoot = path.join(root, '.xirang', 'history', 'recovery');
    const recoveryEntry = (await fs.readdir(recoveryRoot))[0];
    expect(await fs.readFile(path.join(recoveryRoot, recoveryEntry, 'views', 'unreviewed.txt'), 'utf8'))
      .toBe('late formal edit\n');
  });

  it('rejects concurrent formal edits and preserves them outside Candidate history', async () => {
    const validation = await validateCandidate(root);
    const concurrent = path.join(root, '.xirang', 'model', 'views', 'concurrent.txt');
    let injected = false;

    await expect(promoteCandidate(root, validation.reviewDigest!, {
      transactionFilesystem: {
        stat: async (target) => {
          if (!injected && target === path.join(root, '.xirang', 'model', 'elements')) {
            injected = true;
            await fs.writeFile(concurrent, 'concurrent formal edit\n');
          }
          return fs.stat(target);
        },
      },
    })).rejects.toThrow(/changed while promotion was preparing/i);

    expect(await fs.readFile(concurrent, 'utf8')).toBe('concurrent formal edit\n');
    expect(await exists(candidate)).toBe(true);
    expect(await fs.readdir(path.join(root, '.xirang', 'history', 'builds')).catch(() => [])).toEqual([]);
  });

  it('preserves recovered Candidate when an active Candidate already exists', async () => {
    const staging = path.join(root, '.xirang', '.candidate-promotion-active-exists');
    const frozen = path.join(staging, 'candidate');
    for (const partition of SEMANTIC_PARTITIONS) await fs.mkdir(path.join(frozen, partition), { recursive: true });
    await fs.writeFile(path.join(frozen, 'build.md'), 'recovered candidate\n');
    await fs.writeFile(path.join(staging, 'candidate-promotion.json'), `${JSON.stringify({
      schemaVersion: 1,
      historyPath: '.xirang/history/builds/active-exists',
      reviewDigest: 'b'.repeat(64),
    }, null, 2)}\n`);

    await recoverPendingCandidatePromotions(root);

    expect(await exists(candidate)).toBe(true);
    expect(await exists(staging)).toBe(false);
    expect(await fs.readFile(path.join(
      root,
      '.xirang',
      'history',
      'recovery',
      '.candidate-promotion-active-exists',
      'candidate',
      'build.md',
    ), 'utf8')).toBe('recovered candidate\n');
  });

  it('recovers an interrupted directory swap from its durable journal', async () => {
    const before = await readFormalTree(root);
    const staging = path.join(root, '.xirang', '.candidate-promotion-interrupted');
    const backup = path.join(staging, '.backup-interrupted');
    const historyPath = '.xirang/history/builds/interrupted';
    await fs.mkdir(backup, { recursive: true });
    await fs.writeFile(path.join(staging, 'candidate-promotion.json'), `${JSON.stringify({
      schemaVersion: 1,
      historyPath,
      reviewDigest: 'a'.repeat(64),
    }, null, 2)}\n`);
    await fs.writeFile(path.join(staging, SEMANTIC_DIRECTORY_JOURNAL), `${JSON.stringify({
      schemaVersion: 1,
      state: 'prepared',
      formalFingerprint: 'unused-during-recovery',
      targetFingerprint: 'unused-during-recovery',
      targetFingerprints: Object.fromEntries(SEMANTIC_PARTITIONS.map(partition => [partition, 'expected-target'])),
      backupDirectory: '.backup-interrupted',
      existed: Object.fromEntries(SEMANTIC_PARTITIONS.map(partition => [partition, true])),
    }, null, 2)}\n`);
    await fs.rename(candidate, path.join(staging, 'candidate'));
    for (const partition of SEMANTIC_PARTITIONS) {
      await fs.rename(path.join(root, '.xirang', 'model', partition), path.join(backup, partition));
    }
    await fs.mkdir(path.join(root, '.xirang', 'model', 'elements'), { recursive: true });
    await fs.writeFile(path.join(root, '.xirang', 'model', 'elements', 'partial.md'), 'partial\n');
    await fs.mkdir(path.join(root, ...historyPath.split('/')), { recursive: true });

    await recoverPendingCandidatePromotions(root);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
    expect(await exists(staging)).toBe(false);
    expect(await exists(path.join(root, ...historyPath.split('/')))).toBe(false);
    expect(await fs.readFile(path.join(
      root,
      '.xirang',
      'history',
      'recovery',
      '.candidate-promotion-interrupted',
      'elements',
      'partial.md',
    ), 'utf8')).toBe('partial\n');
  });

  it('rolls back formal writes and removes incomplete history when the transaction fails', async () => {
    await fs.writeFile(path.join(candidate, 'views', 'index.md'),
      '---\nentity: authored-view\nidentity: index\ninclude: "*"\n---\n');
    const validation = await validateCandidate(root);
    expect(validation.valid).toBe(true);
    const before = await readFormalTree(root);

    await expect(promoteCandidate(root, validation.reviewDigest!, {
      transactionFilesystem: {
        rename: async (source, target) => {
          if (target === path.join(root, '.xirang', 'model', 'elements')
            && source.includes('.candidate-promotion-')
            && !source.includes('.backup-')) {
            throw Object.assign(new Error('injected transaction failure'), { code: 'EIO' });
          }
          return fs.rename(source, target);
        },
      },
    })).rejects.toThrow(/injected transaction failure/);

    expect(await readFormalTree(root)).toEqual(before);
    expect(await exists(candidate)).toBe(true);
    const builds = path.join(root, '.xirang', 'history', 'builds');
    expect(await fs.readdir(builds).catch(() => [])).toEqual([]);
  });
});
