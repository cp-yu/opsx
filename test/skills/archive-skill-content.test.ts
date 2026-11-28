import { guidanceSurfaces, phaseReferenceMentions } from '../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ArtifactSyncEngine } from '../../src/core/templates/sync-engine.js';
import { getArchiveChangeSkillTemplate } from '../../src/core/templates/workflows/archive-change.js';

function normalizeSteps(content: string): string {
  const start = content.indexOf('**Git handoff and agent git flow**');
  const end = content.indexOf('**Output On Success**');
  expect(start).toBeGreaterThanOrEqual(0);
  expect(end).toBeGreaterThan(start);
  return content.slice(start, end).replace(/\s+/g, ' ').trim();
}

async function generateArchiveSkill(toolId: 'codex' | 'claude'): Promise<{ root: string; skill: string }> {
  const root = mkdtempSync(join(tmpdir(), 'xirang-archive-skill-'));
  const result = await ArtifactSyncEngine.syncOne({
    toolId,
    projectPath: root,
    workflows: ['archive'],
    version: 'test',
  });
  expect(result.error).toBeUndefined();
  return {
    root,
    skill: readFileSync(join(root, `.${toolId}`, 'skills', 'xirang-archive-change', 'SKILL.md'), 'utf-8'),
  };
}

function readReference(path: string): string {
  const reference = getArchiveChangeSkillTemplate().referenceFiles?.find((file) => file.path === path);
  expect(reference).toBeDefined();
  return reference!.content;
}

