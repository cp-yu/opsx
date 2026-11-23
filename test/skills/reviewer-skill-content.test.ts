import { describe, expect, it } from 'vitest';

import { generateSubagentContent } from '../../src/core/shared/subagent-generation.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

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

    expect(instructions).toContain('git diff <baseCommit>...HEAD --name-only');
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
    expect(instructions).toContain('the main Agent also supplies the goals to review');
    expect(instructions).toContain('it is advisory and is never recorded in Quality');
    expect(instructions).toContain('On Windows, a partial detached checkout uses its native absolute path as projectRoot');
    expect(instructions).toContain('Review only the assigned quality dimensions');
    expect(instructions).toContain('do not claim unassigned dimensions were reviewed');
  });

  it('audits every guarantee and labels recurring findings', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).toContain('Apply the guarantee check to every guarantee in the assigned scope');
    expect(instructions).toContain('report every broken or unverified case you find');
    expect(instructions).toContain('Begin each finding with its severity and the guarantee it concerns');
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
    expect(instructions).toContain('the Quality schema above covers only CLI-recorded review kinds');
    expect(instructions).toContain('"reviewKind":{"type":"string","const":"partial"}');
    expect(instructions).toContain('do not submit it to the Quality CLI');
    expect(instructions).toContain('must not be persisted as FAIL');
  });

  it('defines a valid advisory schema for partial opinions without changing Quality CLI kinds', () => {
    const instructions = getReviewerSubagentTemplate().prompt;

    expect(instructions).toContain('the Quality schema above covers only CLI-recorded review kinds');
    expect(instructions).toContain('"reviewKind":{"type":"string","const":"partial"}');
    expect(instructions).toContain('do not submit it to the Quality CLI');
  });

  it('requires valid ancestry for partial detached checkouts and fails closed', () => {
    const instructions = getReviewerSubagentTemplate().prompt;
    const partialInput = instructions.slice(instructions.indexOf('For a partial assignment'));

    expect(partialInput).toContain('HEAD descends from baseCommit');
    expect(partialInput).toContain('is an ancestor of the recorded branchName');
    expect(partialInput).toContain('If either ancestry condition fails, report a delegation error and return no Review opinion.');
  });

  it('keeps generated Codex and Claude Reviewer prompt bodies equivalent', () => {
    const template = getReviewerSubagentTemplate();
    const codex = generateSubagentContent(template, 'codex', 'test');
    const claude = generateSubagentContent(template, 'claude', 'test');

    expect(normalizePrompt(codex)).toBe(normalizePrompt(claude));
    expect(normalizePrompt(codex)).toBe(normalizePrompt(template.prompt));
  });
});
