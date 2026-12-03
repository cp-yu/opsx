import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'fs/promises';
import nodeFs from 'node:fs';
import os from 'os';
import path from 'path';
import { randomUUID } from 'crypto';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { WorkflowManifestRegistry } from '../../src/core/templates/manifest/index.js';
import { AI_TOOLS } from '../../src/core/config.js';
import { projectReferenceRoutes } from '../helpers/common-guidance.js';
import { getSkillTemplates } from '../../src/core/shared/skill-generation.js';
import { runCLI } from '../helpers/run-cli.js';
import {
  createWorkflowArtifactPlan,
  getPlannedToolArtifacts,
  MANAGED_STALE_INTERNAL_SKILL_DIR_NAMES,
  resolveEffectiveWorkflows,
} from '../../src/core/workflow-installation.js';
import {
  ArtifactSyncEngine,
  collectSharedReferenceFiles,
} from '../../src/core/templates/sync-engine.js';

type MarkdownNode = { type: string; value?: string; children?: MarkdownNode[] };

function* markdownNodes(node: MarkdownNode): Generator<MarkdownNode> {
  yield node;
  for (const child of node.children ?? []) yield* markdownNodes(child);
}

describe('workflow installation planning', () => {
  let testDir: string;

  beforeEach(async () => {
    testDir = path.join(os.tmpdir(), `xirang-workflow-installation-${randomUUID()}`);
    await fs.mkdir(path.join(testDir, '.xirang'), { recursive: true });
  });

  afterEach(async () => {
    delete process.env.CODEX_HOME;
    await fs.rm(testDir, { recursive: true, force: true });
  });

  async function exists(filePath: string): Promise<boolean> {
    try {
      await fs.stat(filePath);
      return true;
    } catch {
      return false;
    }
  }

  it('keeps profile workflows unchanged when no bootstrap workspace exists', () => {
    expect(resolveEffectiveWorkflows(testDir, ['propose', 'explore', 'apply', 'archive'])).toEqual([
      'propose',
      'explore',
      'apply',
      'archive',
    ]);
  });

  it('does not derive workflows from a retired bootstrap workspace', async () => {
    await fs.mkdir(path.join(testDir, '.xirang', 'bootstrap'), { recursive: true });

    const effective = resolveEffectiveWorkflows(testDir, ['propose', 'explore', 'apply', 'archive']);
    expect(effective).toEqual(['propose', 'explore', 'apply', 'archive']);

    const plan = createWorkflowArtifactPlan(['propose', 'explore', 'apply', 'archive'], testDir);
    expect(plan.workflows).not.toContain('build');
    expect(plan.expectedSkillDirNames).not.toContain('xirang-bootstrap-arch');
  });

  it('treats codex as skills-only for workflow skills and plans subagent artifacts separately', () => {
    const plan = createWorkflowArtifactPlan(['propose', 'explore'], testDir);

    expect(plan.shouldGenerateSkills).toBe(true);
    expect(plan.expectedSkillDirNames).toEqual([
      'xirang-common',
      'xirang-propose',
      'xirang-explore',
    ]);
  });

  it.each(['claude', 'pi', 'opencode', 'codex'])('delivers common for a direct %s stage entry and preserves user skills on update', async toolId => {
    const plan = createWorkflowArtifactPlan(['explore'], testDir);
    const artifacts = getPlannedToolArtifacts(testDir, toolId, plan);
    const skillsDir = path.join(testDir, `.${toolId}`, 'skills');
    const commonPath = path.join(skillsDir, 'xirang-common', 'SKILL.md');
    expect(plan.workflows).toEqual(['explore']);
    expect(plan.expectedSkillDirNames).toContain('xirang-common');
    expect(artifacts.skillFiles).toContain(commonPath);
    expect(artifacts.skillFiles).not.toContain(path.join(testDir, '.xirang', 'references', 'xirang-decomposition-use.md'));

    const userPath = path.join(skillsDir, 'user-skill', 'SKILL.md');
    await fs.mkdir(path.dirname(userPath), { recursive: true });
    await fs.writeFile(userPath, 'user-owned');
    const sync = () => ArtifactSyncEngine.syncOne({ toolId, projectPath: testDir, workflows: ['explore'], version: '0.0.0-test' });
    expect((await sync()).error).toBeUndefined();
    const common = await fs.readFile(commonPath, 'utf8');
    const explore = await fs.readFile(path.join(skillsDir, 'xirang-explore', 'SKILL.md'), 'utf8');
    expect(common).toContain('Xirang Philosophy');
    expect(common).toContain('xirang-explore');
    expect(explore).toContain('xirang-common');
    expect(explore).not.toContain('**Xirang Philosophy**');
    await fs.writeFile(commonPath, '---\nmetadata: { author: xirang, generatedBy: "0.0.0-stale" }\n---\nstale generated skill');
    expect((await sync()).error).toBeUndefined();
    expect(await fs.readFile(commonPath, 'utf8')).toBe(common);
    expect(await fs.readFile(userPath, 'utf8')).toBe('user-owned');
    for (const fileName of ['model/context.md', 'model/authoring.md', 'model/decomposition-authoring.md', 'testing/test-quality.md']) {
      expect(await exists(path.join(testDir, '.xirang', 'references', fileName))).toBe(true);
    }
  });

  it('tracks stale internal skill directories by explicit name', () => {
    expect(MANAGED_STALE_INTERNAL_SKILL_DIR_NAMES).toEqual([
      'opsx-implementer',
      'xirang-reviewer',
      'xirang-optimizer',
      'xirang-impact-sweeper',
      'opsx-impact-sweeper',
      'opsx-bootstrap-opsx',
      'xirang-bootstrap-arch',
    ]);

    const plan = createWorkflowArtifactPlan(['propose', 'explore'], testDir);
    expect(plan.managedSkillDirNames).toEqual(expect.arrayContaining([
      'opsx-implementer',
      'xirang-reviewer',
      'xirang-optimizer',
      'xirang-impact-sweeper',
      'opsx-impact-sweeper',
    ]));
    expect(MANAGED_STALE_INTERNAL_SKILL_DIR_NAMES).not.toContain('xirang-propose');
    expect(MANAGED_STALE_INTERNAL_SKILL_DIR_NAMES).not.toContain('xirang-explore');
    expect(plan.expectedSkillDirNames).not.toContain('opsx-implementer');
    expect(plan.expectedSkillDirNames).not.toContain('xirang-reviewer');
  });

  it('includes shared reference files in planned artifacts', () => {
    const plan = createWorkflowArtifactPlan(['archive', 'apply'], testDir);
    const artifacts = getPlannedToolArtifacts(testDir, 'claude', plan);

    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.claude', 'skills', 'xirang-archive-change', 'SKILL.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.claude', 'skills', 'xirang-apply-change', 'SKILL.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.xirang', 'references', 'archive/commit-archive.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.xirang', 'references', 'quality/review-findings.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.xirang', 'references', 'apply/design-revision.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.xirang', 'references', 'quality/optimization.md')
    );
    expect(artifacts.skillFiles).toContain(
      path.join(testDir, '.xirang', 'references', 'quality/cli.md')
    );
    expect(artifacts.agentFiles).toContain(
      path.join(testDir, '.claude', 'agents', 'xirang-reviewer.md')
    );
    expect(artifacts.agentFiles).toContain(
      path.join(testDir, '.claude', 'agents', 'xirang-optimizer.md')
    );
  });

  it.each(['claude', 'pi', 'opencode', 'codex'])('materializes the Apply design revision reference for %s', async toolId => {
    const plan = createWorkflowArtifactPlan(['apply'], testDir);
    const artifactPath = path.join(testDir, '.xirang', 'references', 'apply/design-revision.md');
    const artifacts = getPlannedToolArtifacts(testDir, toolId, plan);
    expect(artifacts.skillFiles).toContain(artifactPath);

    const result = await ArtifactSyncEngine.syncOne({ toolId, projectPath: testDir, workflows: ['apply'], version: '0.0.0-test' });
    expect(result.error).toBeUndefined();
    expect((await fs.stat(artifactPath)).isFile()).toBe(true);
  });

  it('refreshes the same-version old skill layout, but does not retire it during repeated setup', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = ['setup', '--tools', 'pi', '--json'];
    const initialized = await runCLI([...setup, '--project-definition', 'Old reference layout fixture.'], options);
    expect(initialized.exitCode, initialized.stderr).toBe(0);

    const config = path.join(testDir, '.xirang', 'config.yaml');
    const legacyConfig = 'configVersion: 1\ndecomposition: xirang-semantic-refinement.md\n';
    await fs.writeFile(config, legacyConfig);
    const root = path.join(testDir, '.xirang', 'references');
    const marker = '<!-- Generated by Xirang -->\nLegacy guidance\n';
    const oldDecomposition = path.join(root, 'xirang-semantic-refinement.md');
    const oldReview = path.join(root, 'xirang-apply-step-3-review.md');
    await fs.writeFile(oldDecomposition, marker);
    await fs.writeFile(oldReview, marker);
    const userCopy = path.join(testDir, '.pi', 'skills', 'xirang-explore', 'references', 'apply-step-3-review.md');
    await fs.mkdir(path.dirname(userCopy), { recursive: true });
    await fs.writeFile(userCopy, marker);

    const rerun = await runCLI(setup, options);
    expect(rerun.exitCode, rerun.stderr).toBe(0);
    await expect(fs.readFile(config, 'utf8')).resolves.toBe(legacyConfig);
    await expect(fs.readFile(oldDecomposition, 'utf8')).resolves.toBe(marker);
    await expect(fs.readFile(userCopy, 'utf8')).resolves.toBe(marker);

    const skill = path.join(testDir, '.pi', 'skills', 'xirang-apply-change', 'SKILL.md');
    const current = await fs.readFile(skill, 'utf8');
    const previous = current.replaceAll('.xirang/references/quality/review.md', '.xirang/references/xirang-apply-step-3-review.md');
    expect(previous).not.toBe(current);
    // Keep the current generatedBy and new files present: layout drift must itself trigger a refresh.
    await fs.writeFile(skill, previous);
    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    await expect(fs.readFile(skill, 'utf8')).resolves.toBe(current);
    await expect(fs.readFile(userCopy, 'utf8')).resolves.toBe(marker);
    await expect(fs.access(oldReview)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(fs.access(oldDecomposition)).rejects.toMatchObject({ code: 'ENOENT' });
    const check = await runCLI(['config', 'check', '--json'], options);
    expect(check.exitCode, check.stderr).toBe(0);
    expect(await fs.readFile(config, 'utf8')).toContain('decomposition: .xirang/references/model/decomposition.md');
  });

  it.each(['xirang-semantic-refinement.md', 'c4', undefined])('reports only fields actually changed by config migration (%s)', async decomposition => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Migration diagnostics fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const config = path.join(testDir, '.xirang', 'config.yaml');
    await fs.writeFile(config, `configVersion: 1\n${decomposition === undefined ? '' : `decomposition: ${decomposition}\n`}`);
    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stdout).toBe('');
    const diagnostics = update.stderr.trim().split('\n').map(line => JSON.parse(line));
    const migrations = diagnostics.filter(item => item.code === 'CONFIG_MIGRATED');
    expect(migrations).toHaveLength(1);
    expect(migrations[0].message).toContain('configVersion 1 → 2');
    if (decomposition === 'xirang-semantic-refinement.md') {
      expect(migrations[0].message).toContain('decomposition');
      expect(migrations[0].message).toContain('.xirang/references/model/decomposition.md');
    } else expect(migrations[0].message).not.toContain('decomposition');
    expect(await runCLI(['update', '--json'], options)).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
  });

  it('reports a failed config write without emitting a successful migration diagnostic', async () => {
    // The CLI canonicalizes its cwd, so derive absolute expectations from the
    // canonical form to stay string-identical on macOS's /var → /private symlink.
    const base = nodeFs.realpathSync.native(testDir);
    const options = { cwd: base, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Migration write failure fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const config = path.join(base, '.xirang', 'config.yaml');
    const original = 'configVersion: 1\ndecomposition: xirang-semantic-refinement.md\n';
    await fs.writeFile(config, original);
    const rename = nodeFs.renameSync;
    const failure = vi.spyOn(nodeFs, 'renameSync').mockImplementation((from, to) => {
      if (to === config) throw Object.assign(new Error(`EACCES: ${to}`), { code: 'EACCES' });
      return rename(from, to);
    });
    try {
      const skipped = await runCLI(['update', '--json'], options);
      expect(skipped.exitCode, skipped.stderr).toBe(0);
      expect(skipped.stdout).toBe('');
      expect(skipped.stderr).toContain('Project config migration skipped');
      expect(skipped.stderr).toContain('EACCES');
      expect(skipped.stderr).not.toContain('CONFIG_MIGRATED');
      await expect(fs.readFile(config, 'utf8')).resolves.toBe(original);
      expect((await fs.readdir(path.dirname(config))).some(file => /^\.config-.*\.tmp$/.test(file))).toBe(false);
    } finally {
      failure.mockRestore();
    }
    const retry = await runCLI(['update', '--json'], options);
    expect(retry.exitCode, retry.stderr).toBe(0);
    expect(retry.stderr).toContain('CONFIG_MIGRATED');
    expect(retry.stderr).toContain('.xirang/references/model/decomposition.md');
  });

  it.skipIf(process.platform === 'win32')('skips config migration without replacing a relative config symlink or editing its target', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Linked config fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const config = path.join(testDir, '.xirang', 'config.yaml');
    const target = path.join(testDir, 'team-config.yaml');
    const link = path.relative(path.dirname(config), target);
    const original = '# Team configuration\nconfigVersion: 1\ndecomposition: xirang-semantic-refinement.md\n';
    await fs.writeFile(target, original);
    await fs.unlink(config);
    await fs.symlink(link, config);
    const retired = path.join(testDir, '.xirang', 'references', 'xirang-semantic-refinement.md');
    await fs.writeFile(retired, '<!-- Generated by Xirang -->\nOld decomposition');

    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    await expect(fs.readlink(config)).resolves.toBe(link);
    await expect(fs.readFile(target, 'utf8')).resolves.toBe(original);
    expect(update.stderr).toContain('Project config migration skipped for .xirang/config.yaml');
    expect(update.stderr).toContain('symbolic link');
    expect(update.stderr).not.toContain('CONFIG_MIGRATED');
    expect(await fs.readdir(path.dirname(config))).not.toContainEqual(expect.stringMatching(/^\.config-.*\.tmp$/));
    await expect(fs.access(retired)).rejects.toMatchObject({ code: 'ENOENT' });
    const check = await runCLI(['config', 'check', '--json'], options);
    expect(check.exitCode).not.toBe(0);
    expect(check.stderr).toContain('CONFIG_REFERENCE_UNREADABLE');

    await fs.writeFile(target, original.replace('configVersion: 1', 'configVersion: 2').replace(
      'xirang-semantic-refinement.md', '.xirang/references/model/decomposition.md',
    ));
    expect(await runCLI(['update', '--json'], options)).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
    await expect(fs.readlink(config)).resolves.toBe(link);
    const repaired = await runCLI(['config', 'check', '--json'], options);
    expect(repaired.exitCode, repaired.stderr).toBe(0);
  });

  it.skipIf(process.platform === 'win32')('keeps a dangling preferred config active instead of migrating the fallback', async () => {
    const base = nodeFs.realpathSync.native(testDir);
    const options = { cwd: base, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setupArgs = ['setup', '--tools', 'pi', '--project-definition', 'Dangling config fixture.', '--json'];
    const setup = await runCLI(setupArgs, options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const preferred = path.join(base, '.xirang', 'config.yaml');
    const fallback = path.join(base, '.xirang', 'config.yml');
    const link = path.join('..', 'missing-team-config.yaml');
    const original = 'configVersion: 1\ncontext: fallback-only\ndecomposition: xirang-semantic-refinement.md\n';
    await fs.writeFile(fallback, original);
    await fs.unlink(preferred);
    await fs.symlink(link, preferred);

    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stderr).toContain('Project config migration skipped for .xirang/config.yaml');
    expect(update.stderr).not.toContain('CONFIG_MIGRATED');
    await expect(fs.readFile(fallback, 'utf8')).resolves.toBe(original);

    const check = await runCLI(['config', 'check', '--json'], options);
    expect(check.exitCode).toBe(1);
    expect(JSON.parse(check.stdout)).toMatchObject({ path: preferred, ignoredPaths: [fallback], checkable: false });
    expect(check.stderr).toContain('CONFIG_UNREADABLE');
    expect(check.stderr).toContain('config.yaml');
    const project = await runCLI(['config', 'project', '--select', 'context', '--json'], options);
    expect(project.exitCode, project.stderr).toBe(0);
    expect(project.stderr).toContain('CONFIG_WARNING');
    expect(project.stdout).not.toContain('fallback-only');

    const repeated = await runCLI(setupArgs, options);
    expect(repeated.exitCode, repeated.stderr).toBe(0);
    expect(repeated.stderr).toContain(`Project configuration: ${preferred}.`);
    await expect(fs.readlink(preferred)).resolves.toBe(link);
    await expect(fs.readFile(fallback, 'utf8')).resolves.toBe(original);

    await fs.unlink(preferred);
    const retry = await runCLI(['update', '--json'], options);
    expect(retry.exitCode, retry.stderr).toBe(0);
    expect(retry.stderr).toContain('CONFIG_MIGRATED');
    await expect(fs.readFile(fallback, 'utf8')).resolves.toBe(original.replace('configVersion: 1', 'configVersion: 2')
      .replace('xirang-semantic-refinement.md', '.xirang/references/model/decomposition.md'));
    await expect(fs.lstat(preferred)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('reports retained unowned registered flat references but not unregistered user files', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Retirement ownership notification fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const root = path.join(testDir, '.xirang', 'references');
    const retained = path.join(root, 'xirang-test-quality.md');
    const unrelated = path.join(root, 'xirang-unregistered.md');
    await fs.writeFile(retained, 'Custom test rules');
    await fs.writeFile(unrelated, 'Unregistered user content');
    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stdout).toBe('');
    expect(update.stderr).toContain('UNMANAGED_FILE');
    expect(update.stderr).toContain('xirang-test-quality.md');
    expect(update.stderr).not.toContain('xirang-unregistered.md');
    expect(update.stderr).not.toMatch(/REFERENCES_RETIRED|RESTART_REQUIRED/);
    await expect(fs.readFile(retained, 'utf8')).resolves.toBe('Custom test rules');
    await expect(fs.readFile(unrelated, 'utf8')).resolves.toBe('Unregistered user content');
  });

  it.each(['.pi/skills/xirang-propose', '.pi/agents', '.pi/skills/xirang-propose/SKILL.md'])(
    'fails explicit setup while preserving a user object at %s', async blockedPath => {
      const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
      const blocked = path.join(testDir, ...blockedPath.split('/'));
      await fs.mkdir(path.dirname(blocked), { recursive: true });
      await fs.writeFile(blocked, 'User content');
      const setup = ['setup', '--tools', 'pi', '--project-definition', 'Blocked tool installation.', '--json'];
      const failed = await runCLI(setup, options);
      expect(failed.exitCode).not.toBe(0);
      expect(failed.stderr).toContain(blocked.replaceAll('\\', '\\\\'));
      expect(failed.stderr).not.toContain('RESTART_REQUIRED');
      expect(failed.stdout).toBe('');
      await expect(fs.readFile(blocked, 'utf8')).resolves.toBe('User content');
      await fs.rename(blocked, path.join(testDir, 'retained.txt'));
      const retry = await runCLI(setup, options);
      expect(retry.exitCode, retry.stderr).toBe(0);
      await expect(fs.access(path.join(testDir, '.pi', 'skills', 'xirang-propose', 'SKILL.md'))).resolves.toBeUndefined();
      await expect(fs.access(path.join(testDir, '.pi', 'agents', 'xirang-reviewer.md'))).resolves.toBeUndefined();
      await expect(fs.readFile(path.join(testDir, 'retained.txt'), 'utf8')).resolves.toBe('User content');
    },
  );

  it.each(['old', 'header only', 'truncated body'] as const)('finishes a same-version refresh with %s Reviewer output and a user-owned skill directory', async incomplete => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Interrupted refresh fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const reviewer = path.join(testDir, '.pi', 'agents', 'xirang-reviewer.md');
    const expected = await fs.readFile(reviewer, 'utf8');
    const legacy = expected.replaceAll('.xirang/references/model/context.md', '.xirang/references/xirang-model-context.md');
    expect(legacy).not.toBe(expected);
    const headerEnd = expected.indexOf('\n---\n', 4) + '\n---\n'.length;
    expect(headerEnd).toBeGreaterThan(5);
    await fs.writeFile(reviewer, incomplete === 'old' ? legacy : expected.slice(0, headerEnd + (incomplete === 'truncated body' ? 150 : 0)));
    const userSkillPath = path.join(testDir, '.pi', 'skills', 'xirang-snack', 'SKILL.md');
    await fs.unlink(userSkillPath);
    await fs.mkdir(userSkillPath);
    const userNote = path.join(userSkillPath, 'notes.md');
    await fs.writeFile(userNote, 'user notes');
    const oldReference = path.join(testDir, '.xirang', 'references', 'xirang-model-context.md');
    await fs.writeFile(oldReference, '<!-- Generated by Xirang -->\nold context');
    const edited = path.join(testDir, '.xirang', 'references', 'quality', 'review.md');
    const expectedReview = await fs.readFile(edited, 'utf8');
    await fs.writeFile(edited, '<!-- Generated by Xirang -->\nedited review');

    for (let attempt = 0; attempt < 2; attempt++) {
      const update = await runCLI(['update', '--json'], options);
      expect(update.exitCode, update.stderr).toBe(0);
      await expect(fs.readFile(userNote, 'utf8')).resolves.toBe('user notes');
      await expect(fs.readFile(reviewer, 'utf8')).resolves.toBe(expected);
      await expect(fs.access(oldReference)).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fs.readFile(edited, 'utf8')).resolves.toBe(expectedReview);
      // The second update must repair an edited managed reference without relying on Agent drift.
      if (attempt === 0) await fs.writeFile(edited, '<!-- Generated by Xirang -->\nedited again');
    }
  });

  it.each(process.platform === 'win32' ? ['file', 'directory'] as const : ['file', 'directory', 'symbolic link'] as const)('does not discover a tool from a user-owned skill %s alone', async kind => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'none', '--project-definition', 'Unmanaged tool fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const skill = path.join(testDir, '.pi', 'skills', 'xirang-propose', 'SKILL.md');
    const note = kind === 'directory' ? path.join(skill, 'notes.md') : kind === 'symbolic link' ? path.join(testDir, 'external.md') : skill;
    await fs.mkdir(path.dirname(skill), { recursive: true });
    await fs.mkdir(path.dirname(note), { recursive: true });
    const bytes = kind === 'symbolic link' ? '---\nmetadata: { author: xirang, generatedBy: "0.0.0-test" }\n---\nmarker outside managed path' : 'User content';
    await fs.writeFile(note, bytes);
    if (kind === 'symbolic link') await fs.symlink(note, skill);
    const before = (await fs.readdir(path.join(testDir, '.pi'), { recursive: true })).sort();

    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stderr).toContain('NO_CONFIGURED_TOOLS');
    expect(update.stderr).toContain('xirang setup');
    expect((await fs.readdir(path.join(testDir, '.pi'), { recursive: true })).sort()).toEqual(before);
    await expect(fs.readFile(note, 'utf8')).resolves.toBe(bytes);
  });

  it('finishes all registered cleanup without refreshing a synchronized tool or touching user artifacts', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'claude', '--project-definition', 'Interrupted cleanup fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const root = path.join(testDir, '.claude');
    const skills = path.join(root, 'skills');
    const oldLocal = path.join(skills, 'xirang-apply-change', 'references', 'apply-step-3-review.md');
    const unrelated = path.join(skills, 'xirang-explore', 'references', 'apply-step-3-review.md');
    const unmarked = path.join(path.dirname(oldLocal), 'apply-step-4-optimization.md');
    const oldText = '<!-- Generated by Xirang -->\nOld review';
    const managed = '---\nmetadata: { author: xirang, generatedBy: "0.0.0-test" }\n---\nOld artifact';
    const retiredCommand = path.join(root, 'commands', 'xirang', 'apply.md');
    const retiredAgent = path.join(root, 'agents', 'xirang-impact-sweeper.md');
    const retiredSkill = path.join(skills, 'opsx-impact-sweeper', 'SKILL.md');
    const userRetiredSkill = path.join(skills, 'xirang-impact-sweeper', 'SKILL.md');
    for (const [file, text] of [
      [oldLocal, oldText], [unrelated, oldText], [unmarked, 'User notes'], [retiredCommand, managed],
      [retiredAgent, managed.replace('metadata:', 'name: xirang-impact-sweeper\nmetadata:')],
      [retiredSkill, managed], [userRetiredSkill, 'User skill'],
    ]) {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, text);
    }
    const common = path.join(skills, 'xirang-common', 'SKILL.md');
    const propose = path.join(skills, 'xirang-propose', 'SKILL.md');
    await fs.unlink(propose);
    await fs.mkdir(propose);
    const note = path.join(propose, 'notes.md');
    await fs.writeFile(note, 'User directory');
    const before = await fs.stat(common);

    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stderr).toContain('REFERENCES_RETIRED');
    expect(update.stderr).toContain('TOOL_ARTIFACTS_RETIRED');
    expect(update.stderr).not.toContain('RESTART_REQUIRED');
    for (const file of [oldLocal, retiredCommand, retiredAgent, retiredSkill]) {
      await expect(fs.access(file), file).rejects.toMatchObject({ code: 'ENOENT' });
    }
    await expect(fs.readFile(unmarked, 'utf8')).resolves.toBe('User notes');
    await expect(fs.readFile(unrelated, 'utf8')).resolves.toBe(oldText);
    const again = await runCLI(['update', '--json'], options);
    expect(again).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
    const after = await fs.stat(common);
    expect(after).toMatchObject({ ino: before.ino, mtimeMs: before.mtimeMs });
    await expect(fs.readFile(note, 'utf8')).resolves.toBe('User directory');
    await expect(fs.readFile(userRetiredSkill, 'utf8')).resolves.toBe('User skill');
  });

  it('retires unmarked baseline bodies only at their registered paths', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Legacy reference ownership fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const skills = path.join(testDir, '.pi', 'skills');
    const root = path.join(testDir, '.xirang', 'references');
    // Exact unmarked bodies from the last flat-layout setup (314861fe), filed by its registered skill.
    const fixtures = fileURLToPath(new URL('../fixtures/legacy-reference-bodies/', import.meta.url));
    const inventory = new Set<string>();
    const retired: [string, string][] = [];
    for (const skill of await fs.readdir(fixtures)) {
      for (const name of await fs.readdir(path.join(fixtures, skill))) {
        const content = await fs.readFile(path.join(fixtures, skill, name), 'utf8');
        expect(content).not.toMatch(/^<!-- Generated by Xirang -->/);
        inventory.add(`xirang-${name}`);
        retired.push([path.join(root, `xirang-${name}`), content]);
        retired.push([path.join(skills, skill, 'references', name), content.replace(/\r?\n/g, '\r\n')]);
      }
    }
    const names = (await fs.readFile(new URL('../fixtures/legacy-flat-reference-names.txt', import.meta.url), 'utf8')).trim().split(/\r?\n/);
    expect(inventory).toEqual(new Set(names.filter(name => name !== 'xirang-decomposition-use.md')));
    const oldReview = await fs.readFile(path.join(fixtures, 'xirang-apply-change', 'apply-step-3-review.md'), 'utf8');
    const preserved = [
      [path.join(skills, 'xirang-explore', 'references', 'apply-step-3-review.md'), oldReview],
      [path.join(root, 'xirang-unregistered.md'), oldReview],
    ];
    for (const [file, content] of [...retired, ...preserved]) {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, content);
    }
    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect(update.stderr).not.toContain('RESTART_REQUIRED');
    for (const [file] of retired) await expect(fs.access(file), file).rejects.toMatchObject({ code: 'ENOENT' });
    for (const [file, content] of preserved) await expect(fs.readFile(file, 'utf8')).resolves.toBe(content);
  });

  it.each(['claude', 'cursor', 'windsurf', 'codex', 'gemini', 'continue', 'cline'] as const)(
    'cleans registered expanded-workflow artifacts at the historical path for configured %s', async tool => {
      const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
      const setup = await runCLI(['setup', '--tools', tool, '--project-definition', 'Historical path fixture.', '--json'], options);
      expect(setup.exitCode, setup.stderr).toBe(0);
      const roots = {
        claude: ['.claude', 'commands/xirang'], cursor: ['.cursor', 'commands'], windsurf: ['.windsurf', 'workflows'],
        codex: ['.codex', ''], gemini: ['.gemini', 'commands/xirang'], continue: ['.continue', 'prompts'], cline: ['.clinerules', 'workflows'],
      } as const;
      const [legacy, commands] = roots[tool];
      const skill = path.join(testDir, legacy, 'skills', 'opsx-new-change', 'SKILL.md');
      const retired = commands ? [skill, path.join(testDir, legacy, commands, 'xirang-new.md')] : [skill];
      const unconfigured = path.join(testDir, tool === 'cline' ? '.claude' : '.clinerules', 'skills', 'opsx-new-change', 'SKILL.md');
      const managed = '---\nmetadata: { author: opsx, generatedBy: "0.0.0-test" }\n---\nOld artifact';
      for (const file of [...retired, unconfigured]) {
        await fs.mkdir(path.dirname(file), { recursive: true });
        await fs.writeFile(file, managed);
      }
      const update = await runCLI(['update', '--json'], options);
      expect(update.exitCode, update.stderr).toBe(0);
      expect(update.stderr).toContain('TOOL_ARTIFACTS_RETIRED');
      expect(update.stderr).not.toContain('RESTART_REQUIRED');
      for (const file of retired) await expect(fs.access(file), file).rejects.toMatchObject({ code: 'ENOENT' });
      await expect(fs.readFile(unconfigured, 'utf8')).resolves.toBe(managed);
    },
  );

  it.each(['.xirang', '.xirang/references', '.xirang/references/model'])('rejects a linked shared-guidance ancestor at %s before setup or update writes', async relative => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = ['setup', '--tools', 'pi', '--project-definition', 'Linked guidance fixture.', '--json'];
    const initialized = await runCLI(setup, options);
    expect(initialized.exitCode, initialized.stderr).toBe(0);
    const base = path.join(testDir, '.xirang');
    const config = path.join(base, 'config.yaml');
    const old = path.join(base, 'references', 'xirang-semantic-refinement.md');
    const edited = path.join(base, 'references', 'model', 'decomposition.md');
    const legacyConfig = 'configVersion: 1\ndecomposition: xirang-semantic-refinement.md\n';
    const retired = '<!-- Generated by Xirang -->\nOld method';
    const modified = '<!-- Generated by Xirang -->\nLocally edited method';
    await fs.writeFile(config, legacyConfig);
    await fs.writeFile(old, retired);
    await fs.writeFile(edited, modified);
    const linked = path.join(testDir, ...relative.split('/'));
    const outside = path.join(testDir, 'linked-target');
    await fs.rename(linked, outside);
    await fs.symlink(outside, linked, process.platform === 'win32' ? 'junction' : 'dir');
    for (const args of [['update', '--json'], setup]) {
      const result = await runCLI(args, options);
      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain(linked.replaceAll('\\', '\\\\'));
      await expect(fs.readFile(config, 'utf8')).resolves.toBe(legacyConfig);
      await expect(fs.readFile(old, 'utf8')).resolves.toBe(retired);
      await expect(fs.readFile(edited, 'utf8')).resolves.toBe(modified);
      expect((await fs.lstat(linked)).isSymbolicLink()).toBe(true);
    }
  });

  it('recovers a tool when the managed common skill is the only published skill', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Common-only recovery fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const skills = path.join(testDir, '.pi', 'skills');
    const names = await fs.readdir(skills);
    for (const name of names) if (name !== 'xirang-common') await fs.rm(path.join(skills, name), { recursive: true });
    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    expect((await fs.readdir(skills)).sort()).toEqual(names.sort());
    expect(await runCLI(['update', '--json'], options)).toMatchObject({ exitCode: 0, stderr: '' });
  });

  it.each([
    ['foreign generator', 'generatedBy: my-docs-generator'],
    ['foreign generator with Xirang author', 'author: xirang, generatedBy: my-docs-generator'],
    ['foreign author with release version', 'author: my-docs, generatedBy: "0.2.11"'],
    ['release version without Xirang author', 'generatedBy: "0.2.11"'],
    ['legacy brand at an active path', 'author: openspec, generatedBy: "0.2.11"'],
  ])('does not discover or replace a same-name skill with %s', async (_kind, metadata) => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'none', '--project-definition', 'Ownership fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const skill = path.join(testDir, '.pi', 'skills', 'xirang-propose', 'SKILL.md');
    await fs.mkdir(path.dirname(skill), { recursive: true });
    const user = `---\nname: xirang-propose\nmetadata: { ${metadata} }\n---\nMy skill\n`;
    await fs.writeFile(skill, user);
    const update = await runCLI(['update', '--json'], options);
    expect(update).toMatchObject({ exitCode: 0, stdout: '' });
    expect(update.stderr).toContain('NO_CONFIGURED_TOOLS');
    await expect(fs.readFile(skill, 'utf8')).resolves.toBe(user);
    await expect(fs.readdir(path.join(testDir, '.pi', 'skills'))).resolves.toEqual(['xirang-propose']);
    await expect(fs.access(path.join(testDir, '.pi', 'agents'))).rejects.toMatchObject({ code: 'ENOENT' });
    const references = path.join(testDir, '.xirang', 'references');
    expect((await fs.readdir(references, { recursive: true })).filter(name => name.endsWith('.md'))).toHaveLength(15);

    const explicit = await runCLI(['setup', '--tools', 'pi', '--json'], options);
    expect(explicit.exitCode).not.toBe(0);
    expect(explicit.stderr).toContain('UNMANAGED_FILE');
    await expect(fs.readFile(skill, 'utf8')).resolves.toBe(user);
  });

  it('reports and completes cleanup of the historical flat inventory when that is the only change', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Retired inventory fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const root = path.join(testDir, '.xirang', 'references');
    // Independently captured from the pre-migration all-tool setup, plus the retired decomposition guide.
    const inventory = (await fs.readFile(new URL('../fixtures/legacy-flat-reference-names.txt', import.meta.url), 'utf8')).trim().split(/\r?\n/);
    const legacy = inventory.map(name => path.join(root, name));
    const marker = '<!-- Generated by Xirang -->\nOld guidance';
    await Promise.all(legacy.map(file => fs.writeFile(file, marker)));
    const userFile = path.join(root, 'xirang-unregistered.md');
    await fs.writeFile(userFile, marker);

    const update = await runCLI(['update', '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    for (const file of legacy) await expect(fs.access(file), file).rejects.toMatchObject({ code: 'ENOENT' });
    expect(update.stdout).toBe('');
    expect(update.stderr).toContain('REFERENCES_RETIRED');
    expect(update.stderr).not.toContain('RESTART_REQUIRED');
    await expect(fs.readFile(userFile, 'utf8')).resolves.toBe(marker);
    expect(await runCLI(['update', '--json'], options)).toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
  });

  it.each([
    { target: 'model/decomposition.md', retired: 'xirang-semantic-refinement.md', kind: 'file' },
    { target: 'model/decomposition.md', retired: 'xirang-semantic-refinement.md', kind: 'directory' },
    { target: 'quality/review.md', retired: 'xirang-apply-step-3-review.md', kind: 'file' },
  ])('does not migrate or retire old guidance if a user-owned $kind blocks $target', async ({ target, retired, kind }) => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Default collision fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const config = path.join(testDir, '.xirang', 'config.yaml');
    const v1 = 'configVersion: 1\ndecomposition: xirang-semantic-refinement.md\n';
    await fs.writeFile(config, v1);
    const root = path.join(testDir, '.xirang', 'references');
    const legacy = path.join(root, retired);
    const replacement = path.join(root, target);
    const oldText = '<!-- Generated by Xirang -->\nOld default';
    await fs.writeFile(legacy, oldText);
    await fs.unlink(replacement);
    if (kind === 'directory') await fs.mkdir(replacement);
    const userFile = kind === 'directory' ? path.join(replacement, 'notes.md') : replacement;
    await fs.writeFile(userFile, 'User notes');

    const blocked = await runCLI(['update', '--json'], options);
    expect(blocked.exitCode).not.toBe(0);
    expect(blocked.stderr).toContain(path.basename(target));
    await expect(fs.readFile(config, 'utf8')).resolves.toBe(v1);
    await expect(fs.readFile(legacy, 'utf8')).resolves.toBe(oldText);
    await expect(fs.readFile(userFile, 'utf8')).resolves.toBe('User notes');
    await fs.rm(replacement, { recursive: true });
    const repaired = await runCLI(['update', '--json'], options);
    expect(repaired.exitCode, repaired.stderr).toBe(0);
    await expect(fs.access(legacy)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await fs.readFile(config, 'utf8')).toContain('decomposition: .xirang/references/model/decomposition.md');
  });

  it.each(['setup', 'setup nested', 'update'] as const)('rejects conflicting registrations before %s persists anything', async command => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = ['setup', '--tools', 'pi', '--project-definition', 'Reference registration fixture.', '--json'];
    const root = path.join(testDir, '.xirang', 'references');
    if (command === 'update') {
      const initialized = await runCLI(setup, options);
      expect(initialized.exitCode, initialized.stderr).toBe(0);
      await fs.rm(root, { recursive: true });
    } else {
      // Convert the test harness's prepared directory back to a new workspace.
      await fs.rmdir(path.dirname(root));
    }
    const entry = WorkflowManifestRegistry.get('apply')!;
    const template = entry.getSkillTemplate();
    const contentsBefore = (await fs.readdir(testDir, { recursive: true })).sort();
    const override = vi.spyOn(entry, 'getSkillTemplate').mockReturnValue({ ...template, referenceFiles: [
      ...(template.referenceFiles ?? []), { path: 'references/model/context.md', content: 'Conflicting registration' },
    ] });
    try {
      const args = command === 'setup nested' ? [...setup, path.join(testDir, 'absent', 'nested', 'workspace')]
        : command === 'setup' ? setup : ['update', '--json'];
      const result = await runCLI(args, options);
      expect(result.exitCode).not.toBe(0);
      expect(result.stderr).toContain('Duplicate skill reference file name: model/context.md');
      expect((await fs.readdir(testDir, { recursive: true })).sort()).toEqual(contentsBefore);
    } finally {
      override.mockRestore();
    }
  });

  it.each([
    { pathName: 'ordinary update at the same version', installedVersionChanged: false, flags: [] },
    { pathName: 'ordinary update after a version change', installedVersionChanged: true, flags: [] },
    { pathName: 'forced update at the same version', installedVersionChanged: false, flags: ['--force'] },
  ])('repairs missing and edited shared references via $pathName', async ({ installedVersionChanged, flags }) => {
    const workspace = path.join(testDir, 'workspace');
    await fs.mkdir(workspace);
    const options = { cwd: workspace, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'pi', '--project-definition', 'Apply reference update fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);

    const referencesDir = path.join(workspace, '.xirang', 'references');
    const missing = ['apply/design-revision.md', 'debugging/diagnosis.md'];
    const edited = 'implementation/code-retirement.md';
    const expected = new Map<string, string>();
    for (const relativePath of [...missing, edited]) {
      const file = path.join(referencesDir, relativePath);
      expected.set(file, await fs.readFile(file, 'utf8'));
      if (relativePath === edited) await fs.writeFile(file, '<!-- Generated by Xirang -->\nedited retirement');
      else await fs.unlink(file);
    }
    if (installedVersionChanged) {
      const skills = path.join(workspace, '.pi', 'skills');
      for (const name of await fs.readdir(skills)) {
        const file = path.join(skills, name, 'SKILL.md');
        const content = await fs.readFile(file, 'utf8');
        const older = content.replace(/^  generatedBy: .+$/m, '  generatedBy: "0.0.0"');
        expect(older).not.toBe(content);
        await fs.writeFile(file, older);
      }
    }

    const update = await runCLI(['update', ...flags, '--json'], options);
    expect(update.exitCode, update.stderr).toBe(0);
    for (const [file, content] of expected) {
      await expect(fs.readFile(file, 'utf8'), file).resolves.toBe(content);
    }
    expect(update.stderr).toContain('REFERENCES_UPDATED');
    if (!flags.length && !installedVersionChanged) expect(update.stderr).not.toContain('RESTART_REQUIRED');
  });

  it.each([
    ['opening quotes', 'developer_instructions = """', '', undefined],
    ['partial prompt CRLF', 'developer_instructions = """\r\npartial prompt\r\n', "model = 'gpt-5'\r\n", 'model = "gpt-5"'],
    ['partial delimiter', 'developer_instructions = """\npartial prompt\n""', String.raw`model = "gpt-\u0035"` + '\n', 'model = "gpt-5"'],
    ['partial field name', 'developer_instr', '', undefined],
  ])('recovers generated Codex reviewer with %s left at EOF', async (_case, body, header, model) => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'codex', '--project-definition', 'Interrupted agent install.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const agent = path.join(testDir, '.codex', 'agents', 'xirang-reviewer.toml');
    const expected = await fs.readFile(agent, 'utf8');
    const prefix = expected.slice(0, expected.indexOf('developer_instructions'));
    await fs.writeFile(agent, prefix + header + body);
    const reference = path.join(testDir, '.xirang', 'references', 'xirang-model-context.md');
    await fs.writeFile(reference, '<!-- Generated by Xirang -->\nold context');
    const update = () => runCLI(['update', '--json'], options);
    const repaired = await update();
    expect(repaired.exitCode, repaired.stderr).toBe(0);
    const result = await fs.readFile(agent, 'utf8');
    expect(result).toBe(model ? expected.replace(/^sandbox_mode/m, `${model}\nsandbox_mode`) : expected);
    await expect(fs.access(reference)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(update()).resolves.toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
  });

  it('does not guess a model when the Codex prefix is damaged', async () => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', 'codex', '--project-definition', 'Damaged user model.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const agent = path.join(testDir, '.codex', 'agents', 'xirang-reviewer.toml');
    const original = await fs.readFile(agent, 'utf8');
    const before = original.slice(0, original.indexOf('developer_instructions')) + 'model = "unfinished\ndeveloper_instructions = """';
    await fs.writeFile(agent, before);
    for (const flags of [[], ['--force']]) {
      const update = await runCLI(['update', ...flags, '--json'], options);
      expect(update.exitCode).not.toBe(0);
      await expect(fs.readFile(agent, 'utf8')).resolves.toBe(before);
    }
  });

  it.each([
    ['codex', 'toml', "model = 'gpt-5'", 'model = "gpt-5"'],
    ['codex', 'toml', String.raw`model = "gpt-\u0035"`, 'model = "gpt-5"'],
    ['codex', 'toml', String.raw`"model" = "gpt-\U00000035"`, 'model = "gpt-5"'],
    ['codex', 'toml', 'model = """\ngpt-5"""', 'model = "gpt-5"'],
    ['codex', 'toml', 'model = "vendor/model$$$$preview"', 'model = "vendor/model$$$$preview"'],
    ['codex', 'toml', String.raw`model = "vendor/model\b\u007f"`, String.raw`model = "vendor/model\b\u007f"`],
    ['pi', 'md', String.raw`model: "vendor/model\b\u0000"`, String.raw`model: "vendor/model\b\u0000"`],
    ['pi', 'md', 'model: "vendor/model$$$$preview"', 'model: "vendor/model$$$$preview"'],
  ])('preserves the user model across ordinary update and refresh for %s: %s %s', async (toolId, extension, setting, expected) => {
    const options = { cwd: testDir, env: { XDG_CONFIG_HOME: path.join(testDir, 'config') } };
    const setup = await runCLI(['setup', '--tools', toolId, '--project-definition', 'User model fixture.', '--json'], options);
    expect(setup.exitCode, setup.stderr).toBe(0);
    const agent = path.join(testDir, `.${toolId}`, 'agents', `xirang-reviewer.${extension}`);
    const initial = await fs.readFile(agent, 'utf8');
    const edit = extension === 'md' ? initial.replace(/^---\n/, () => `---\n${setting}\n`) : initial.replace(/^name =/m, () => `${setting}\nname =`);
    await fs.writeFile(agent, edit);
    const update = () => runCLI(['update', '--json'], options);
    await expect(update()).resolves.toMatchObject({ exitCode: 0 });
    expect((await fs.readFile(agent, 'utf8')).split('\n')).toContain(expected);

    // Force a same-version refresh through actual prompt drift, not just serialization style.
    await fs.appendFile(agent, '\n# stale content to remove\n');
    await expect(update()).resolves.toMatchObject({ exitCode: 0 });
    const refreshed = await fs.readFile(agent, 'utf8');
    expect(refreshed.split('\n')).toContain(expected);
    expect(refreshed).not.toContain('stale content to remove');
    const before = await fs.stat(agent);
    await expect(update()).resolves.toMatchObject({ exitCode: 0, stdout: '', stderr: '' });
    await expect(fs.readFile(agent, 'utf8')).resolves.toBe(refreshed);
    expect(await fs.stat(agent)).toMatchObject({ ino: before.ino, mtimeMs: before.mtimeMs });
  });

  it.each(['claude', 'pi', 'opencode', 'codex'])('安装并更新 %s 的三角色且保留实验者model', async toolId => {
    const plan = createWorkflowArtifactPlan(['explore'], testDir);
    const artifacts = getPlannedToolArtifacts(testDir, toolId, plan);
    const extension = toolId === 'codex' ? 'toml' : 'md';
    const agentDir = path.join(testDir, `.${toolId}`, 'agents');
    for (const name of ['xirang-reviewer', 'xirang-optimizer', 'xirang-experimenter']) {
      expect(artifacts.agentFiles).toContain(path.join(agentDir, `${name}.${extension}`));
      expect(plan.expectedSkillDirNames).not.toContain(name);
    }
    const sync = () => ArtifactSyncEngine.syncOne({ toolId, projectPath: testDir, workflows: ['explore'], version: '0.0.0-test' });
    expect((await sync()).error).toBeUndefined();
    const experimenter = path.join(agentDir, `xirang-experimenter.${extension}`);
    const initial = await fs.readFile(experimenter, 'utf8');
    expect(initial).not.toMatch(/^model[: =]/m);
    const withModel = toolId === 'codex' ? initial.replace('name =', 'model = "user-model"\nname =') : initial.replace('---\n', '---\nmodel: "user-model"\n');
    await fs.writeFile(experimenter, withModel);
    expect((await sync()).error).toBeUndefined();
    expect(await fs.readFile(experimenter, 'utf8')).toMatch(/^model[: =]+"user-model"/m);
    await fs.writeFile(experimenter, withModel.replace('user-model', 'inherit'));
    expect((await sync()).error).toBeUndefined();
    expect(await fs.readFile(experimenter, 'utf8')).not.toMatch(/^model[: =]/m);
  });

  it('removes explicitly managed generated stale internal skill directories during sync', async () => {
    const skillsDir = path.join(testDir, '.claude', 'skills');
    for (const name of [
      'opsx-implementer',
      'xirang-reviewer',
      'xirang-optimizer',
      'xirang-impact-sweeper',
      'opsx-impact-sweeper',
      'xirang-bootstrap-arch',
      'user-skill',
    ]) {
      await fs.mkdir(path.join(skillsDir, name), { recursive: true });
      await fs.writeFile(
        path.join(skillsDir, name, 'SKILL.md'),
        name === 'user-skill' ? `name: ${name}\n` : `---\nmetadata:\n  author: xirang\n  generatedBy: "0.0.0-test"\n---\nname: ${name}\n`,
      );
    }

    const result = await ArtifactSyncEngine.syncOne({
      toolId: 'claude',
      projectPath: testDir,
      workflows: ['propose', 'explore'],
      version: '0.0.0-test',
    });

    expect(result.error).toBeUndefined();
    expect(result.skillsRemoved).toBe(6);
    for (const name of [
      'opsx-implementer',
      'xirang-reviewer',
      'xirang-optimizer',
      'xirang-impact-sweeper',
      'opsx-impact-sweeper',
      'xirang-bootstrap-arch',
    ]) {
      await expect(fs.stat(path.join(skillsDir, name))).rejects.toThrow();
    }
    await expect(fs.stat(path.join(skillsDir, 'user-skill', 'SKILL.md'))).resolves.toBeDefined();
    await expect(fs.stat(path.join(testDir, '.claude', 'agents', 'xirang-reviewer.md'))).resolves.toBeDefined();
  });

  it('projects Archive and Reviewer references without installing Apply or its exclusive references', async () => {
    const result = await ArtifactSyncEngine.syncOne({
      toolId: 'claude',
      projectPath: testDir,
      workflows: ['archive'],
      version: '0.0.0-test',
    });

    expect(result.error).toBeUndefined();
    const archiveReference = await fs.readFile(
      path.join(testDir, '.xirang', 'references', 'archive/commit-archive.md'),
      'utf-8'
    );
    const mergeReference = await fs.readFile(
      path.join(testDir, '.xirang', 'references', 'archive/commit-merge-summary.md'),
      'utf-8'
    );
    const boundaryReference = await fs.readFile(
      path.join(testDir, '.xirang', 'references', 'archive/commit-boundary.md'),
      'utf-8'
    );
    expect(archiveReference).toContain('git.commitMessage.archive');
    expect(mergeReference).toContain('git.commitMessage.merge');
    expect(boundaryReference).toContain('git.commitMessage.boundary');
    const applyReferences = getSkillTemplates(['apply'])[0].template.referenceFiles ?? [];
    const planned = getPlannedToolArtifacts(
      testDir, 'claude', createWorkflowArtifactPlan(['archive'], testDir)
    );
    for (const reference of applyReferences) {
      const referencePath = path.join(testDir, '.xirang', 'references', reference.path.slice('references/'.length));
      if (['references/debugging/diagnosis.md', 'references/implementation/code-retirement.md'].includes(reference.path)) {
        expect.soft(planned.skillFiles).toContain(referencePath);
        await expect.soft(fs.readFile(referencePath, 'utf8')).resolves.toContain(reference.content.trim());
      } else {
        expect.soft(planned.skillFiles).not.toContain(referencePath);
        await expect.soft(fs.stat(referencePath)).rejects.toMatchObject({ code: 'ENOENT' });
      }
    }
    await expect(fs.stat(path.join(testDir, '.claude', 'skills', 'xirang-apply-change'))).rejects.toThrow();
  });

  it('preserves user reference files and overwrites managed reference files', async () => {
    const referencesDir = path.join(testDir, '.xirang', 'references');
    await fs.mkdir(referencesDir, { recursive: true });
    await fs.writeFile(path.join(referencesDir, 'custom-archive-commit-message.md'), 'user template');
    await fs.mkdir(path.join(referencesDir, 'archive'));
    await fs.writeFile(path.join(referencesDir, 'archive/commit-archive.md'), '<!-- Generated by Xirang -->\nmodified');

    const result = await ArtifactSyncEngine.syncOne({
      toolId: 'claude',
      projectPath: testDir,
      workflows: ['archive'],
      version: '0.0.0-test',
    });

    expect(result.error).toBeUndefined();
    await expect(
      fs.readFile(path.join(referencesDir, 'custom-archive-commit-message.md'), 'utf-8')
    ).resolves.toBe('user template');
    await expect(
      fs.readFile(path.join(referencesDir, 'archive/commit-archive.md'), 'utf-8')
    ).resolves.toContain('git.commitMessage.archive');
  });

  it('rejects duplicate shared reference file names', () => {
    expect(() =>
      collectSharedReferenceFiles([
        {
          workflowId: 'one',
          template: {
            referenceFiles: [{ path: 'references/archive/details.md', content: 'one' }],
          },
        },
        {
          workflowId: 'two',
          template: {
            referenceFiles: [{ path: 'references/archive/details.md', content: 'one' }],
          },
        },
      ])
    ).toThrow(/Duplicate skill reference file name: archive\/details\.md/);
  });

  it('setup and update publish only the supported workflow entry points', async () => {
    const workspace = path.join(testDir, 'workspace');
    const codexHome = path.join(testDir, 'codex-home');
    await fs.mkdir(workspace);
    await fs.mkdir(codexHome);
    const options = { cwd: workspace, env: { XDG_CONFIG_HOME: path.join(testDir, 'config'), CODEX_HOME: codexHome } };
    const skills = ['xirang-common', 'xirang-build', 'xirang-explore', 'xirang-propose', 'xirang-snack', 'xirang-apply-change', 'xirang-archive-change'];
    const agents = ['xirang-experimenter', 'xirang-reviewer', 'xirang-optimizer'];
    const expected = AI_TOOLS.flatMap(tool => [
      ...(tool.skillsDir ? skills.map(name => `${tool.skillsDir}/skills/${name}/SKILL.md`) : []),
      ...(tool.agentsDir && tool.agentFormat ? agents.map(name => `${tool.agentsDir}/agents/${name}.${tool.agentFormat === 'toml' ? 'toml' : 'md'}`) : []),
    ]).sort();

    for (const [label, args] of [
      ['setup', ['setup', '--tools', 'all', '--project-definition', 'Workflow entry inventory.']],
      ['update', ['update']],
      ['update --force', ['update', '--force']],
    ] as const) {
      const result = await runCLI([...args, '--json'], options);
      expect(result.exitCode, result.stderr).toBe(0);
      const entries = await fs.readdir(workspace, { recursive: true, withFileTypes: true });
      const published = entries.filter(entry => !entry.isDirectory())
        .map(entry => path.relative(workspace, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
        .filter(name => !name.startsWith('.xirang/'));
      expect(published.sort(), label).toEqual(expected);
      await expect(fs.readdir(codexHome, { recursive: true }), label).resolves.toEqual([]);
    }
  });

  describe.each([
    ['codex', '.codex', '$'],
    ['claude', '.claude', '/'],
    ['pi', '.pi', '/skill:'],
    ['opencode', '.opencode', null],
    ['cursor', '.cursor', null],
  ])('%s workflow invocation in installed guidance', (toolId, toolDir, prefix) => {
    async function installSkill(workflowId: string, directory: string) {
      const result = await ArtifactSyncEngine.syncOne({ toolId, projectPath: testDir, workflows: [workflowId, 'archive', 'explore'], version: '0.0.0-test' });
      expect(result.error).toBeUndefined();
      return fs.readFile(path.join(testDir, toolDir, 'skills', directory, 'SKILL.md'), 'utf8');
    }

    async function installedReference(instructions: string, name: string) {
      await expect(fs.access(path.join(testDir, toolDir, 'skills', name, 'SKILL.md'))).resolves.toBeUndefined();
      const nodes = [...markdownNodes(unified().use(remarkParse).parse(instructions))];
      const references = nodes.flatMap(({ type, value }) =>
        type === 'inlineCode' && value !== undefined && (value === name || /^(?:\$|\/(?:skill:)?)xirang[-:]/.test(value)) ? [value] : []);
      return { nodes, references };
    }

    it('names the installed Archive skill with a visible Change argument in tool-neutral Apply output', async () => {
      const instructions = await installSkill('apply', 'xirang-apply-change');
      const name = 'xirang-archive-change';
      expect((await installedReference(instructions, name)).references).toEqual([]);
      expect(instructions).not.toContain('[[invoke:archive');

      const output = await fs.readFile(path.join(testDir, '.xirang', 'references', 'apply', 'output.md'), 'utf8');
      const { nodes, references } = await installedReference(output, name);
      expect(references).toEqual([name]);
      const invocation = nodes.find(({ type, children }) => type === 'paragraph' &&
        children?.some(node => node.type === 'inlineCode' && node.value === name));
      expect(invocation?.children?.filter(node => node.type === 'inlineCode').map(node => node.value))
        .toEqual([name, '<change-name>']);
    });

    it('renders the installed Explore target rather than an obsolete command', async () => {
      const instructions = await installSkill('propose', 'xirang-propose');
      const name = 'xirang-explore';
      const { references } = await installedReference(instructions, name);
      expect(references).toEqual([(prefix ?? '') + name]);
    });
  });

  describe('installed stage handoff protocol', () => {
    beforeEach(async () => {
      const result = await ArtifactSyncEngine.syncOne({ toolId: 'pi', projectPath: testDir, workflows: ['apply', 'propose'], version: '0.0.0-test' });
      expect(result.error).toBeUndefined();
    });

    async function handoffRows(file: string, heading?: string) {
      const content = await fs.readFile(file, 'utf8');
      const tree = unified().use(remarkParse).use(remarkGfm).parse(content);
      let section = tree.children;
      if (heading) {
        const start = section.findIndex(node => node.type === 'heading' &&
          node.children.some(child => child.type === 'text' && child.value === heading));
        expect(start, file).toBeGreaterThanOrEqual(0);
        section = section.slice(start + 1);
        const end = section.findIndex(node => node.type === 'heading');
        if (end >= 0) section = section.slice(0, end);
      }
      const tables = section.filter(node => node.type === 'table');
      expect(tables).toHaveLength(1);
      // Codes in the table are the cases and their outcomes, not a snapshot of explanatory prose.
      const [header, ...rows] = tables[0].children.map(row => row.children.map(cell =>
        cell.children.flatMap(node => node.type === 'inlineCode' ? [node.value] : [])));
      return { header, rows: rows.map(row => row.map(cell => cell.sort())) };
    }

    it('decides default Archive for missing or invalid Seal and each existing authorization case', async () => {
      const { rows } = await handoffRows(path.join(testDir, '.xirang', 'references', 'apply', 'output.md'));
      expect(rows).toHaveLength(3);
      expect(rows).toEqual(expect.arrayContaining([
        [['invalid-seal', 'missing-seal'], ['any-authorization'], ['stop-default-delivery']],
        [['valid-seal'], ['apply-only'], ['offer-natural-language-or-skill']],
        [['valid-seal'], ['archive-already-authorized-separately', 'archive-authorized-in-same-request'], ['enter-archive-without-reasking']],
      ]));
    });

    it('routes each explicit design gap to the proper outcome with and without Explore authorization', async () => {
      const { header, rows } = await handoffRows(path.join(testDir, '.pi', 'skills', 'xirang-propose', 'SKILL.md'), 'Stage handoff');
      expect(header).toEqual([[], ['explore-not-authorized'], ['explore-authorized']]);
      expect(rows).toHaveLength(2);
      expect(rows).toEqual(expect.arrayContaining([
        [['isolated-gap'], ['confirm-in-propose'], ['confirm-in-propose']],
        [['direction-reconsideration-needed', 'feasibility-experiment-needed', 'other-substantial-gap', 'substantial-redesign-needed'],
          ['recommend-explore-and-pause'], ['enter-explore']],
      ]));
    });

    it.each([
      ['records', 'write.md', 'xirang-propose'],
      ['propose', 'drafting.md', 'xirang-propose'],
      ['artifacts', 'design.md', 'xirang-propose'],
    ])('routes %s/%s to the installed %s handoff rule', async (folder, file, skill) => {
      const reference = await fs.readFile(path.join(testDir, '.xirang', 'references', folder, file), 'utf8');
      const nodes = [...markdownNodes(unified().use(remarkParse).parse(reference))];
      const locators = nodes.flatMap(node =>
        node.type === 'inlineCode' && node.value?.endsWith('#stage-handoff') ? [node.value] : []);
      expect(locators).toEqual([`${skill}#stage-handoff`]);
      await handoffRows(path.join(testDir, '.pi', 'skills', skill, 'SKILL.md'), 'Stage handoff');
    });
  });

  it.each(['[[skill:archive]]', '/xirang:archive', '$xirang-archive-change', '/xirang-archive', '/xirang-archive-change', '/skill:xirang-archive-change'])(
    'rejects a tool-specific invocation in shared reference files: %s', invocation => {
    expect(() =>
      collectSharedReferenceFiles([
        {
          workflowId: 'archive',
          template: {
            referenceFiles: [{ path: 'references/archive/details.md', content: `Use \`${invocation}\`.` }],
          },
        },
      ])
    ).toThrow(/Tool-specific syntax in skill reference file: references\/archive\/details\.md/);
  });

  it.each([
    'references/unregistered/valid.md', 'references/apply/../valid.md',
    'references/apply/deeper/valid.md', 'references/apply.md',
    'references\\apply\\valid.md', 'C:/references/apply/valid.md', '/references/apply/valid.md',
  ])('rejects an unregistered or unsafe reference route: %s', reference => {
    expect(() => collectSharedReferenceFiles([{
      workflowId: 'apply', template: { referenceFiles: [{ path: reference, content: 'guidance' }] },
    }])).toThrow(/Invalid skill reference path/);
  });

  it('detects a malformed path suffix instead of interpreting it as a valid reference', () => {
    const base = '.xirang/references/model/context.md';
    expect(projectReferenceRoutes(`Read \`${base}~\`, or read ${base}.bak. Then reread \`${base}#other\` and \`${base}/\`.`))
      .toEqual([`${base}~`, `${base}.bak`, `${base}#other`, `${base}/`]);
    expect(projectReferenceRoutes(`Read ${base}; then read \`${base}\`. Use \`.xirang/references/artifacts/<id>.md\` for an artifact.`))
      .toEqual([base, base]);
  });

  it.each(AI_TOOLS.filter(tool => tool.skillsDir).map(tool => tool.value))(
    'delivers every reference named by generated guidance for %s and no unreferenced files', async toolId => {
      const workflows = ['apply', 'archive', 'build', 'explore', 'propose', 'snack'];
      const result = await ArtifactSyncEngine.syncOne({ toolId, projectPath: testDir, workflows, version: '0.0.0-test' });
      expect(result.error).toBeUndefined();
      const artifacts = getPlannedToolArtifacts(testDir, toolId, createWorkflowArtifactPlan(workflows));
      const root = path.join(testDir, '.xirang', 'references');
      const references = await fs.readdir(root, { withFileTypes: true, recursive: true });
      const names = references.filter(entry => entry.isFile()).map(entry =>
        path.relative(testDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'),
      );
      expect(names).toHaveLength(45);
      for (const name of names) expect(name).toMatch(/^\.xirang\/references\/[a-z-]+\/[a-z0-9-]+\.md$/);

      // A fresh tool workbench never receives a local copy, even in the grouped layout.
      for (const skill of artifacts.skillFiles) {
        const siblingReferences = path.join(path.dirname(skill), 'references');
        await expect(fs.lstat(siblingReferences), siblingReferences).rejects.toMatchObject({ code: 'ENOENT' });
      }
      const bodies = await Promise.all([...artifacts.skillFiles, ...artifacts.agentFiles].map(file => fs.readFile(file, 'utf8')));
      const pending = bodies.flatMap(projectReferenceRoutes);
      const delivered = new Set(names);
      const links = new Set<string>();
      for (const link of pending) {
        if (links.has(link)) continue;
        links.add(link);
        if (delivered.has(link)) pending.push(...projectReferenceRoutes(await fs.readFile(path.join(testDir, link), 'utf8')));
      }
      expect([...links].sort()).toEqual(names.sort());
    },
  );

  it('writes one shared reference copy for multiple tools', async () => {
    const summary = await ArtifactSyncEngine.syncAll([
      {
        toolId: 'claude',
        projectPath: testDir,
        workflows: ['archive'],
        version: '0.0.0-test',
      },
      {
        toolId: 'codex',
        projectPath: testDir,
        workflows: ['archive'],
        version: '0.0.0-test',
      },
    ]);

    expect(summary.failed).toEqual([]);
    await expect(
      fs.readFile(
        path.join(testDir, '.xirang', 'references', 'archive/commit-archive.md'),
        'utf-8'
      )
    ).resolves.toContain('git.commitMessage.archive');
    for (const tool of ['.claude', '.codex']) {
      const skills = await fs.readdir(path.join(testDir, tool, 'skills'), { recursive: true });
      expect(skills.map(name => name.split(path.sep)).filter(parts => parts.includes('references'))).toEqual([]);
    }
  });
});
