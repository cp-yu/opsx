import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { generateSubagentContent } from '../../src/core/shared/subagent-generation.js';
import { getOptimizerSubagentTemplate } from '../../src/core/templates/workflows/optimizer.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

describe('generated internal agent semantic context', () => {
  it('preserves the shared Xirang Semantic Model context in generated artifacts', () => {
    for (const template of [
      getReviewerSubagentTemplate(),
      getOptimizerSubagentTemplate(),
    ]) {
      expect(generateSubagentContent(template, 'claude', 'TEST')).toContain('model/context.md');
    }
  });

  it('loads the resolved decomposition path in checked-in structural workflow skills', () => {
    for (const file of [
      '.pi/skills/xirang-build/SKILL.md',
      '.pi/skills/xirang-explore/SKILL.md',
      '.pi/skills/xirang-propose/SKILL.md',
      '.pi/skills/xirang-snack/SKILL.md',
    ]) {
      const content = readFileSync(path.resolve(file), 'utf8');
      const decompositionEntry = 'read the normalized `decomposition` path from its output';

      expect(content, file).toContain(decompositionEntry);
      expect(content, file).not.toContain('xirang-decomposition-use.md');
      expect(content, file).toContain('decomposition');
    }
  });

  it('keeps project-specific decomposition subordinate to workflow decision and authorization rules', () => {
    const guidance = readFileSync(path.resolve('.pi/skills/xirang-project-decomposition/SKILL.md'), 'utf8');

    expect(guidance).toContain('遵循当前 workflow 的决策与授权规则');
  });

  it('keeps checked-in Pi skills and agents on the canonical vocabulary', () => {
    const generatedFiles = [
      '.pi/skills/xirang-apply-change/SKILL.md',
      '.pi/skills/xirang-archive-change/SKILL.md',
      '.pi/skills/xirang-build/SKILL.md',
      '.pi/skills/xirang-explore/SKILL.md',
      '.pi/skills/xirang-propose/SKILL.md',
      '.pi/skills/xirang-snack/SKILL.md',
      '.pi/agents/xirang-optimizer.md',
      '.pi/agents/xirang-reviewer.md',
    ];
    const combined = generatedFiles
      .map((file) => readFileSync(path.resolve(file), 'utf8'))
      .join('\\n');

    expect(combined).toContain('xirang-common');
    for (const retired of [
      'capabilityId',
      'metadata.specs',
      '`capabilities` string array',
      'canonical capability ID',
      'domain_name.capability_name',
      'change-local specs metadata',
      'Declaration summary',
      '`element-declaration` | `identity`, `kind`, `parent`, `title`, `summary`',
    ]) {
      expect(combined).not.toContain(retired);
    }
  });
});
