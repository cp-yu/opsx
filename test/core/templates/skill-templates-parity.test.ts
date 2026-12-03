import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  type SkillTemplate,
  getApplyChangeSkillTemplate,
  getArchiveChangeSkillTemplate,
  getExploreSkillTemplate,
  getXirangProposeSkillTemplate,
  getBuildSkillTemplate,
  getSnackSkillTemplate,
} from '../../../src/core/templates/skill-templates.js';
import { generateSkillContent } from '../../../src/core/shared/skill-generation.js';
import { runTransforms } from '../../../src/core/templates/transforms/index.js';
import { ArtifactSyncEngine, collectSharedReferenceFiles } from '../../../src/core/templates/sync-engine.js';
import { generateSubagentContent } from '../../../src/core/shared/subagent-generation.js';
import { getReviewerSubagentTemplate } from '../../../src/core/templates/workflows/reviewer.js';

describe('skill templates split parity', () => {
  it('projects apply workflow stages and references from the canonical template', () => {
    const template = getApplyChangeSkillTemplate();
    const rendered = generateSkillContent(template, 'PARITY-BASELINE');

    expect(rendered).toContain('name: "xirang-apply-change"');
    expect(rendered).toContain('## Flow Outline');
    expect(rendered).toContain('.xirang/references/apply/implementation.md');
    expect(rendered).toContain('Implementation loop');
    expect(rendered).toContain('Step 3: Review');
    expect(rendered).toContain('Step 4: Optimization');
    expect(rendered).toContain('Step 5: Seal');
    expect(rendered).toContain('## Apply Step 1: Preparation');
    expect(rendered).toContain('.xirang/references/quality/review.md');
    expect(template.referenceFiles).toHaveLength(18);
    expect(template.referenceFiles?.map((file) => file.path)).toEqual(expect.arrayContaining([
      'references/debugging/diagnosis.md',
      'references/implementation/code-retirement.md',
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
      'references/apply/implementation.md',
      'references/apply/repeated-failure.md',
      'references/quality/review-findings.md',
      'references/quality/wording-clarification.md',
    ]));
  });

  it.each([
    ['apply', 'xirang-apply-change', getApplyChangeSkillTemplate],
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

  it('keeps tracked Apply references equal to a fresh projection', async () => {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'xirang-apply-parity-'));
    try {
      const references = collectSharedReferenceFiles([{ template: getApplyChangeSkillTemplate(), workflowId: 'apply' }]);
      await ArtifactSyncEngine.syncProjectReferences(projectPath, references);
      for (const { fileName } of references) {
        const relativePath = path.join('.xirang', 'references', fileName);
        expect(await readFile(relativePath, 'utf8'), relativePath)
          .toBe(await readFile(path.join(projectPath, relativePath), 'utf8'));
      }
    } finally {
      await rm(projectPath, { recursive: true, force: true });
    }
  });

  it('keeps the tracked Pi Reviewer and its shared references equal to a fresh projection', async () => {
    const projectPath = await mkdtemp(path.join(tmpdir(), 'xirang-guidance-parity-'));
    try {
      const version = JSON.parse(readFileSync(path.resolve('package.json'), 'utf-8')).version as string;
      const reviewer = getReviewerSubagentTemplate();
      expect(await readFile('.pi/agents/xirang-reviewer.md', 'utf-8')).toBe(generateSubagentContent(reviewer, 'pi', version));
      const references = collectSharedReferenceFiles([{ template: reviewer, workflowId: reviewer.name }]);
      expect(references.map(reference => reference.fileName)).toEqual(['debugging/diagnosis.md', 'implementation/code-retirement.md']);
      await ArtifactSyncEngine.syncProjectReferences(projectPath, references);
      for (const { fileName } of references) {
        const relativePath = path.join('.xirang', 'references', fileName);
        const projected = await readFile(path.join(projectPath, relativePath), 'utf-8');
        expect(await readFile(relativePath, 'utf-8'), relativePath).toBe(projected);
      }
    } finally {
      await rm(projectPath, { recursive: true, force: true });
    }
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