describe('xirang archive skill content', () => {

  it('summarizes agent-owned git follow-up without handoff mode fields', () => {
    const instructions = getArchiveChangeSkillTemplate().instructions;

    expect(instructions).toContain('agent-owned git follow-up status');
    expect(instructions).toContain('Merge Strategy');
    expect(instructions).not.toContain('git handoff mode');
    expect(instructions).not.toContain('next git responsibility');
    expect(instructions).not.toContain('Git Handoff Mode');
    expect(instructions).not.toContain('Next Git Responsibility');
    expect(instructions).not.toContain('Archive Commit SHA');
  });

  it('states archive consumes git policy from project config command output', () => {
    const instructions = readReference('references/archive/git-handoff.md');

    expect(instructions).toContain('xirang config project --select git --json');
    expect(instructions).toContain('git.commitMessage.archive');
    expect(instructions).toContain('git.commitMessage.merge');
    expect(getArchiveChangeSkillTemplate().instructions).toContain('git.merge.strategy');
    expect(instructions).toContain('git.branch.deleteAfterArchive');
    expect(instructions).toContain('agent continues the post-archive git flow');
    expect(instructions).not.toContain('git.autoCommit');
    expect(instructions).not.toContain('git.archive.commitMessage.convention');
    expect(instructions).not.toContain('git.merge.commitMessage.convention');
    expect(instructions).not.toContain('user handles all post-archive git work manually');
    expect(instructions).not.toContain('git.merge.messageFrom');
  });

  it('routes archive, boundary, and merge message templates through configured paths or shared references', () => {
    const template = getArchiveChangeSkillTemplate();
    const instructions = readReference('references/archive/git-handoff.md');
    const archiveReference = readReference('references/archive/commit-archive.md');
    const boundaryReference = readReference('references/archive/commit-boundary.md');
    const mergeReference = readReference('references/archive/commit-merge-summary.md');
    const surfaces = [...guidanceSurfaces(template)];
    const clauses = surfaces.flatMap(([source, body]) => body.split(/(?<=\.)\s+|\n/)
      .map(clause => ({ source, clause: clause.trim() })));
    const routeByKey = new Map<string, string>();
    for (const [key, file] of [['archive', 'commit-archive'], ['boundary', 'commit-boundary'], ['merge', 'commit-merge-summary']]) {
      const name = `archive/${file}`;
      const fallback = `.xirang/references/${name}.md`;
      const routes = phaseReferenceMentions(template, name);
      expect(routes.map(route => route.source), key).toEqual(['references/archive/git-handoff.md']);
      routeByKey.set(key, routes[0].clause);
      const [configured, unset, ...extra] = routes[0].clause.split(/\s*;\s*/);
      expect(configured.replace(`\`git.commitMessage.${key}\``, '<field>'), key)
        .toMatch(/^(?:If|When) <field> (?:is (?:set|configured|provided|specified)|has a value), (?:read|load) (?:that|the configured) project-relative (?:file|path)$/i);
      expect(unset?.replace(`\`${fallback}\``, '<fallback>'), key)
        .toMatch(/^(?:Otherwise|If (?:unset|not set|not configured)),? (?:read|load) (?:the (?:project-root file|built-in (?:file|template)) )?<fallback>\.$/i);
      expect(extra, key).toEqual([]);

      // A user-configured read need not name the built-in reference at all.
      const selector = new RegExp(`\\bgit\\.commitMessage\\.${key}\\b`);
      const configuredRoutes = clauses.filter(({ clause }) => selector.test(clause));
      expect(configuredRoutes, key).toEqual([
        { source: 'references/archive/git-handoff.md', clause: routes[0].clause },
        { source: `references/${name}.md`, clause: expect.stringMatching(/^(?:Use|Follow) this built-in (?:format|template) (?:when|if) `git\.commitMessage\.(?:archive|boundary|merge)` is (?:not configured|unset|not set)\.$/i) },
      ]);
    }
    // Inspect every explicit read in Archive-owned guidance, regardless of
    // how the target is described. Shared guidance also serves other stages.
    const reads = /\b(?:read|load|open|fetch|consult|inspect|preload|cat|retrieve|access)\b/i;
    const ownedReads = clauses.filter(({ source, clause }) =>
      (source === 'stage skill' || source.startsWith('references/archive/')) && reads.test(clause));
    const stageReads = [
      /^Before doing stage work, (?:load|read) the xirang-common skill\b/i,
      /^Keep the selected stage while (?:loading|reading) it; do not route back or (?:load|read) this stage again\.$/i,
      /^(?:Read|Load) this stage's additional guidance with `xirang config project --select stageRules\.archive --json`\.$/i,
      /^For workflow-managed writes, (?:read|load) the resolved file definition before its instruction and template, and MUST NOT copy definitions, config projections, or reasoning into artifacts\.$/i,
      /^Only (?:when|if) the user explicitly (?:requests abandonment|asks to abandon(?: the Change)?), (?:read|load) `\.xirang\/references\/archive\/abandon\.md`\.$/i,
      /^In a Git repository, (?:read|load) `\.apply-isolation\.json` before running the archive CLI and retain its validated `method`, `branchName`, `originalBranch`, `worktreePath`, and `sourceRoot` values\.$/i,
      /^Do not read coverage or guess from filenames; stop for clarification if ownership of a potentially related removal cannot be established\.$/i,
      /^(?:After|Once) the CLI (?:successfully )?completes a new delivery in a Git repository, (?:read|load) `\.xirang\/references\/archive\/git-handoff\.md`\.$/i,
      /^If an interrupted execution left local changes, inspect Git diff and the actual model and Change paths before any corrective action; protect unrelated edits\.$/i,
    ];
    const handoffSource = 'references/archive/git-handoff.md';
    expect(ownedReads).toEqual([
      ...stageReads.map(pattern => ({ source: 'stage skill', clause: expect.stringMatching(pattern) })),
      { source: handoffSource, clause: expect.stringMatching(/^(?:Read|Inspect) the archive CLI output\.$/i) },
      { source: handoffSource, clause: expect.stringMatching(/^If a baseline cannot be read, stop Git handoff\.$/i) },
      ...['boundary', 'archive', 'merge'].map(key => ({ source: handoffSource, clause: routeByKey.get(key) })),
    ]);
    // Common can legitimately direct reads for other purposes, but not read
    // commit-message templates on Archive's behalf.
    const sharedTemplateReads = clauses.filter(({ source, clause }) =>
      source !== 'stage skill' && !source.startsWith('references/archive/') && reads.test(clause) &&
      /\bgit\.commitMessage\.(?:archive|boundary|merge)\b|\b(?:commit[ -]message|(?:archive|boundary|merge|squash) (?:commit |summary )?message|(?:archive|boundary|merge|squash) (?:commit )?template)\b/i.test(clause));
    expect(sharedTemplateReads).toEqual([]);

    const archiveRoute = routeByKey.get('archive')!;
    const archiveReadAt = instructions.indexOf(archiveRoute);
    expect(archiveReadAt).toBeGreaterThanOrEqual(0);
    expect(instructions.slice(archiveReadAt + archiveRoute.length).trimStart()).toMatch(
      /^(?:Use|Apply) (?:that|the selected) template before (?:creating|making) the Xirang\/docs archive commit\b/i,
    );
    expect(instructions.indexOf('`git commit -F -`')).toBeGreaterThan(archiveReadAt);

    const boundaryRoute = routeByKey.get('boundary')!;
    const boundaryReadAt = instructions.indexOf(boundaryRoute);
    expect(boundaryReadAt).toBeGreaterThanOrEqual(0);
    expect(boundaryReadAt).toBeLessThan(archiveReadAt);
    expect(instructions.slice(boundaryReadAt + boundaryRoute.length).trimStart()).toMatch(
      /^(?:Use|Apply) (?:that|the selected) template to (?:build|prepare) the boundary commit message and (?:pass|supply) it to the empty commit command above\./i,
    );

    const mergeRoute = routeByKey.get('merge')!;
    const mergeReadAt = instructions.indexOf(mergeRoute);
    expect(mergeReadAt).toBeGreaterThanOrEqual(0);
    const mergeGate = instructions.slice(0, mergeReadAt).trimEnd().split(/(?<=\.)\s+/).at(-1);
    expect(mergeGate).toMatch(/^(?:If|When) a merge or squash commit message is (?:needed|required), (?:prepare|build) it from the configured or built-in merge template\.$/i);
    const mergePreparation = clauses.map(({ clause }) => clause).filter(clause =>
      /\b(?:merge or squash|merge\/squash|merge|squash) (?:commit )?message\b|\bmerge (?:message )?template\b/i.test(clause));
    expect(mergePreparation).toEqual([mergeGate]);
    expect(instructions.indexOf('`git merge --no-ff`')).toBeGreaterThan(mergeReadAt);
    expect(instructions).not.toContain('read `references/archive/commit-archive.md` before creating the Xirang/docs archive commit');
    expect(instructions).not.toContain('read `references/archive/commit-boundary.md`');
    expect(instructions).not.toContain('read `references/archive/commit-merge-summary.md` before creating a merge or squash commit message');
    expect(instructions).not.toContain('docs(<change-name>): Archive change artifacts');
    expect(instructions).not.toContain('<type>(<scope>): <English subject>');
    expect(instructions).not.toContain('## Why');
    expect(instructions).not.toContain('## Changes');
    expect(instructions).not.toContain('Implementation:');
    expect(archiveReference).toContain('git.commitMessage.archive');
    expect(archiveReference).toContain('docs(<change-name>): Archive change artifacts');
    expect(boundaryReference).toContain('git.commitMessage.boundary');
    expect(boundaryReference).toContain('<type>(<scope>): <English subject>');
    expect(boundaryReference).toContain('## Why');
    expect(boundaryReference).toContain('## Changes');
    expect(boundaryReference).toContain('Implementation:');
    expect(boundaryReference).toContain('git diff --name-only');
    expect(boundaryReference).toContain('archived goal-level intent in `tasks.md`');
    expect(boundaryReference).not.toContain('Files/Goal');
    expect(mergeReference).toContain('git.commitMessage.merge');
    expect(mergeReference).toContain('<type>(<scope>): <English subject>');
    expect(mergeReference).toMatch(/^\s*- (?:Do not generate this message|Skip message generation) for `ff-only` merges\.$/m);
  });

  it('generates codex and claude archive skill step sections from the template source', async () => {
    const codex = await generateArchiveSkill('codex');
    const claude = await generateArchiveSkill('claude');

    try {
      expect(normalizeSteps(codex.skill)).toBe(normalizeSteps(claude.skill));
      expect(normalizeSteps(codex.skill)).toBe(normalizeSteps(getArchiveChangeSkillTemplate().instructions));
    } finally {
      rmSync(codex.root, { recursive: true, force: true });
      rmSync(claude.root, { recursive: true, force: true });
    }
  });

  it('generates archive skill references from the template source', async () => {
    const codex = await generateArchiveSkill('codex');
    const claude = await generateArchiveSkill('claude');

    try {
      for (const [filePath, generatedPath] of [
        ['references/archive/commit-archive.md', '.xirang/references/archive/commit-archive.md'],
        ['references/archive/commit-boundary.md', '.xirang/references/archive/commit-boundary.md'],
        ['references/archive/commit-merge-summary.md', '.xirang/references/archive/commit-merge-summary.md'],
      ] as const) {
        const expected = '<!-- Generated by Xirang -->\n' + readReference(filePath);

        expect(readFileSync(join(codex.root, generatedPath), 'utf-8')).toBe(expected);
        expect(readFileSync(join(claude.root, generatedPath), 'utf-8')).toBe(expected);
      }
    } finally {
      rmSync(codex.root, { recursive: true, force: true });
      rmSync(claude.root, { recursive: true, force: true });
    }
  });
});
