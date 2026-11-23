import { createHash } from 'node:crypto';
import { canonicalJson } from '../../../src/core/semantic-diff.js';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readChangeRecordStatus, recordCoverage } from '../../../src/core/record/coverage.js';
import { bindRecord, createRecord, discardRecord, renameRecord, showRecord, updateRecord } from '../../../src/core/record/workspace.js';
import { readRecordSemanticContext } from '../../../src/core/record/validator.js';
import { initializeCandidate } from '../../../src/core/candidate/workspace.js';
import { elementUnit, minimalModel, writeChangeDelta, writeModel, writeProjectModel } from '../../helpers/model-fixture.js';

const roots: string[] = [];
afterEach(async () => { for (const root of roots.splice(0)) await fs.rm(root, { recursive: true, force: true }); });

const entries = [
  { identity: 'conjunctive', nature: 'normative' as const, decision: 'accepted' as const, content: '当前画像为 A、C 时，事件 ABC、ACD 可以入选；事件 AB 不行（缺少 C）。' },
  { identity: 'limit', nature: 'normative' as const, decision: 'accepted' as const, content: '最多 5 本。' },
  { identity: 'why', nature: 'informative' as const, decision: 'accepted' as const, content: '背景。' },
];
const sections = '## ADDED Sections\n\n### Section: 选择候选\n\n候选必须覆盖全部标签。\n\n#### Acceptance Case: 多标签全覆盖\n\nA、C 时 ABC 入选。\n';

async function changeSetup(extraEntries: import('../../../src/core/record/types.js').RecordEntry[] = []) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-coverage-'));
  roots.push(root);
  await writeProjectModel(root, minimalModel({ elements: [{ identity: 'kept', kind: 'capability', parent: 'root', sections: '## Specification\n\n### Section: 限额\n\n最多 5 本。\n' }] }));
  const changeDir = await writeChangeDelta(root, 'sample', {
    'proposal.md': '## Why\n\nEnough context for a valid change proposal.\n\n## What Changes\n\n- Add selection.\n',
    'elements/select.md': `---\noperation: ADDED\n${elementUnit({ identity: 'select', parent: 'root', sections }).slice(4)}`,
  });
  const record = await createRecord(root, 'sample.md', { schemaVersion: 4, context: 'change', entries: [...entries, ...extraEntries] }, await readRecordSemanticContext(root, 'change'));
  const id = path.basename(record.path);
  await bindRecord(root, id, 'sample');
  return { root, changeDir, record: await showRecord(root, id), id };
}

const covered = {
  entries: [
    { identity: 'conjunctive', result: 'covered', details: [
      { detail: 'A、C 时 ABC 入选', location: { element: 'select', section: '选择候选', acceptanceCase: '多标签全覆盖' }, quote: 'A、C 时 ABC 入选' },
      { detail: '候选覆盖全部标签', location: { element: 'select', section: '选择候选' }, quote: '候选必须覆盖全部标签' },
    ] },
    { identity: 'limit', result: 'covered', details: [{ detail: '最多 5 本', location: { element: 'kept', section: '限额' }, quote: '最多  5 本' }] },
  ],
};

function withRecomputedChecksum(receipt: Record<string, unknown>): string {
  const { checksum: _previous, ...fields } = receipt;
  const checksum = createHash('sha256').update(canonicalJson(fields)).digest('hex');
  return JSON.stringify({ ...fields, checksum });
}

