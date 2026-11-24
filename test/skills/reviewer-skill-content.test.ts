import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { markdownCodeBlocks, markdownDecision } from '../helpers/markdown-script.js';
import { describe, expect, it } from 'vitest';

import { generateSubagentContent } from '../../src/core/shared/subagent-generation.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

interface Checkout {
  reviewKind: string | undefined;
  currentBranch: string | null;
  branchName: string;
  method?: string;
  projectRoot?: string;
  worktreePath?: string;
  baseCommit: string;
  git: (...args: string[]) => { status: number | null; stdout: string };
}

function checkoutEligibility(prompt: string) {
  const evaluate = markdownDecision(prompt, 'reviewer-checkout-eligibility').runInNewContext();
  return ({ reviewKind, currentBranch, branchName, method, projectRoot, worktreePath, baseCommit, git }: Checkout): boolean =>
    evaluate(reviewKind, currentBranch, branchName, method, projectRoot, worktreePath, baseCommit, git);
}

function normalizePrompt(content: string): string {
  return content.slice(content.indexOf('## Role')).replace(/\n"""\s*$/, '').replace(/\s+/g, ' ').trim();
}

describe('xirang reviewer skill content', () => {
  it('validates the delegation and binds the opinion to an unchanged checkout HEAD', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).not.toContain('Pi callers must run this Reviewer in the background');
    expect(instructions).toContain('Validate changeName, absolute projectRoot, the derived changeDir, reviewKind and the required isolation metadata');
    expect(instructions).toContain('Read baseCommit from changeDir/.apply-isolation.json and verify it resolves');
    expect(instructions).toContain('Derive the target commit from checkout HEAD');
    expect(instructions).toContain('Capture HEAD before assessment and verify it is unchanged before returning');
    expect(instructions).toContain('delegation error');
    expect(instructions).toContain('return no Review opinion');
  });

  it('uses diffs for navigation and committed HEAD contents as evidence', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).toContain('git diff <baseCommit> HEAD --name-only');
    expect(instructions).toContain('git status --short');
    expect(instructions).toContain('Do not read uncommitted worktree contents as implementation evidence');
    expect(instructions).toContain('final committed file paths and line ranges');
    expect(instructions).not.toContain('git diff <originalBranch>...HEAD');
    expect(instructions).not.toContain('git log -5 --oneline');
  });

  it('distinguishes all review kinds and limits judgments to assigned dimensions', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).toContain('Full-change Review assesses the entire Change');
    expect(instructions).toContain('Incremental Review assesses the assigned cumulative post-Opt changes');
    expect(instructions).toContain('Supplemental Review assesses the repair of a pre-existing Change defect');
    expect(instructions).toContain('it is advisory and is never recorded in Quality');
    expect(instructions).toContain('Review only the assigned quality dimensions');
    expect(instructions).toContain('do not claim unassigned dimensions were reviewed');
  });

  it('audits every guarantee and labels recurring findings', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).toContain('`Recurs: <earlier commit>`');
    expect(instructions).not.toContain('identify other affected paths');
  });
  it('uses the strict v4 opinion schema and does not persist delegation errors as FAIL', () => {
    const instructions = getReviewerSubagentTemplate().prompt;
    const parsedSchema = markdownCodeBlocks(instructions, 'json').map(value => JSON.parse(value))
      .find(schema => Array.isArray(schema.properties.reviewKind.enum));
    expect(parsedSchema).toBeDefined();
    expect(parsedSchema.required).toEqual(['reviewKind', 'commit', 'result', 'summary', 'findings']);
    expect(new Set(parsedSchema.properties.reviewKind.enum)).toEqual(new Set(['full-change', 'incremental', 'supplemental']));
    expect(parsedSchema.properties).not.toHaveProperty('reviewId');
    expect(parsedSchema.properties).not.toHaveProperty('scope');
    expect(instructions).toContain('must not be persisted as FAIL');
  });

  it('admits the recorded checkout and limits the detached exception to partial reviews with valid ancestry', () => {
    const instructions = getReviewerSubagentTemplate().prompt;
    const eligibility = checkoutEligibility(instructions);
    const recorded = {
      reviewKind: 'partial', branchName: 'implementation', currentBranch: 'implementation',
      method: 'worktree', projectRoot: 'recorded-root', worktreePath: 'recorded-root',
      baseCommit: 'base', git: () => ({ status: 0, stdout: 'resolved' }),
    };
    const detached = { ...recorded, currentBranch: null, projectRoot: 'review-root' };

    for (const reviewKind of ['unknown', '', undefined]) {
      expect(eligibility({ ...recorded, reviewKind })).toBe(false);
      expect(eligibility({ ...detached, reviewKind })).toBe(false);
    }
    expect(eligibility(recorded)).toBe(true);
    expect(eligibility({ ...recorded, git: () => { throw new Error('unexpected Git lookup'); } })).toBe(true);
    expect(eligibility(detached)).toBe(true);
    expect(eligibility({ ...recorded, currentBranch: 'other' })).toBe(false);
    expect(eligibility({ ...detached, currentBranch: 'other' })).toBe(false);
    expect(eligibility({ ...recorded, projectRoot: 'other-root' })).toBe(false);
    for (const method of ['branch', 'none']) {
      expect(eligibility({ ...recorded, method, worktreePath: undefined })).toBe(true);
    }
    for (const reviewKind of ['full-change', 'incremental', 'supplemental']) {
      expect(eligibility({ ...recorded, reviewKind })).toBe(true);
      expect(eligibility({ ...detached, reviewKind })).toBe(false);
    }
    expect(instructions).toContain('If the condition is false or a required fact cannot be verified, report a delegation error and return no Review opinion');
  });

  it('checks both detached HEAD ancestry bounds using the recorded local branch', () => {
    const prompt = getReviewerSubagentTemplate().prompt;
    const eligibility = checkoutEligibility(prompt);
    const cwd = mkdtempSync(join(tmpdir(), 'xirang-reviewer-ref-'));
    const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const branchName = 'change/review';
    const checkDetached = (baseCommit: string, eligible: boolean) => {
      expect(eligibility({
        reviewKind: 'partial', currentBranch: git('branch', '--show-current') || null, branchName, baseCommit,
        git: (...args: string[]) => spawnSync('git', args, { cwd, encoding: 'utf8' }),
      })).toBe(eligible);
    };
    try {
      git('init', '-q', '-b', 'fixture');
      git('config', 'user.name', 'fixture');
      git('config', 'user.email', 'fixture@example.invalid');
      git('config', 'commit.gpgSign', 'false');
      git('config', 'tag.gpgSign', 'false');
      const commit = (message = 'fixture') => git('commit', '--allow-empty', '-qm', message);
      commit();
      const parent = git('rev-parse', 'HEAD');
      git('checkout', '-q', '--detach');
      commit();
      git('tag', branchName, 'HEAD');
      checkDetached(parent, false);
      git('branch', branchName, parent);
      checkDetached(parent, false);
      git('branch', '-f', branchName, 'HEAD');
      git('tag', '-f', branchName, parent);
      const baseline = git('rev-parse', 'HEAD');
      checkDetached(baseline, true);
      commit();
      git('branch', '-f', branchName, 'HEAD');
      git('checkout', '-q', '--detach', baseline);
      checkDetached(parent, true);
      git('checkout', '-q', '--detach', parent);
      checkDetached(baseline, false);
      commit('divergent review commit');
      checkDetached(baseline, false);
      checkDetached('missing-base', false);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });

  it('keeps generated Codex and Claude Reviewer prompt bodies equivalent', () => {
    const template = getReviewerSubagentTemplate();
    const codex = generateSubagentContent(template, 'codex', 'test');
    const claude = generateSubagentContent(template, 'claude', 'test');

    expect(normalizePrompt(codex)).toBe(normalizePrompt(claude));
    expect(normalizePrompt(codex)).toBe(normalizePrompt(template.prompt));
  });
});
