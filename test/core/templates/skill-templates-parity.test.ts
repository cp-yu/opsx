import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  type SkillTemplate,
  getApplyChangeSkillTemplate,
  getArchiveChangeSkillTemplate,
  getExploreSkillTemplate,
  getFeedbackSkillTemplate,
  getXirangProposeSkillTemplate,
  getBuildSkillTemplate,
  getSnackSkillTemplate,
} from '../../../src/core/templates/skill-templates.js';
import { generateSkillContent } from '../../../src/core/shared/skill-generation.js';
import { runTransforms } from '../../../src/core/templates/transforms/index.js';

const EXPECTED_FUNCTION_HASHES: Record<string, string> = {
  getFeedbackSkillTemplate: 'a75ff723b3b24ba2c61aee4243d2db6cfc5ee71e3adc2309ab30e7ce1503fbca',
};

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`);

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('skill templates split parity', () => {
  it('preserves untouched template function payloads exactly', () => {
    const functionFactories: Record<string, () => unknown> = {
      getFeedbackSkillTemplate,
    };

    const actualHashes = Object.fromEntries(
      Object.entries(functionFactories).map(([name, fn]) => [name, hash(stableStringify(fn()))])
    );

    expect(actualHashes).toEqual(EXPECTED_FUNCTION_HASHES);
  });

  it('projects apply workflow stages and references from the canonical template', () => {
    const template = getApplyChangeSkillTemplate();
    const rendered = generateSkillContent(template, 'PARITY-BASELINE');

    expect(rendered).toContain('name: "xirang-apply-change"');
    expect(rendered).toContain('## Flow Outline');
    expect(rendered).toContain('## Implementation Discipline');
    expect(rendered).toContain('Implementation loop');
    expect(rendered).toContain('Step 3: Review');
    expect(rendered).toContain('Step 4: Optimization');
    expect(rendered).toContain('Step 5: Seal');
    expect(rendered).toContain('## Apply Step 1: Preparation');
    expect(rendered).toContain('.xirang/references/quality/review.md');
    expect(template.referenceFiles).toHaveLength(14);
    expect(template.referenceFiles?.map((file) => file.path)).toEqual(expect.arrayContaining([
      'references/apply/isolation-branch.md',
      'references/apply/isolation-worktree.md',
      'references/apply/isolation-current-branch.md',
      'references/apply/design-revision.md',
      'references/quality/recovery.md',
      'references/quality/cli.md',
      'references/quality/optimization-failure.md',
      'references/quality/review.md',
      'references/quality/optimization.md',
      'references/quality/seal.md',
      'references/apply/output.md',
      'references/apply/partial-review.md',
      'references/quality/review-findings.md',
      'references/quality/wording-clarification.md',
    ]));
  });

  it.each([
    ['build', 'xirang-build', getBuildSkillTemplate],
    ['explore', 'xirang-explore', getExploreSkillTemplate],
    ['propose', 'xirang-propose', getXirangProposeSkillTemplate],
    ['snack', 'xirang-snack', getSnackSkillTemplate],
  ] as const)('keeps the tracked Pi %s skill equal to the transformed source', (workflowId, dirName, template) => {
    const version = JSON.parse(readFileSync(path.resolve('package.json'), 'utf-8')).version as string;
    const rendered = generateSkillContent(template(), version, (instructions) =>
      runTransforms(instructions, { toolId: 'pi', workflowId, artifactType: 'skill' })
    );
    expect(readFileSync(path.resolve('.pi/skills', dirName, 'SKILL.md'), 'utf-8')).toBe(rendered);
  });

  it('renders every tracked workflow surface with canonical Semantic Model guidance', () => {
    const version = JSON.parse(readFileSync(path.resolve('package.json'), 'utf-8')).version as string;
    const skillFactories: Array<[string, () => SkillTemplate]> = [
      ['propose', getXirangProposeSkillTemplate],
      ['explore', getExploreSkillTemplate],
      ['apply', getApplyChangeSkillTemplate],
      ['archive', getArchiveChangeSkillTemplate],
      ['build', getBuildSkillTemplate],
      ['snack', getSnackSkillTemplate],
    ];

    for (const [workflowId, createTemplate] of skillFactories) {
      const rendered = generateSkillContent(createTemplate(), version, (instructions) =>
        runTransforms(instructions, { toolId: 'pi', workflowId, artifactType: 'skill' })
      );
      expect(rendered).toContain('xirang-common');
      expect(rendered).toContain(`config project --select stageRules.${workflowId} --json`);
      const stageQueries = [...rendered.matchAll(/--select stageRules\.([a-z]+)/g)].map(match => match[1]);
      expect(new Set(stageQueries)).toEqual(new Set([workflowId]));
      expect(rendered).not.toContain('capabilityId');
      expect(rendered).not.toContain('metadata.specs');
      expect(rendered).not.toContain('capabilities: []');
      expect(rendered).not.toContain('opsx-delta');
      expect(rendered).not.toMatch(/element-declaration[^\n]*summary|Declaration summary/i);
    }
  });

});
