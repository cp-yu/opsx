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
      const facts = value.match(/\b(?:branchTip|baseToHeadExit|headToBranchExit)\b/g) ?? [];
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

function checkoutEligibility(prompt: string) {
  const blocks = unified().use(remarkParse).parse(prompt).children;
  const expression = blocks.filter(block => block.type === 'code').find(block => block.value.includes('currentBranch'));
  if (!expression) throw new Error('Missing checkout eligibility expression');
  return new Script(expression.value);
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
    const eligibility = checkoutEligibility(instructions);
    const recorded = {
      reviewKind: 'partial', branchName: 'implementation', currentBranch: 'implementation',
      method: 'worktree', projectRoot: 'recorded-root', worktreePath: 'recorded-root',
      baseToHeadExit: 0, headToBranchExit: 0,
    };
    const detached = { ...recorded, currentBranch: null, projectRoot: 'review-root' };

    expect(eligibility.runInNewContext(recorded)).toBe(true);
    expect(eligibility.runInNewContext({ ...recorded, baseToHeadExit: 1 })).toBe(true);
    expect(eligibility.runInNewContext(detached)).toBe(true);
    expect(eligibility.runInNewContext({ ...recorded, currentBranch: 'other' })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, currentBranch: 'other' })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, baseToHeadExit: 1 })).toBe(false);
    expect(eligibility.runInNewContext({ ...detached, headToBranchExit: 1 })).toBe(false);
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
    const prompt = getReviewerSubagentTemplate().prompt;
    const commands = reviewerGitCommands(prompt);
    const eligibility = checkoutEligibility(prompt);
    const lookup = commands.get('branchTip');
    const fromBase = commands.get('baseToHeadExit');
    const toBranch = commands.get('headToBranchExit');
    expect(lookup).toBeDefined();
    expect(fromBase).toBeDefined();
    expect(toBranch).toBeDefined();

    const cwd = mkdtempSync(join(tmpdir(), 'xirang-reviewer-ref-'));
    const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
    const branchName = 'change/review';
    // The projected commands contain literal arguments and fixture placeholders only.
    const runGitCommand = (command: string, operands: Record<string, string>) => {
      const words = command.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
      const args = words.map(word => word
        .replace(/"([^"]*)"|'([^']*)'/g, (_, doubleQuoted, singleQuoted) => doubleQuoted ?? singleQuoted)
        .replace(/<\w+>/g, key => operands[key] ?? key));
      return spawnSync('git', args, { cwd, encoding: 'utf8' });
    };
    const resolveBranch = () => runGitCommand(lookup!, { '<branchName>': branchName });
    const checkDetached = (baseCommit: string, branchTip: string, exits: [number, number], eligible: boolean) => {
      const operands = { '<baseCommit>': baseCommit, '<branchTip>': branchTip, '<branchName>': branchName };
      const statuses = [fromBase!, toBranch!].map(command => runGitCommand(command, operands).status);
      expect(statuses).toEqual(exits);
      expect(eligibility.runInNewContext({
        reviewKind: 'partial', currentBranch: git('branch', '--show-current') || null, branchName,
        baseToHeadExit: statuses[0], headToBranchExit: statuses[1],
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
      expect(resolveBranch().status).not.toBe(0);

      git('branch', branchName, parent);
      const behind = resolveBranch();
      expect(behind.status).toBe(0);
      expect(behind.stdout.trim()).toBe(parent);
      checkDetached(parent, behind.stdout.trim(), [0, 1], false);

      git('branch', '-f', branchName, 'HEAD');
      git('tag', '-f', branchName, parent);
      const atHead = resolveBranch();
      expect(atHead.status).toBe(0);
      const baseline = git('rev-parse', 'HEAD');
      expect(atHead.stdout.trim()).toBe(baseline);
      checkDetached(baseline, atHead.stdout.trim(), [0, 0], true);

      commit();
      git('branch', '-f', branchName, 'HEAD');
      const tip = resolveBranch().stdout.trim();
      git('checkout', '-q', '--detach', baseline);
      checkDetached(parent, tip, [0, 0], true);
      git('checkout', '-q', '--detach', parent);
      checkDetached(baseline, tip, [1, 0], false);
      commit('divergent review commit');
      checkDetached(baseline, tip, [1, 1], false);
      checkDetached('missing-base', tip, [128, 1], false);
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
