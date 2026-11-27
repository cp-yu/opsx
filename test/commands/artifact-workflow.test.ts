import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { runCLI } from '../helpers/run-cli.js';
import { loadWorkflowStatus } from '../../src/commands/workflow/status.js';
import { createBaselineOnlyQualityFixture, createCompleteQualityFixture } from '../helpers/quality-fixture.js';

describe('artifact-workflow CLI commands', () => {
  let tempDir: string;
  let changesDir: string;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-artifact-workflow-'));
    changesDir = path.join(tempDir, '.xirang', 'changes');
    await fs.mkdir(changesDir, { recursive: true });
  });

  afterEach(async () => {
    if (tempDir) {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  });

  /**
   * Gets combined output from CLI result (ora outputs to stdout).
   */
  function getOutput(result: { stdout: string; stderr: string }): string {
    return result.stdout + result.stderr;
  }

  /**
   * Creates a test change with the specified artifacts completed.
   * Note: An "active" change requires at least a proposal.md file to be detected.
   * If no artifacts are specified, we create an empty proposal to make it detectable.
   */
  async function createTestChange(
    changeName: string,
    artifacts: ('proposal' | 'design' | 'semantic-delta' | 'tasks')[] = []
  ): Promise<string> {
    const changeDir = path.join(changesDir, changeName);
    await fs.mkdir(changeDir, { recursive: true });

    // Always create proposal.md for the change to be detected as active
    // Content varies based on whether 'proposal' is in artifacts list
    const proposalContent = artifacts.includes('proposal')
      ? '## Why\nTest proposal content that is long enough.\n\n## What Changes\n- **test:** Something'
      : '## Why\nMinimal proposal.\n\n## What Changes\n- **test:** Placeholder';
    await fs.writeFile(path.join(changeDir, 'proposal.md'), proposalContent);

    if (artifacts.includes('design')) {
      await fs.writeFile(path.join(changeDir, 'design.md'), '# Design\n\nTechnical design.');
    }

    if (artifacts.includes('semantic-delta')) {
      const elementsDir = path.join(changeDir, 'elements');
      await fs.mkdir(elementsDir, { recursive: true });
      await fs.writeFile(path.join(elementsDir, 'test-element.md'), `## ADDED Sections

### Section: Propose smart routing

#### Acceptance Case: 复用 Design Summary

### Section: Master agent 必须拆解粗粒度任务为 TDD 步骤

#### Acceptance Case: 读取粗粒度任务

### Section: Apply Phase 0 pending Checks

#### Acceptance Case: 拆解为可执行工作
`);
    }

    if (artifacts.includes('tasks')) {
      await fs.writeFile(path.join(changeDir, 'tasks.md'), '## Goals\n\n- [ ] G1: Complete the implementation goal\n  - Contract: `test-element` / Section "Implementation goal"\n  - Verify: Expected behavior is observable.');
    }


    return changeDir;
  }


  describe('status command', () => {
it('outputs needs_optimize state in JSON when the optimization loop is not finalized', async () => {
      const changeDir = await createTestChange('needs-seal-apply', [
        'proposal',
        'design',
        'semantic-delta',
        'tasks',
      ]);
      await fs.writeFile(path.join(changeDir, 'tasks.md'), '## Goals\n\n- [x] G1: Completed target\n  - Contract: `test-element` / Section "Target"\n  - Verify: Observable behavior is complete.');
      await createBaselineOnlyQualityFixture(tempDir, changeDir);

      const result = await runCLI(
        ['status', '--change', 'needs-seal-apply', '--json'],
        { cwd: tempDir }
      );
      expect(result.exitCode).toBe(0);

      const json = JSON.parse(result.stdout);
      expect(json.state).toBe('needs_optimize');
    });

it('reports needs_review after rotation even when history holds a matching pass', async () => {
      const changeDir = await createTestChange('rotated-apply', [
        'proposal',
        'design',
        'semantic-delta',
        'tasks',
      ]);
      await fs.writeFile(path.join(changeDir, 'tasks.md'), '## Goals\n\n- [x] G1: First completed goal\n  - Contract: `test-element` / Section "First goal"\n  - Verify: Behavior is complete.\n- [x] G2: Second completed goal\n  - Contract: `test-element` / Section "Second goal"\n  - Verify: Behavior is complete.');
      await createCompleteQualityFixture(tempDir, changeDir);

      const historyDir = path.join(changeDir, '.quality-history', '20260101T000000000Z-rotation');
      await fs.mkdir(historyDir, { recursive: true });
      for (const file of ['.quality.json']) {
        await fs.rename(path.join(changeDir, file), path.join(historyDir, file));
      }

      const result = await runCLI(['status', '--change', 'rotated-apply', '--json'], {
        cwd: tempDir,
      });
      expect(result.exitCode).toBe(0);

      const json = JSON.parse(result.stdout);
      expect(json.state).toBe('needs_review');
    });

it('outputs all_done state in JSON when the quality record is clean and archive-compatible', async () => {
      const changeDir = await createTestChange('all-done-apply', [
        'proposal',
        'design',
        'semantic-delta',
        'tasks',
      ]);
      await fs.writeFile(path.join(changeDir, 'tasks.md'), '## Goals\n\n- [x] G1: First completed goal\n  - Contract: `test-element` / Section "First goal"\n  - Verify: Behavior is complete.\n- [x] G2: Second completed goal\n  - Contract: `test-element` / Section "Second goal"\n  - Verify: Behavior is complete.');
      await createCompleteQualityFixture(tempDir, changeDir);

      const result = await runCLI(
        ['status', '--change', 'all-done-apply', '--json'],
        { cwd: tempDir }
      );
      expect(result.exitCode).toBe(0);

      const json = JSON.parse(result.stdout);
      expect(json.state).toBe('all_done');
    });
    it('reports goal counts and Quality state without echoing goals', async () => {
      const dir = await createTestChange('goal-state', ['proposal', 'design', 'semantic-delta', 'tasks']);
      const tasks = path.join(dir, 'tasks.md');
      await fs.writeFile(tasks, (await fs.readFile(tasks, 'utf8')).replace('  - Verify:',
        '  - Contract: `another-element` / Section "Another rule"\n  - Verify:'));
      let result = await runCLI(['status', '--change', 'goal-state', '--json'], { cwd: tempDir });
      let data = JSON.parse(result.stdout);
      expect(data).toMatchObject({ state: 'ready', goals: { total: 1, completed: 0, remaining: 1 } });
      expect(result.stdout).not.toContain('Complete the implementation goal');
      await fs.writeFile(tasks, (await fs.readFile(tasks, 'utf8')).replace('[ ]', '[x]'));
      result = await runCLI(['status', '--change', 'goal-state', '--json'], { cwd: tempDir });
      data = JSON.parse(result.stdout);
      expect(data).toMatchObject({ state: 'needs_review', goals: { total: 1, completed: 1, remaining: 0 } });
      await fs.writeFile(tasks, '## Goals\n\n- [x] G1: Missing verification');
      result = await runCLI(['status', '--change', 'goal-state', '--json'], { cwd: tempDir });
      expect(JSON.parse(result.stdout)).toMatchObject({ state: 'blocked', gaps: expect.arrayContaining([
        { path: 'tasks.md', message: expect.stringContaining('verification direction') },
      ]) });
    });
    it.each([
      ['## Goals\n', 'must contain at least one goal'],
      ['## Tasks\n\n- [x] Legacy step\n', '## Goals section'],
    ])('reports the tasks.md gap when goal tracking cannot start: %j', async (content, diagnostic) => {
      const name = 'invalid-goal-tracking';
      const dir = await createTestChange(name, ['proposal', 'design', 'semantic-delta', 'tasks']);
      await fs.writeFile(path.join(dir, 'tasks.md'), content);
      const result = await runCLI(['status', '--change', name, '--json'], { cwd: tempDir });
      expect(result.exitCode, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({
        state: 'blocked', goals: { total: 0, completed: 0, remaining: 0 },
        gaps: expect.arrayContaining([{ path: 'tasks.md', message: expect.stringContaining(diagnostic) }]),
      });
    });
    it('uses parsed Goals for progress even when examples contain checkbox syntax', async () => {
      const name = 'goal-boundaries';
      const dir = await createTestChange(name, ['proposal', 'design', 'semantic-delta', 'tasks']);
      await fs.writeFile(path.join(dir, 'tasks.md'), '## Goals\n\n- [x] G1: Wrapped goal\n  - Contract: `item` / Section "Rule"\n  - Verify: The rule holds.\n\n```md\n- [ ] G2: Literal example\n```\n\n## Notes\n- [ ] G3: Not in Goals\n');
      const result = await runCLI(['status', '--change', name, '--json'], { cwd: tempDir });
      expect(JSON.parse(result.stdout)).toMatchObject({ state: 'blocked', goals: { total: 1, completed: 1, remaining: 0 } });
    });
    it('skips Quality with --no-quality even when all goals are complete', async () => {
      const name = 'artifact-only';
      const change = await createTestChange(name, ['proposal', 'design', 'semantic-delta', 'tasks']);
      const tasks = path.join(change, 'tasks.md');
      await fs.writeFile(tasks, (await fs.readFile(tasks, 'utf8')).replace('[ ]', '[x]'));
      const record = path.join(change, '.quality.json');
      await fs.writeFile(record, '{ invalid JSON');
      const recordPath = await fs.realpath(record);
      const args = ['status', '--change', name, '--json'];
      const reads = vi.spyOn(fs, 'readFile');
      try {
        const normal = await runCLI(args, { cwd: tempDir });
        expect(normal.exitCode).toBe(0);
        expect(JSON.parse(normal.stdout)).toMatchObject({ state: 'needs_review', gaps: [
          expect.objectContaining({ path: '.quality.json', message: 'QUALITY_RECORD_MISSING_OR_INVALID' }),
          expect.objectContaining({ path: '.quality.json', message: expect.stringContaining('MALFORMED_QUALITY_RECORD') }),
        ] });
        expect(reads.mock.calls.some(([file]) => file === recordPath)).toBe(true);
        reads.mockClear();

        const skipped = await runCLI([...args, '--no-quality'], { cwd: tempDir });
        expect(skipped).toMatchObject({ exitCode: 0, stderr: '' });
        const result = JSON.parse(skipped.stdout);
        expect(result).toMatchObject({ schemaName: 'semantic-model', state: 'ready', gaps: [], goals: { completed: 1 } });
        expect(result.artifacts).toEqual(JSON.parse(normal.stdout).artifacts);
        expect(reads.mock.calls.some(([file]) => file === recordPath)).toBe(false);
      } finally {
        reads.mockRestore();
      }
    });

    it('reports an unsupported Quality version at its record path without changing it', async () => {
      const name = 'old-quality';
      const dir = await createTestChange(name, ['proposal', 'design', 'semantic-delta', 'tasks']);
      const tasks = path.join(dir, 'tasks.md');
      await fs.writeFile(tasks, (await fs.readFile(tasks, 'utf8')).replace('[ ]', '[x]'));
      const file = path.join(dir, '.quality.json');
      const oldRecord = JSON.stringify({ schemaVersion: 4 });
      await fs.writeFile(file, oldRecord);
      const result = await runCLI(['status', '--change', name, '--json'], { cwd: tempDir });
      expect(result.exitCode, result.stderr).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({
        state: 'needs_review', goals: { total: 1, completed: 1, remaining: 0 },
        gaps: expect.arrayContaining([{ path: '.quality.json', message: expect.stringContaining('UNSUPPORTED_QUALITY_VERSION') }]),
      });
      expect(await fs.readFile(file, 'utf8')).toBe(oldRecord);
    });

    it('reports hidden Delta units in artifact-only status but excludes writeback staging and placeholders', async () => {
      const name = 'hidden-delta';
      const directory = await createTestChange(name, ['proposal', 'design', 'tasks']);
      const delta = '---\nentity: element-declaration\noperation: ADDED\nidentity: example\nkind: capability\nparent: root\ntitle: Example\ndefinition: Example definition.\n---\n';
      const folder = path.join(directory, 'elements', '.drafts');
      await fs.mkdir(folder, { recursive: true });
      const unit = path.join(folder, '.author-unit');
      await fs.writeFile(unit, delta);
      await fs.writeFile(path.join(folder, '.author-unit.12345678-1234-4321-8765-0123456789ab.tmp'), delta);
      await fs.writeFile(path.join(folder, '.gitkeep'), '');
      const status = async () => {
        const result = await runCLI(['status', '--change', name, '--no-quality', '--json'], { cwd: tempDir });
        expect(result.exitCode, result.stderr).toBe(0);
        return JSON.parse(result.stdout).artifacts.find((artifact: { id: string }) => artifact.id === 'semantic-delta');
      };
      expect(await status()).toMatchObject({ status: 'done', outputs: [`.xirang/changes/${name}/elements/.drafts/.author-unit`] });
      await fs.unlink(unit);
      expect(await status()).toMatchObject({ status: 'ready', outputs: [] });
    });

    it('reports the same project-relative artifact paths through a project directory alias', async () => {
      const project = path.join(tempDir, 'project');
      const alias = path.join(tempDir, 'alias');
      const name = 'aliased-project';
      const change = path.join(project, '.xirang', 'changes', name);
      await fs.mkdir(change, { recursive: true });
      await fs.writeFile(path.join(change, 'proposal.md'), '# Proposal\n');
      await fs.writeFile(path.join(change, '.delta-noop'), '');
      await fs.symlink(project, alias, process.platform === 'win32' ? 'junction' : 'dir');

      const expectedPath = (file: string) => path.relative(project, path.join(change, file)).split(path.sep).join('/');
      const direct = await loadWorkflowStatus(project, name, false);
      expect(direct.artifacts).toEqual(expect.arrayContaining([
        expect.objectContaining({ id: 'proposal', outputs: [expectedPath('proposal.md')] }),
        expect.objectContaining({ id: 'semantic-delta', completionMarker: { path: expectedPath('.delta-noop'), present: true } }),
      ]));
      await expect(loadWorkflowStatus(alias, name, false)).resolves.toEqual(direct);
    });

    it('shows status for scaffolded change without proposal.md', async () => {
      // Create empty change directory (no proposal.md)
      const changeDir = path.join(changesDir, 'scaffolded-change');
      await fs.mkdir(changeDir, { recursive: true });

      const result = await runCLI(['status', '--change', 'scaffolded-change'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('scaffolded-change');
      expect(result.stdout).toContain('0/4 artifacts complete');
      expect(result.stdout).toContain('[ ] proposal: proposal.md');
      expect(result.stdout).toContain('[-] design: design.md');
      expect(result.stdout).toContain('requires: proposal');
    });

    it('shows status for a change with proposal only', async () => {
      // createTestChange always creates proposal.md, so this has 1 artifact complete
      await createTestChange('minimal-change');

      const result = await runCLI(['status', '--change', 'minimal-change'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('minimal-change');
      expect(result.stdout).toContain('semantic-model');
      expect(result.stdout).toContain('1/4 artifacts complete');
    });

    it('shows status for a change with proposal and design', async () => {
      await createTestChange('partial-change', ['proposal', 'design']);

      const result = await runCLI(['status', '--change', 'partial-change'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('2/4 artifacts complete');
      expect(result.stdout).toContain('[x]');
    });

    it('outputs JSON when --json flag is used', async () => {
      await createTestChange('json-change', ['proposal', 'design']);

      const result = await runCLI(['status', '--change', 'json-change', '--json'], {
        cwd: tempDir,
      });
      expect(result.exitCode).toBe(0);
      expect(result.stderr).toBe('');

      const json = JSON.parse(result.stdout);
      expect(json.changeName).toBe('json-change');
      expect(json.schemaName).toBe('semantic-model');
      expect(json.isComplete).toBe(false);
      expect(Array.isArray(json.artifacts)).toBe(true);
      expect(json.artifacts).toHaveLength(4);
      expect(json.artifacts.some((artifact: any) => artifact.id === 'architecture-delta')).toBe(false);

      const proposalArtifact = json.artifacts.find((a: any) => a.id === 'proposal');
      expect(proposalArtifact.status).toBe('done');
    });

    it('shows complete status when all artifacts are done', async () => {
      await createTestChange('complete-change', ['proposal', 'design', 'semantic-delta', 'tasks']);

      const result = await runCLI(['status', '--change', 'complete-change'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('4/4 artifacts complete');
      expect(result.stdout).toContain('ready');
      expect(result.stderr).toBe('');
      const json = JSON.parse((await runCLI(['status', '--change', 'complete-change', '--json'], { cwd: tempDir })).stdout);
      for (const artifact of json.artifacts) {
        expect(result.stdout).toContain(`${artifact.id}: ${artifact.outputPath}`);
        for (const output of artifact.outputs) expect(result.stdout).toContain(output);
        if (artifact.completionMarker) expect(result.stdout).toContain(artifact.completionMarker.path);
      }
    });

    it('exits gracefully when no changes exist', async () => {
      const result = await runCLI(['status'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('No active changes');

    });

    it('exits gracefully with JSON when no changes exist', async () => {
      const result = await runCLI(['status', '--json'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);

      const json = JSON.parse(result.stdout);
      expect(json.changes).toEqual([]);
      expect(json).toEqual({ changes: [] });
    });

    it('errors when --change is missing and lists available changes', async () => {
      await createTestChange('some-change');

      const result = await runCLI(['status'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('Missing required option --change');
      expect(output).toContain('some-change');
    });

    it('errors for unknown change name and lists available changes', async () => {
      await createTestChange('existing-change');

      const result = await runCLI(['status', '--change', 'nonexistent'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain("Change 'nonexistent' not found");
      expect(output).toContain('existing-change');
    });

    it('rejects the archive container and lists available active Changes', async () => {
      await fs.mkdir(path.join(changesDir, 'archive', 'archived-change'), { recursive: true });
      await createTestChange('active-change');
      const result = await runCLI(['status', '--change', 'archive', '--json'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      expect(result.stdout).toBe('');
      expect(getOutput(result)).toContain("Change 'archive' not found");
      expect(getOutput(result)).toContain('active-change');
      expect(getOutput(result)).not.toContain('archived-change');
    });

    it.each(['schema: bootstrap', 'not: [valid YAML'])('ignores legacy per-Change metadata (%s)', async metadata => {
      const changeDir = await createTestChange('legacy-change', ['proposal', 'design', 'semantic-delta', 'tasks']);
      const file = path.join(changeDir, '.xirang.yaml');
      const baseline = await runCLI(['status', '--change', 'legacy-change', '--json'], { cwd: tempDir });
      await fs.writeFile(file, metadata);
      const result = await runCLI(['status', '--change', 'legacy-change', '--json'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(result.stderr).toBe('');
      expect(JSON.parse(result.stdout)).toEqual(JSON.parse(baseline.stdout));
      expect(await fs.readFile(file, 'utf8')).toBe(metadata);
    });

    it('preserves project configuration warnings while reporting artifact status', async () => {
      await createTestChange('project-warning', ['proposal', 'design', 'semantic-delta', 'tasks']);
      await fs.writeFile(path.join(tempDir, '.xirang', 'config.yml'), 'schema: bootstrap\n');
      const result = await runCLI(['status', '--change', 'project-warning', '--json'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({ state: 'ready', schemaName: 'semantic-model' });
      expect(JSON.parse(result.stderr)).toMatchObject({ code: 'CONFIG_WARNING', message: expect.stringContaining('bootstrap') });
    });

    it('reports a non-file tasks prerequisite as blocked with a path-specific gap', async () => {
      const changeDir = await createTestChange('directory-tasks', ['proposal', 'design', 'semantic-delta']);
      await fs.mkdir(path.join(changeDir, 'tasks.md'));
      const result = await runCLI(['status', '--change', 'directory-tasks', '--json'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({ state: 'blocked', gaps: expect.arrayContaining([
        { path: 'tasks.md', message: expect.stringMatching(/regular file/i) },
      ]) });
    });

    // Creating file symlinks on Windows may require privileges not available to the runner.
    it.skipIf(process.platform === 'win32')('reports an unresolvable tasks symlink without breaking status', async () => {
      const name = 'linked-tasks';
      const changeDir = await createTestChange(name, ['proposal', 'design', 'semantic-delta', 'tasks']);
      const tracking = path.join(changeDir, 'tasks.md');
      await fs.rename(tracking, path.join(changeDir, 'goals.md'));
      await fs.symlink('goals.md', tracking, 'file');
      const status = async () => {
        const response = await runCLI(['status', '--change', name, '--json'], { cwd: tempDir });
        expect(response.exitCode, response.stderr).toBe(0);
        return JSON.parse(response.stdout);
      };
      expect(await status()).toMatchObject({ state: 'ready', goals: { total: 1, remaining: 1 } });
      await fs.unlink(tracking);
      await fs.symlink('tasks.md', tracking, 'file');
      expect(await status()).toMatchObject({
        state: 'blocked', goals: { total: 0, completed: 0, remaining: 0 },
        artifacts: expect.arrayContaining([expect.objectContaining({ id: 'tasks', status: 'ready', outputs: [] })]),
        gaps: expect.arrayContaining([{ path: 'tasks.md', message: expect.stringContaining('ELOOP') }]),
      });
    });

    it.each(['project', 'user data'])('ignores artifact definitions in the %s directory', async location => {
      const dataHome = path.join(tempDir, 'data-home');
      const shadow = location === 'project'
        ? path.join(tempDir, '.xirang', 'definitions')
        : path.join(dataHome, 'xirang', 'definitions');
      await fs.mkdir(shadow, { recursive: true });
      await fs.writeFile(path.join(shadow, 'change-artifacts.yaml'), 'artifacts: []\n');
      await createTestChange('fixed-graph', ['proposal', 'design', 'semantic-delta']);
      const result = await runCLI(['status', '--change', 'fixed-graph', '--json'], { cwd: tempDir, env: { XDG_DATA_HOME: dataHome } });
      expect(result.exitCode).toBe(0);
      expect(JSON.parse(result.stdout)).toMatchObject({
        state: 'blocked', schemaName: 'semantic-model', applyRequires: ['tasks'],
        goals: { total: 0, completed: 0, remaining: 0 },
        gaps: expect.arrayContaining([expect.objectContaining({ path: 'tasks.md', message: expect.stringContaining('tasks') })]),
      });
    });

    it('rejects path traversal in change name', async () => {
      const result = await runCLI(['status', '--change', '../foo'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('Invalid change name');
    });

    it('rejects absolute path in change name', async () => {
      const result = await runCLI(['status', '--change', '/etc/passwd'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('Invalid change name');
    });

    it('rejects slashes in change name', async () => {
      const result = await runCLI(['status', '--change', 'foo/bar'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('Invalid change name');
    });
  });

  describe('new change command', () => {
    it('creates a new change directory', async () => {
      const result = await runCLI(['new', 'change', 'my-new-feature'], { cwd: tempDir });
      expect(result.exitCode).toBe(0);
      const output = getOutput(result);
      expect(output).toBe('');

      const changeDir = path.join(changesDir, 'my-new-feature');
      const stat = await fs.stat(changeDir);
      expect(stat.isDirectory()).toBe(true);
      expect(await fs.readdir(changeDir)).toEqual([]);
      const status = await runCLI(['status', '--change', 'my-new-feature', '--json'], { cwd: tempDir });
      expect(status.exitCode, status.stderr).toBe(0);
      expect(JSON.parse(status.stdout)).toMatchObject({ changeName: 'my-new-feature', state: 'blocked' });
    });

    it('rejects the reserved archive name before creating the directory', async () => {
      const archive = path.join(changesDir, 'archive');
      await expect(fs.stat(archive)).rejects.toMatchObject({ code: 'ENOENT' });
      const result = await runCLI(['new', 'change', 'archive'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      await expect(fs.stat(archive)).rejects.toMatchObject({ code: 'ENOENT' });
    });

    it('creates README.md when --description is provided', async () => {
      const result = await runCLI(
        ['new', 'change', 'described-feature', '--description', 'This is a test feature'],
        { cwd: tempDir }
      );
      expect(result.exitCode).toBe(0);

      const readmePath = path.join(changesDir, 'described-feature', 'README.md');
      const content = await fs.readFile(readmePath, 'utf-8');
      expect(content).toContain('described-feature');
      expect(content).toContain('This is a test feature');
    });

    it('errors for invalid change name with spaces', async () => {
      const result = await runCLI(['new', 'change', 'invalid name'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('cannot contain spaces');
    });

    it('errors for duplicate change name', async () => {
      await createTestChange('existing-change');

      const result = await runCLI(['new', 'change', 'existing-change'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      const output = getOutput(result);
      expect(output).toContain('exists');
    });

    it('errors when name argument is missing', async () => {
      const result = await runCLI(['new', 'change'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
    });
  });

  describe('help text', () => {
    it('status command help shows description', async () => {
      const result = await runCLI(['status', '--help']);
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('Display artifact completion status');
    });

    it('new command help shows description', async () => {
      const result = await runCLI(['new', '--help']);
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('Create new items');
    });
  });

  describe('retired setup aliases', () => {
    it('does not register experimental', async () => {
      const result = await runCLI(['experimental'], { cwd: tempDir });
      expect(result.exitCode).toBe(1);
      expect(getOutput(result)).toContain("unknown command 'experimental'");
    });
  });
});
