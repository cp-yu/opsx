import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Script } from 'node:vm';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { describe, expect, it } from 'vitest';

import { generateSubagentContent } from '../../src/core/shared/subagent-generation.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

function reviewerGitCommands(prompt: string) {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(prompt);
  type Node = (typeof tree.children)[number];
  const commands = new Map<string, string>();
  // Bind each pair in the smallest Markdown group containing both, regardless of their order.
  function readBinding(node: Node): { facts: string[]; args: string[] } {
    if ('value' in node) {
      const value = node.value.trim();
      if (value.startsWith('git ')) return { facts: [], args: [value.slice(4)] };
      const facts = value.match(/\b(?:branchTip|baseIsAncestorOfHead|headIsAncestorOfBranch)\b/g) ?? [];
      return { facts, args: [] };
    }
    const children = 'children' in node ? node.children.map(readBinding) : [];
    const facts = [...new Set(children.flatMap(child => child.facts))];
    const args = children.flatMap(child => child.args);
    if (facts.length === 1 && args.length === 1) {
      expect(commands.has(facts[0])).toBe(false);
      commands.set(facts[0], args[0]);
      return { facts: [], args: [] };
    }
    return { facts, args };
  }
  tree.children.forEach(readBinding);
  return commands;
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
    expect(instructions).toContain('Accept only reviewKind=full-change, incremental, supplemental or partial');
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
    const schema = instructions.match(/```json\n([^]*?)\n```/)?.[1];

    expect(schema).toBeDefined();
    const parsedSchema = JSON.parse(schema!);
    expect(parsedSchema.required).toEqual(['reviewKind', 'commit', 'result', 'summary', 'findings']);
    expect(parsedSchema.properties.reviewKind.enum).toEqual(['full-change', 'incremental', 'supplemental']);
    expect(parsedSchema.properties).not.toHaveProperty('reviewId');
    expect(parsedSchema.properties).not.toHaveProperty('scope');
    expect(instructions).toContain('must not be persisted as FAIL');
  });

  it('admits the recorded checkout and limits the detached exception to partial reviews with valid ancestry', () => {
    const instructions = getReviewerSubagentTemplate().prompt;
    const blocks = unified().use(remarkParse).parse(instructions).children;
    const expression = blocks.filter(block => block.type === 'code').find(block => block.value.includes('currentBranch'));
    if (!expression) throw new Error('Missing checkout eligibility expression');
    const eligibility = new Script(expression.value);
    const recorded = {
      reviewKind: 'partial', branchName: 'implementation', currentBranch: 'implementation',
      method: 'worktree', projectRoot: 'recorded-root', worktreePath: 'recorded-root',
      baseIsAncestorOfHead: true, headIsAncestorOfBranch: true,
    };
    const detached = { ...recorded, currentBranch: null, projectRoot: 'review-root' };

    expect(eligibility.runInNewContext(recorded)).toBe(true);
    expect(eligibility.runInNewContext({ ...recorded, baseIsAncestorOfHead: false })).toBe(true);
    expect(eligibility.runInNewContext(detached)).toBe(true);
    expect(eligibility.runInNewContext({ ...recorded, currentBranch: 'other' })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, currentBranch: 'other' })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, baseIsAncestorOfHead: false })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, headIsAncestorOfBranch: false })).toBe(false);
    expect(eligibility.runInNewContext({ ...recorded, projectRoot: 'other-root' })).toBe(false);
    for (const method of ['branch', 'none']) {
      expect(eligibility.runInNewContext({ ...recorded, method, worktreePath: undefined })).toBe(true);
    }
    for (const reviewKind of ['full-change', 'incremental', 'supplemental']) {
      expect(eligibility.runInNewContext({ ...recorded, reviewKind })).toBe(true);
      expect(eligibility.runInNewContext({ ...detached, reviewKind })).toBe(false);
    }
    expect(instructions).toContain('If the condition is false or a required fact cannot be verified, report a delegation error and return no Review opinion');
  });

  it('checks both detached HEAD ancestry bounds using the recorded local branch', () => {
    const commands = reviewerGitCommands(getReviewerSubagentTemplate().prompt);
    const lookup = commands.get('branchTip');
    const fromBase = commands.get('baseIsAncestorOfHead');
    const toBranch = commands.get('headIsAncestorOfBranch');
    expect(lookup).toBeDefined();
    expect(fromBase).toBeDefined();
    expect(toBranch).toBeDefined();

    const cwd = mkdtempSync(join(tmpdir(), 'xirang-reviewer-ref-'));
    const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const branchName = 'change/review';
    const resolveBranch = () => {
      const args = lookup!.replace('<branchName>', branchName).split(' ');
      return spawnSync('git', args, { cwd, encoding: 'utf8' });
    };
    const ancestryResults = (baseCommit: string, branchTip: string) => {
      const operands: Record<string, string> = { '<baseCommit>': baseCommit, '<branchTip>': branchTip, '<branchName>': branchName };
      return [fromBase!, toBranch!].map(command => {
        const args = command.split(/\s+/).map(arg => operands[arg] ?? arg);
        return spawnSync('git', args, { cwd }).status;
      });
    };
    try {
      git('init', '-q', '-b', 'fixture');
      git('config', 'user.name', 'fixture');
      git('config', 'user.email', 'fixture@example.invalid');
      git('config', 'commit.gpgSign', 'false');
      git('config', 'tag.gpgSign', 'false');
      const commit = () => git('commit', '--allow-empty', '-qm', 'fixture');
      commit();
      const parent = git('rev-parse', 'HEAD');
      git('checkout', '-q', '--detach');
      commit();
      git('tag', branchName, 'HEAD');
      expect(resolveBranch().status).not.toBe(0);

      git('branch', branchName, parent);
      const behind = resolveBranch();
      expect(behind.status).toBe(0);
      expect(behind.stdout.trim()).toBe(parent);
      expect(ancestryResults(parent, behind.stdout.trim())).toEqual([0, 1]);

      git('branch', '-f', branchName, 'HEAD');
      git('tag', '-f', branchName, parent);
      const atHead = resolveBranch();
      expect(atHead.status).toBe(0);
      const baseline = git('rev-parse', 'HEAD');
      expect(atHead.stdout.trim()).toBe(baseline);
      expect(ancestryResults(baseline, atHead.stdout.trim())).toEqual([0, 0]);

      commit();
      git('branch', '-f', branchName, 'HEAD');
      const tip = resolveBranch().stdout.trim();
      git('checkout', '-q', '--detach', baseline);
      expect(ancestryResults(parent, tip)).toEqual([0, 0]);
      git('checkout', '-q', '--detach', parent);
      expect(ancestryResults(baseline, tip)).toEqual([1, 0]);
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