describe('记录覆盖检查结果', () => {
  it('绑定不能转移，重复绑定不改字节，rename 和 discard 以当前文件名管理归属', async () => {
    const { root, id, record } = await changeSetup();
    await writeChangeDelta(root, 'other', { 'proposal.md': 'Another change' });
    await bindRecord(root, id, 'sample');
    expect((await showRecord(root, id)).bytes).toEqual(record.bytes);
    await expect(bindRecord(root, id, 'other')).rejects.toMatchObject({ code: 'RECORD_ALREADY_BOUND' });
    await expect(recordCoverage(root, id, { change: 'other' }, covered)).rejects.toMatchObject({ code: 'RECORD_NOT_BOUND' });
    await renameRecord(root, id, 'renamed.md');
    expect(await readChangeRecordStatus(root, 'sample')).toEqual([{ filename: 'renamed.md', coverage: 'missing' }]);
    await discardRecord(root, 'renamed.md');
    expect(await readChangeRecordStatus(root, 'sample')).toEqual([]);
  });

  it.each(['block', 'indented', 'flow'] as const)('首次绑定仅插入归属，并保留 %s 表示、注释与原有换行', async style => {
    const { root } = await changeSetup();
    const filename = 'unsigned.md';
    const record = await createRecord(root, filename, { schemaVersion: 4, context: 'change', entries }, await readRecordSemanticContext(root, 'change'));
    const fingerprint = record.document.metadata.semanticModelFingerprint;
    const fields = `entity: confirmed-design-record\nsemanticModelFingerprint: ${fingerprint}`;
    const header = style === 'flow' ? `{${fields.replace('\n', ', ')},} # preserve header`
      : `# preserve header\n${fields.split('\n').map(line => (style === 'indented' ? '  ' : '') + line).join('\n')}`;
    const before = record.bytes.toString('utf8').replace(fields, header).replace('schemaVersion: 4', '# preserve body\nschemaVersion: 4').replaceAll('\n', '\r\n');
    await fs.writeFile(record.absolutePath, before);
    await bindRecord(root, filename, 'sample');
    const after = await showRecord(root, filename);
    expect(after.document.metadata.change).toBe('sample');
    const inserted = style === 'flow' ? 'change: sample, ' : `change: sample\r\n${style === 'indented' ? '  ' : ''}`;
    expect(after.bytes.toString('utf8').replace(inserted, '')).toBe(before);
  });

  it('锁释放失败不覆盖成功结果或原操作错误，锁保持失败关闭', async () => {
    const { root } = await changeSetup();
    const context = await readRecordSemanticContext(root, 'change');
    await createRecord(root, 'unsigned.md', { schemaVersion: 4, context: 'change', entries }, context);
    const lock = path.join(root, '.xirang', '.record-write-lock');
    const rmdir = fs.rmdir.bind(fs);
    const release = vi.spyOn(fs, 'rmdir').mockImplementation(async (target, options) => {
      if (target === lock) throw new Error('injected release failure');
      await rmdir(target, options);
    });
    const warnings = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await expect(bindRecord(root, 'unsigned.md', 'sample')).resolves.toBeUndefined();
      expect((await showRecord(root, 'unsigned.md')).document.metadata.change).toBe('sample');
      await expect(bindRecord(root, 'unsigned.md', 'sample')).rejects.toMatchObject({ code: 'RECORD_WRITE_BUSY' });
      await rmdir(lock);
      await expect(bindRecord(root, 'absent.md', 'sample')).rejects.toMatchObject({ code: 'RECORD_NOT_FOUND' });
      expect(warnings).toHaveBeenCalledTimes(2);
    } finally { release.mockRestore(); warnings.mockRestore(); }
  });

  it('并行绑定和更新不覆盖刚公布的归属；重试更新保留归属', async () => {
    const { root } = await changeSetup();
    await writeChangeDelta(root, 'other', { 'proposal.md': 'Another change' });
    const filename = 'unsigned.md';
    const context = await readRecordSemanticContext(root, 'change');
    const record = await createRecord(root, filename, { schemaVersion: 4, context: 'change', entries }, context);
    const patch = { entries: { upsert: [{ ...entries[0], content: 'Updated content' }] } };
    const rename = fs.rename.bind(fs);
    let rivals: unknown[] = [];
    const barrier = vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (to === record.absolutePath) {
        rivals = await Promise.all([
          bindRecord(root, filename, 'other').catch(error => error),
          updateRecord(root, filename, patch, context).catch(error => error),
        ]);
      }
      await rename(from, to);
    });
    try { await bindRecord(root, filename, 'sample'); }
    finally { barrier.mockRestore(); }
    expect(rivals).toEqual([expect.objectContaining({ code: 'RECORD_WRITE_BUSY' }), expect.objectContaining({ code: 'RECORD_WRITE_BUSY' })]);
    await expect(bindRecord(root, filename, 'other')).rejects.toMatchObject({ code: 'RECORD_ALREADY_BOUND' });
    const revised = await updateRecord(root, filename, patch, context);
    expect(revised.record.document.metadata.change).toBe('sample');
    expect(revised.record.document.payload.entries).toContainEqual(patch.entries.upsert[0]);
  });

  it('每份覆盖独立：Record 改动、相关正式位置改动和 Delta 改动分别报告', async () => {
    const { root, changeDir, id } = await changeSetup();
    const context = await readRecordSemanticContext(root, 'change');
    await createRecord(root, 'second.md', { schemaVersion: 4, context: 'change', entries: [entries[0]] }, context);
    await expect(bindRecord(root, 'second.md', 'absent')).rejects.toMatchObject({ code: 'INVALID_CHANGE_PATH' });
    await expect(recordCoverage(root, 'second.md', { change: 'sample' }, covered)).rejects.toMatchObject({ code: 'RECORD_NOT_BOUND' });
    await bindRecord(root, 'second.md', 'sample');
    await recordCoverage(root, id, { change: 'sample' }, covered);
    await recordCoverage(root, 'second.md', { change: 'sample' }, { entries: [covered.entries[0]] });
    const statuses = () => readChangeRecordStatus(root, 'sample');
    const current = [{ filename: id, coverage: 'current' }, { filename: 'second.md', coverage: 'current' }];
    await fs.writeFile(path.join(changeDir, 'tasks.md'), 'Plan-only changes');
    await expect(statuses()).resolves.toEqual(current);
    const formal = path.join(root, '.xirang', 'model', 'elements', 'kept.md');
    const before = await fs.readFile(formal, 'utf8');
    await fs.writeFile(formal, before + '\n### Section: Unrelated\n\nUnrelated text.\n');
    await expect(statuses()).resolves.toEqual(current);
    await fs.writeFile(formal, before.replace('最多 5 本', '最多 7 本'));
    await expect(statuses()).resolves.toEqual([{ ...current[0], drift: ['kept#限额'] }, current[1]]);
    await updateRecord(root, 'second.md', { entries: { upsert: [{ ...entries[0], content: 'Revised wording' }] } }, context);
    await expect(statuses()).resolves.toEqual([{ ...current[0], drift: ['kept#限额'] }, { ...current[1], coverage: 'stale' }]);
    const delta = path.join(changeDir, 'elements', 'select.md');
    await fs.appendFile(delta, '\nA change to the intended section.\n');
    expect((await statuses()).map(r => r.coverage)).toEqual(['stale', 'stale']);
  });

  it('不完整的覆盖凭据不能报告 current，无论正式模型是否已漂移', async () => {
    const { root, id } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    const receipt = path.join(root, result.path);
    const saved = JSON.parse(await fs.readFile(receipt, 'utf8'));
    const status = () => readChangeRecordStatus(root, 'sample');
    await fs.writeFile(receipt, withRecomputedChecksum(saved));
    await expect(status()).resolves.toEqual([{ filename: id, coverage: 'current' }]);
    const { entries, ...withoutEntries } = saved;
    const incompleteBaseline = saved.baseline.filter(({ ref }: { ref: { element?: string } }) => ref.element !== 'kept');
    for (const receiptWithoutDisposition of [withoutEntries, { ...saved, entries: [entries[0]], baseline: incompleteBaseline }]) {
      await fs.writeFile(receipt, withRecomputedChecksum(receiptWithoutDisposition));
      await expect(status()).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
    }
    const formal = path.join(root, '.xirang', 'model', 'elements', 'kept.md');
    await fs.writeFile(formal, (await fs.readFile(formal, 'utf8')).replace('最多 5 本', '最多 7 本'));
    await fs.writeFile(receipt, withRecomputedChecksum(saved));
    await expect(status()).resolves.toEqual([{ filename: id, coverage: 'current', drift: ['kept#限额'] }]);
    await fs.writeFile(receipt, withRecomputedChecksum({ ...saved, baseline: incompleteBaseline }));
    await expect(status()).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
  });

  it('损坏的凭据编码或快照值报告 stale，不误报正式模型 drift', async () => {
    const { root, id } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    const receipt = path.join(root, result.path);
    const original = await fs.readFile(receipt, 'utf8');
    const status = () => readChangeRecordStatus(root, 'sample');
    const i = Buffer.from(original).indexOf(Buffer.from('A、C 时 ABC 入选'), Buffer.from(original).indexOf(Buffer.from('"quote":')));
    expect(i).toBeGreaterThan(0);
    const invalid = Buffer.from(original);
    invalid[i] = 0xff;
    await fs.writeFile(receipt, invalid);
    await expect(status()).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
    const saved = JSON.parse(original);
    for (const value of [42, { name: '限额', body: 42, acceptanceCases: [] }, { name: 'different', body: 'text', acceptanceCases: [] }]) {
      saved.baseline.find((item: { ref: { element?: string } }) => item.ref.element === 'kept').value = value;
      await fs.writeFile(receipt, withRecomputedChecksum(saved));
      await expect(status()).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
    }
  });

  it('结构正确但被改写的摘录、位置或基准不得作为当前覆盖或 drift 证据', async () => {
    const { root, id } = await changeSetup();
    const receipt = path.join(root, (await recordCoverage(root, id, { change: 'sample' }, covered)).path);
    const original = await fs.readFile(receipt, 'utf8');
    const status = () => readChangeRecordStatus(root, 'sample');
    await fs.writeFile(receipt, JSON.stringify(JSON.parse(original)));
    await expect(status()).resolves.toEqual([{ filename: id, coverage: 'current' }]);
    const wrongQuote = JSON.parse(original);
    wrongQuote.entries[1].details[0].quote = 'This text does not appear in the target.';
    const wrongLocation = JSON.parse(original);
    wrongLocation.entries[1].details[0].location = { element: '!not an identity' };
    wrongLocation.baseline[2] = { ref: wrongLocation.entries[1].details[0].location, value: null };
    const wrongBaseline = JSON.parse(original);
    wrongBaseline.baseline[2].value.body = 'This is not the captured content.';
    for (const broken of [wrongQuote, wrongLocation, wrongBaseline]) {
      await fs.writeFile(receipt, JSON.stringify(broken));
      await expect(status()).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
    }
  });

  it('装饰字符并非摘录，失败不覆盖已有 Change 凭据', async () => {
    const { root, id } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    const receipt = path.join(root, result.path);
    const original = await fs.readFile(receipt);
    await expect(recordCoverage(root, id, { change: 'sample' }, { entries: [covered.entries[0], {
      ...covered.entries[1], details: [{ ...covered.entries[1].details[0], quote: '**' }],
    }] })).rejects.toMatchObject({ code: 'INVALID_COVERAGE', diagnostics: [expect.objectContaining({ code: 'INVALID_COVERAGE_INPUT' })] });
    expect(await fs.readFile(receipt)).toEqual(original);
  });

  it('无效 UTF-8 的 Delta 使状态过期，但仍拒绝写入新覆盖', async () => {
    const { root, changeDir, id } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    const receipt = path.join(root, result.path);
    const valid = await fs.readFile(receipt);
    await fs.appendFile(path.join(changeDir, 'elements', 'select.md'), Buffer.from([0xff]));
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: id, coverage: 'stale' }]);
    await expect(recordCoverage(root, id, { change: 'sample' }, covered)).rejects.toThrow(/NON_UTF8_UNIT_CONTENT/);
    expect(await fs.readFile(receipt)).toEqual(valid);
  });

  it('rename 和 discard 失败时恢复原有有效覆盖', async () => {
    const { root, id, record } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    const receipt = path.join(root, result.path);
    const original = await fs.readFile(receipt);
    const deny = Object.assign(new Error('Cannot write Record directory'), { code: 'EACCES' });
    const rename = fs.rename.bind(fs);
    const status = () => readChangeRecordStatus(root, 'sample');
    const expected = [{ filename: id, coverage: 'current' }];
    const moveFailure = vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (from === record.absolutePath) {
        await expect(status()).resolves.toEqual(expected);
        throw deny;
      }
      await rename(from, to);
    });
    try {
      await expect(renameRecord(root, id, 'new.md')).rejects.toMatchObject({ code: 'EACCES' });
      await expect(discardRecord(root, id)).rejects.toMatchObject({ code: 'EACCES' });
    } finally {
      moveFailure.mockRestore();
    }
    expect(await fs.readFile(receipt)).toEqual(original);
    expect(await readChangeRecordStatus(root, 'sample')).toEqual([{ filename: id, coverage: 'current' }]);
  });

  it('无法失效源凭据时撤回已经发布的改名或丢弃', async () => {
    const { root, id, record } = await changeSetup();
    const receipt = path.join(root, (await recordCoverage(root, id, { change: 'sample' }, covered)).path);
    const original = await fs.readFile(receipt);
    const rename = fs.rename.bind(fs);
    const deny = vi.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
      if (from === receipt) throw Object.assign(new Error('Cannot move receipt'), { code: 'EACCES' });
      await rename(from, to);
    });
    try {
      await expect(renameRecord(root, id, 'new.md')).rejects.toMatchObject({ code: 'EACCES' });
      await expect(discardRecord(root, id)).rejects.toMatchObject({ code: 'EACCES' });
    } finally { deny.mockRestore(); }
    expect((await showRecord(root, id)).bytes).toEqual(record.bytes);
    await expect(showRecord(root, 'new.md')).rejects.toMatchObject({ code: 'RECORD_NOT_FOUND' });
    expect(await fs.readFile(receipt)).toEqual(original);
    expect(await readChangeRecordStatus(root, 'sample')).toEqual([{ filename: id, coverage: 'current' }]);
  });

  it('绑定 Change 不再存在时仍能重命名与丢弃活动记录', async () => {
    const { root, changeDir, id } = await changeSetup();
    await fs.rm(changeDir, { recursive: true });
    expect((await renameRecord(root, id, 'new.md')).document.metadata.change).toBe('sample');
    await discardRecord(root, 'new.md');
    await expect(showRecord(root, 'new.md')).rejects.toMatchObject({ code: 'RECORD_NOT_FOUND' });
  });

  it('可为文件名长度达到上限的活动 Record 绑定并记录有效覆盖', async () => {
    const { root, id } = await changeSetup();
    const filename = `${'a'.repeat(252)}.md`;
    const context = await readRecordSemanticContext(root, 'change');
    await createRecord(root, filename, { schemaVersion: 4, context: 'change', entries }, context);
    await bindRecord(root, filename, 'sample');
    const status = () => readChangeRecordStatus(root, 'sample');
    await expect(status()).resolves.toContainEqual({ filename, coverage: 'missing' });
    await recordCoverage(root, filename, { change: 'sample' }, covered);
    await expect(status()).resolves.toContainEqual({ filename, coverage: 'current' });
    await expect(status()).resolves.toContainEqual({ filename: id, coverage: 'missing' });
  });

  it('重命名后返回曾用文件名也必须重新检查覆盖', async () => {
    const { root, id } = await changeSetup();
    await recordCoverage(root, id, { change: 'sample' }, covered);
    await renameRecord(root, id, 'changed.md');
    await renameRecord(root, 'changed.md', id);
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: id, coverage: 'missing' }]);
  });

  it('文件名身份使用准确名称，不为不同大小写的别名产生覆盖凭据', async () => {
    const { root, id } = await changeSetup();
    await expect(recordCoverage(root, id.toUpperCase().replace(/MD$/, 'md'), { change: 'sample' }, covered))
      .rejects.toMatchObject({ code: 'RECORD_NOT_FOUND' });
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: id, coverage: 'missing' }]);
    await recordCoverage(root, id, { change: 'sample' }, covered);
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: id, coverage: 'current' }]);
  });

  it('大小写改名保留绑定，旧名称收据不计为新名称的覆盖', async () => {
    const { root, id } = await changeSetup();
    await recordCoverage(root, id, { change: 'sample' }, covered);
    await renameRecord(root, id, 'Sample.md');
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: 'Sample.md', coverage: 'missing' }]);
    await recordCoverage(root, 'Sample.md', { change: 'sample' }, covered);
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toEqual([{ filename: 'Sample.md', coverage: 'current' }]);
  });

  it('路由头不可读时公开错误，不把已绑定的记录当作不存在', async () => {
    const { root, record } = await changeSetup();
    await fs.writeFile(record.absolutePath, record.bytes.toString('utf8').replace('change: sample', 'change: ['));
    await expect(readChangeRecordStatus(root, 'sample')).rejects.toThrow(/sample\.md/);
  });

  it('路由注释中的无效 UTF-8 不得被替换后读取', async () => {
    const { root, record } = await changeSetup();
    const opening = Buffer.from('---\n');
    await fs.writeFile(record.absolutePath, Buffer.concat([opening, Buffer.from([35, 32, 255, 10]), record.bytes.subarray(opening.length)]));
    await expect(readChangeRecordStatus(root, 'sample')).rejects.toMatchObject({ code: 'INVALID_RECORD_ROUTING' });
  });

  it('只覆盖一个正式 Acceptance Case 时，忽略同段其他案例，只报告该案例自身的 drift', async () => {
    const { root } = await changeSetup();
    const formal = path.join(root, '.xirang', 'model', 'elements', 'kept.md');
    const unit = await fs.readFile(formal, 'utf8') + '\n#### Acceptance Case: 已覆盖\n\n符合条件时接受。\n\n#### Acceptance Case: 其他边界\n\n不符合时拒绝。\n';
    await fs.writeFile(formal, unit);
    const filename = 'case.md';
    await createRecord(root, filename, { schemaVersion: 4, context: 'change', entries: [entries[1]] }, await readRecordSemanticContext(root, 'change'));
    await bindRecord(root, filename, 'sample');
    await recordCoverage(root, filename, { change: 'sample' }, { entries: [{ ...covered.entries[1], details: [{
      detail: '符合条件时接受', location: { element: 'kept', section: '限额', acceptanceCase: '已覆盖' }, quote: '符合条件时接受。',
    }] }] });
    const current = { filename, coverage: 'current' };
    await fs.writeFile(formal, unit.replace('不符合时拒绝', '不符合时延期'));
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toContainEqual(current);
    await fs.writeFile(formal, unit.replace('符合条件时接受', '符合条件时排队'));
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toContainEqual({ ...current, drift: ['kept#限额#已覆盖'] });
  });

  it('即使没有覆盖明细，也报告显式关联对象和结构对象各自的变化', async () => {
    const { root } = await changeSetup();
    const filename = 'scope.md';
    await createRecord(root, filename, {
      schemaVersion: 4, context: 'change', relatedIdentities: ['root'], structure: { elements: [{ identity: 'kept', title: 'kept' }] },
    }, await readRecordSemanticContext(root, 'change'));
    await bindRecord(root, filename, 'sample');
    await recordCoverage(root, filename, { change: 'sample' }, { entries: [] });
    const formal = (element: string) => path.join(root, '.xirang', 'model', 'elements', `${element}.md`);
    const rootUnit = await fs.readFile(formal('root'), 'utf8');
    await fs.writeFile(formal('root'), rootUnit.replace(/^definition:.*$/m, 'definition: Changed root boundary.'));
    const current = { filename, coverage: 'current' };
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toContainEqual({ ...current, drift: ['root'] });
    const existing = await fs.readFile(formal('kept'), 'utf8');
    await fs.writeFile(formal('root'), rootUnit);
    await fs.writeFile(formal('kept'), existing.replace(/^title:.*$/m, 'title: Renamed existing Element'));
    await expect(readChangeRecordStatus(root, 'sample')).resolves.toContainEqual({ ...current, drift: ['kept'] });
  });

  it('全部有效时写入绑定来源版本与目标指纹的覆盖结果，并接受既有语义作为 no-op 位置', async () => {
    const { root, changeDir, record, id } = await changeSetup();
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    expect(result).toMatchObject({ path: '.xirang/changes/sample/records/sample.coverage.json', sourceVersion: record.sourceVersion, targetFingerprint: expect.stringMatching(/^[a-f0-9]{64}$/) });
    const saved = JSON.parse(await fs.readFile(path.join(changeDir, 'records', 'sample.coverage.json'), 'utf8'));
    expect(saved).toMatchObject({ schemaVersion: 2, filename: id, sourceVersion: record.sourceVersion, targetFingerprint: result.targetFingerprint, entries: covered.entries });
  });

  it('Change 结构不一致时拒绝覆盖且不替换已有结果，修正后可重新覆盖', async () => {
    const { root, changeDir, record, id } = await changeSetup();
    await recordCoverage(root, id, { change: 'sample' }, covered);
    const destination = path.join(changeDir, 'records', 'sample.coverage.json');
    const before = await fs.readFile(destination);
    const context = await readRecordSemanticContext(root, 'change');
    const updated = await updateRecord(root, id, {
      structure: { upsert: { elements: [{ identity: 'select', parent: 'root', title: 'Other' }], elementKinds: [{ identity: 'capability', removed: true }] } },
    }, context);
    await expect(recordCoverage(root, id, { change: 'sample' }, covered)).rejects.toMatchObject({
      code: 'STRUCTURE_MISMATCH',
      diagnostics: [
        expect.objectContaining({ identity: 'select', field: 'title' }),
        expect.objectContaining({ identity: 'capability', field: 'removed' }),
      ],
    });
    expect(await fs.readFile(destination)).toEqual(before);
    const fixed = await updateRecord(root, id, {
      structure: { upsert: { elements: [{ identity: 'select', title: 'select' }] }, withdraw: { elementKinds: ['capability'] } },
    }, context);
    const result = await recordCoverage(root, id, { change: 'sample' }, covered);
    expect(result.sourceVersion).toBe(fixed.record.sourceVersion);
  });

  it('声明摘录忽略排版强调并保留提交的细节顺序', async () => {
    const { root, changeDir, record, id } = await changeSetup();
    const input = { entries: [
      { ...covered.entries[0], details: [{ detail: '声明标题', location: { element: 'select' }, quote: '*select*' }, ...covered.entries[0].details] },
      { ...covered.entries[1], details: [{ ...covered.entries[1].details[0], quote: '**最多** _5_ `本`' }] },
    ] };
    const before = structuredClone(input);
    await recordCoverage(root, id, { change: 'sample' }, input);
    expect(JSON.parse(await fs.readFile(path.join(changeDir, 'records', 'sample.coverage.json'), 'utf8')).entries).toEqual(input.entries);
    expect(input).toEqual(before);
  });

  it('ignores real Markdown delimiters but preserves literal identifier punctuation', async () => {
    const { root, changeDir, id } = await changeSetup();
    const unit = path.join(changeDir, 'elements', 'select.md');
    await fs.writeFile(unit, (await fs.readFile(unit, 'utf8')).replace('候选必须覆盖全部标签。',
      '候选必须覆盖全部标签。\n\nSet MAX_RETRIES=3 and `a*b` and `a`*literal. See https://example.com/_alpha_/path. Use `a*b*c`.'));
    const entriesWithQuote = (quote: string) => ({ entries: [covered.entries[0], { ...covered.entries[1], details: [
      ...covered.entries[1].details, { detail: 'literal symbols', location: { element: 'select', section: '选择候选' }, quote },
    ] }] });
    await recordCoverage(root, id, { change: 'sample' }, entriesWithQuote('**Set** `MAX_RETRIES=3` and `a*b` and `a`*literal.'));
    await recordCoverage(root, id, { change: 'sample' }, entriesWithQuote('a*b*c'));
    const receipt = path.join(changeDir, 'records', 'sample.coverage.json');
    const before = await fs.readFile(receipt);
    for (const quote of ['Set MAXRETRIES=3', 'and `ab` and', 'and aliteral.', 'https://example.com/alpha/path', 'Use abc.']) {
      await expect(recordCoverage(root, id, { change: 'sample' }, entriesWithQuote(quote))).rejects.toMatchObject({
        diagnostics: [expect.objectContaining({ code: 'COVERAGE_QUOTE_NOT_FOUND' })],
      });
      expect(await fs.readFile(receipt)).toEqual(before);
    }
  });

  it('按细节顺序保留格式、未覆盖、位置与摘录诊断且不覆盖已有结果', async () => {
    const { root, changeDir, record, id } = await changeSetup();
    await recordCoverage(root, id, { change: 'sample' }, covered);
    const destination = path.join(changeDir, 'records', 'sample.coverage.json');
    const before = await fs.readFile(destination);
    await expect(recordCoverage(root, id, { change: 'sample' }, {
      entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [
        { detail: '格式优先', location: { element: 'missing' } },
        { detail: '尚未覆盖', uncovered: '等待确认' },
        { detail: '空摘录优先', location: { element: 'missing' }, quote: '' },
        { detail: '位置缺失', location: { element: 'missing' }, quote: '最多 5 本' },
        { detail: '摘录不符', location: { element: 'kept', section: '限额' }, quote: '最多 3 本' },
      ] }],
    })).rejects.toMatchObject({ code: 'INVALID_COVERAGE', diagnostics: [
      { severity: 'ERROR', code: 'INVALID_COVERAGE_INPUT', identity: 'limit', message: 'Detail 1 must be { detail, location, quote } for an Element location, { detail, location } otherwise, or { detail, uncovered }' },
      { severity: 'ERROR', code: 'COVERAGE_DETAIL_UNCOVERED', identity: 'limit', message: 'Detail "尚未覆盖" is uncovered: 等待确认' },
      { severity: 'ERROR', code: 'INVALID_COVERAGE_INPUT', identity: 'limit', message: 'Detail "空摘录优先" has an invalid location or empty quote' },
      { severity: 'ERROR', code: 'COVERAGE_LOCATION_UNRESOLVED', identity: 'limit', message: 'Detail "位置缺失" points to a location absent from the target: {"element":"missing"}' },
      { severity: 'ERROR', code: 'COVERAGE_QUOTE_NOT_FOUND', identity: 'limit', message: 'Detail "摘录不符" quote does not appear at {"element":"kept","section":"限额"}: 最多 3 本' },
    ] });
    expect(await fs.readFile(destination)).toEqual(before);
  });

  it.each([
    ['缺少 normative 条目', { entries: [covered.entries[0]] }, 'COVERAGE_ENTRY_MISSING', 'limit'],
    ['未知条目', { entries: [...covered.entries, { identity: 'ghost', result: 'covered', details: covered.entries[1].details }] }, 'COVERAGE_ENTRY_UNKNOWN', 'ghost'],
    ['零细节', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [] }] }, 'COVERAGE_DETAILS_EMPTY', 'limit'],
    ['未覆盖细节', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '闭馆日顺延', uncovered: 'Delta 中没有闭馆日规则' }] }] }, 'COVERAGE_DETAIL_UNCOVERED', 'limit'],
    ['缺少摘录', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '最多 5 本', location: { element: 'kept', section: '限额' } }] }] }, 'INVALID_COVERAGE_INPUT', 'limit'],
    ['摘录不在位置中', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '最多 5 本', location: { element: 'kept', section: '限额' }, quote: '最多 3 本' }] }] }, 'COVERAGE_QUOTE_NOT_FOUND', 'limit'],
    ['摘录取自其他位置', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '最多 5 本', location: { element: 'select', section: '选择候选' }, quote: '最多 5 本' }] }] }, 'COVERAGE_QUOTE_NOT_FOUND', 'limit'],
    ['位置不存在', { entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '最多 5 本', location: { element: 'select', section: '选择候选', acceptanceCase: '不存在' }, quote: '最多 5 本' }] }] }, 'COVERAGE_LOCATION_UNRESOLVED', 'limit'],
  ])('%s时返回 invalid 与逐项诊断且不写入', async (_name, input, code, identity) => {
    const { root, changeDir, record, id } = await changeSetup();
    await expect(recordCoverage(root, id, { change: 'sample' }, input)).rejects.toMatchObject({
      code: 'INVALID_COVERAGE', diagnostics: expect.arrayContaining([expect.objectContaining({ code, identity })]),
    });
    await expect(fs.access(path.join(changeDir, 'records', 'sample.coverage.json'))).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it.each([
    ['pending', { result: 'pending', affectsTarget: true }, 'COVERAGE_PENDING_TARGET'],
    ['pending', { result: 'pending', affectsTarget: false }, 'INVALID_COVERAGE_INPUT'],
    ['pending', { result: 'covered', details: covered.entries[1].details }, 'INVALID_COVERAGE_INPUT'],
    ['accepted', { result: 'not-applicable', reason: '' }, 'INVALID_COVERAGE_INPUT'],
    ['accepted', { result: 'pending', affectsTarget: false, reason: '无关' }, 'INVALID_COVERAGE_INPUT'],
  ] as const)('拒绝 %s 条目的无效状态结果 %j', async (decision, disposition, code) => {
    const { root, record, id } = await changeSetup([{ identity: 'question', nature: 'normative', decision, content: '目标待决问题' }]);
    await expect(recordCoverage(root, id, { change: 'sample' }, {
      entries: [...covered.entries, { identity: 'question', ...disposition }],
    })).rejects.toMatchObject({ diagnostics: expect.arrayContaining([expect.objectContaining({ identity: 'question', code })]) });
  });

  it('接受不适用理由和无关pending，excluded与已采纳说明不强造义务，缺pending结果仍拒绝', async () => {
    const { root, changeDir, record, id } = await changeSetup([
      { identity: 'other', nature: 'normative', decision: 'accepted', content: '其他目标' },
      { identity: 'question', nature: 'informative', decision: 'pending', content: '其他问题' },
      { identity: 'excluded', nature: 'normative', decision: 'excluded', content: '排除' },
    ]);
    const input = { entries: [...covered.entries,
      { identity: 'other', result: 'not-applicable', reason: '用户限定为其他 Change' },
      { identity: 'question', result: 'pending', affectsTarget: false, reason: '只影响另一个目标' },
    ] };
    await expect(recordCoverage(root, id, { change: 'sample' }, { entries: input.entries.slice(0, -1) }))
      .rejects.toMatchObject({ diagnostics: [expect.objectContaining({ code: 'COVERAGE_ENTRY_MISSING', identity: 'question' })] });
    await recordCoverage(root, id, { change: 'sample' }, input);
    expect(JSON.parse(await fs.readFile(path.join(changeDir, 'records', 'sample.coverage.json'), 'utf8')).entries).toEqual(input.entries);
    const updated = await updateRecord(root, id, { entries: { upsert: [{ identity: 'question', nature: 'informative', decision: 'pending', content: '变更后的问题' }] } }, await readRecordSemanticContext(root, 'change'));
    await recordCoverage(root, id, { change: 'sample' }, input);
    expect(JSON.parse(await fs.readFile(path.join(changeDir, 'records', 'sample.coverage.json'), 'utf8')).sourceVersion).toBe(updated.record.sourceVersion);
    expect(updated.record.sourceVersion).not.toBe(record.sourceVersion);
  });

  it('未覆盖诊断保留理由', async () => {
    const { root, record, id } = await changeSetup();
    await expect(recordCoverage(root, id, { change: 'sample' }, {
      entries: [covered.entries[0], { identity: 'limit', result: 'covered', details: [{ detail: '闭馆日顺延', uncovered: 'Delta 中没有闭馆日规则' }] }],
    })).rejects.toMatchObject({ diagnostics: [expect.objectContaining({ message: expect.stringContaining('Delta 中没有闭馆日规则') })] });
  });

  it('Candidate 目标按四分区解析位置', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-coverage-candidate-'));
    roots.push(root);
    await fs.mkdir(path.join(root, '.xirang'));
    const record = await createRecord(root, 'build.md', { schemaVersion: 4, context: 'build', entries: [entries[1]] }, await readRecordSemanticContext(root, 'build'));
    await initializeCandidate(root, { kind: 'clean' });
    await writeModel(path.join(root, '.xirang', 'candidate'), minimalModel({ elements: [{ identity: 'kept', kind: 'capability', parent: 'root', sections: '## Specification\n\n### Section: 限额\n\n最多 5 本。\n' }] }));
    await writeChangeDelta(root, 'sample', { 'proposal.md': 'An active Change.' });
    await expect(bindRecord(root, 'build.md', 'sample')).rejects.toMatchObject({ code: 'CONTEXT_MISMATCH' });
    const input = { entries: [covered.entries[1]] };
    const result = await recordCoverage(root, path.basename(record.path), { candidate: true }, input);
    expect(result.path).toBe('.xirang/candidate/record-coverage.json');
    await expect(recordCoverage(root, path.basename(record.path), { candidate: true }, {
      entries: [{ identity: 'limit', result: 'covered', details: [{ detail: 'x', location: { relationship: { source: 'kept', kind: 'uses', target: 'root' } } }] }],
    })).rejects.toMatchObject({ diagnostics: [expect.objectContaining({ code: 'COVERAGE_LOCATION_UNRESOLVED' })] });
    await expect(recordCoverage(root, path.basename(record.path), { candidate: true }, {
      entries: [{ identity: 'limit', result: 'covered', details: [{ detail: 'x', location: { elementKind: 'project' }, quote: 'x' }] }],
    })).rejects.toMatchObject({ diagnostics: [expect.objectContaining({ code: 'INVALID_COVERAGE_INPUT' })] });
  });
});
