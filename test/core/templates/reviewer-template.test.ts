import { describe, expect, it } from 'vitest';
import { markdownCodeBlocks, markdownDecision } from '../../helpers/markdown-script.js';

import { generateSubagentContent } from '../../../src/core/shared/subagent-generation.js';
import { getReviewerSubagentTemplate } from '../../../src/core/templates/workflows/reviewer.js';
import { getApplyChangeSkillTemplate } from '../../../src/core/templates/workflows/apply-change.js';

describe('reviewer subagent template', () => {
  it('includes Xirang philosophy and shared semantic navigation context', () => {
    const prompt = getReviewerSubagentTemplate().prompt;

    expect(prompt).toContain('xirang-common');
    expect(prompt).toContain('model/context.md');
    expect(prompt).toContain('testing/test-quality.md');
    expect(prompt).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
    expect(prompt).toContain('semantic relationships');
  });

  it('routes diagnostic and retirement guidance only when the reviewed change needs it', () => {
    const prompt = getReviewerSubagentTemplate().prompt;
    expect(prompt).toMatch(/When diagnosing a failure or checking whether a fix merely masks its symptom, read `\.xirang\/references\/debugging\/diagnosis\.md`/);
    expect(prompt).toMatch(/When the Change or the submitted implementation removes a behavior or replaces an existing code path, read `\.xirang\/references\/implementation\/code-retirement\.md`/);
    expect(prompt).toContain('Do not modify project files');
    expect(prompt).toContain('When a case breaks, identify the mechanism');

    const reviewerRefs = getReviewerSubagentTemplate().referenceDependencies;
    const applyRefs = getApplyChangeSkillTemplate().referenceFiles;
    const sharedPaths = ['references/debugging/diagnosis.md', 'references/implementation/code-retirement.md'];
    expect(reviewerRefs?.map(file => file.path)).toEqual(sharedPaths);
    expect(reviewerRefs).toEqual(applyRefs?.filter(file => sharedPaths.includes(file.path)));
  });

  it('judges coverage by observable behavior evidence, not one test per Acceptance Case', () => {
    const prompt = getReviewerSubagentTemplate().prompt;

    expect(prompt).toContain('observable behavior');
    expect(prompt).toContain('One test may cover multiple cases');
    expect(prompt).toContain('weak test');
    expect(prompt).toContain('a WARNING in findings');
  });

  it.each(['claude', 'pi', 'opencode', 'codex'] as const)('preserves both QUESTION finding formats for %s', tool => {
    const prompt = generateSubagentContent(getReviewerSubagentTemplate(), tool, 'TEST');

    expect(prompt).toContain('QUESTION [<Element> / <Section>: <quoted wording>]');
    expect(prompt).toContain('QUESTION [design D<n>: <quoted wording>]');
  });

  it('excludes main-Agent clarification from Reviewer delegation and output', () => {
    const prompt = getReviewerSubagentTemplate().prompt;
    const eligible = markdownDecision(prompt, 'reviewer-checkout-eligibility').runInNewContext();
    expect(eligible('clarification', 'change', 'change', 'none')).toBe(false);
    expect(eligible('full-change', 'change', 'change', 'none')).toBe(true);
    const [schema] = markdownCodeBlocks(prompt, 'json').map(block => JSON.parse(block));
    expect(schema.properties.reviewKind.enum).toEqual(['full-change', 'incremental', 'supplemental']);
    expect(schema.additionalProperties).toBe(false);
    expect(schema.properties).not.toHaveProperty('basedOn');
  });

  it('uses checkout-derived review kind and rejects stale delegation metadata', () => {
    const prompt = getReviewerSubagentTemplate().prompt;

    expect(prompt).toContain('The main Agent supplies changeName, absolute projectRoot and reviewKind');
    expect(prompt).toContain('Derive changeDir from projectRoot and changeName');
    expect(prompt).toContain('does not match projectRoot, report a delegation error and return no Review opinion');
    expect(prompt).toContain('Derive the target commit from checkout HEAD');
    expect(prompt).toContain('Capture HEAD before assessment and verify it is unchanged');
    expect(prompt).not.toContain('reviewId');
    expect(prompt).toContain('do not accept or infer a caller-supplied target commit');
    expect(prompt).not.toContain('defect-repair');
  });

  it('provides read-only responsibility without tool-level denial', () => {
    const template = getReviewerSubagentTemplate();
    expect(template.name).toBe('xirang-reviewer');
    expect(template.tools).toBeUndefined();
    expect(template.disallowedTools).toBeUndefined();
    expect(template.mode).toBe('workspace-write');
    expect(template.prompt).toContain('Do not modify project files');
    expect(generateSubagentContent(template, 'claude', 'TEST')).not.toContain('tools:');
    expect(generateSubagentContent(template, 'pi', 'TEST')).not.toContain('tools:');
    expect(generateSubagentContent(template, 'opencode', 'TEST')).toContain('edit: allow');
    expect(generateSubagentContent(template, 'codex', 'TEST')).toContain('sandbox_mode = "workspace-write"');
  });

  it('requires all Delta partitions before concluding there is no semantic change', () => {
    const prompt = getReviewerSubagentTemplate().prompt;

    expect(prompt).toContain('every Semantic Delta unit under changeDir/{metamodel,elements,relationships,views}/');
    expect(prompt).toContain('Only when all four partitions are empty may you conclude the Change has no semantic Delta');
    expect(prompt).toContain('a partition you did not read is not empty');
    expect(prompt).not.toContain('xirangAlignment');
    expect(prompt).toContain('Do not repeat deterministic Propose/CLI structural validation such as hierarchy-cycle checks.');
  });

  it('uses the immutable apply baseline and committed HEAD as evidence', () => {
    const prompt = getReviewerSubagentTemplate().prompt;

    expect(prompt).toContain('baseCommit');
    expect(prompt).toContain('git diff <baseCommit> HEAD --name-only');
    expect(prompt).toContain('git status --short');
    expect(prompt).toContain('Do not read uncommitted worktree contents as implementation evidence');
    expect(prompt).not.toContain('git diff <originalBranch>...HEAD');
  });
});
