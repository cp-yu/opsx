import { describe, expect, it } from 'vitest';

import {
  type SkillTemplateEntry,
  generateSkillContent,
  getInstallableSkillTemplates,
} from '../../src/core/shared/skill-generation.js';
import { runTransforms } from '../../src/core/templates/transforms/index.js';
import { ToolProfileRegistry } from '../../src/core/templates/tool-profile/index.js';

import { characterCount, MAX_REFERENCE_CHARACTERS, MAX_SKILL_CHARACTERS } from '../helpers/guidance-length.js';

const VARIANTS = [
  { label: 'default', toolId: undefined },
  ...ToolProfileRegistry.getToolsWithSkills().map(toolId => ({ label: toolId, toolId })),
] as const;

interface SkillFile {
  dirName: string;
  variant: string;
  filePath: string;
  content: string;
  limit: number;
}

function collectSkillFiles(): SkillFile[] {
  const templates = getInstallableSkillTemplates();
  return VARIANTS.flatMap(({ label, toolId }) =>
    templates.flatMap(({ dirName, template, workflowId }: SkillTemplateEntry) => [
      {
        dirName,
        variant: label,
        filePath: 'SKILL.md',
        content: generateSkillContent(template, 'TEST', toolId ? (instructions) =>
          runTransforms(instructions, { toolId, workflowId, artifactType: 'skill' }) : undefined),
        limit: MAX_SKILL_CHARACTERS,
      },
      ...(template.referenceFiles ?? []).map((referenceFile) => ({
        dirName,
        variant: label,
        filePath: referenceFile.path,
        content: referenceFile.content,
        limit: MAX_REFERENCE_CHARACTERS,
      })),
    ])
  );
}

function formatOverLimitReport(files: SkillFile[]): string | undefined {
  const overLimit = files
    .map(({ content, ...file }) => ({ ...file, characters: characterCount(content) }))
    .filter(({ characters, limit }) => characters > limit);
  if (overLimit.length === 0) {
    return undefined;
  }

  const byFile = new Map<string, Map<string, { characters: number; limit: number; variants: string[] }>>();
  for (const { dirName, variant, filePath, characters, limit } of overLimit) {
    const key = `${dirName}/${filePath}`;
    const byLength = byFile.get(key) ?? new Map<string, { characters: number; limit: number; variants: string[] }>();
    const lengthKey = `${characters}:${limit}`;
    const existing = byLength.get(lengthKey) ?? { characters, limit, variants: [] };
    byLength.set(lengthKey, { ...existing, variants: [...existing.variants, variant] });
    byFile.set(key, byLength);
  }

  const rows = [...byFile.entries()]
    .flatMap(([fileName, byLength]) =>
      [...byLength.values()].map(({ characters, limit, variants }) => ({
        fileName,
        characters,
        limit,
        variants,
      }))
    )
    .sort((left, right) => right.characters - left.characters || left.fileName.localeCompare(right.fileName))
    .map(
      ({ fileName, characters, limit, variants }) =>
        `• ${fileName} (${variants.join(', ')}): ${characters} characters (+${characters - limit}, limit ${limit})`
    );

  return [
    `${overLimit.length} skill template file variant(s) exceed configured character limits.`,
    '',
    ...rows,
  ].join('\n');
}

describe('skill template length validation', () => {
  it('keeps every generated skill file within the character limit', () => {
    const report = formatOverLimitReport(collectSkillFiles());

    if (report) {
      throw new Error(report);
    }
  });

  const skill = (variant: string, content: string, dirName = 'xirang-explore'): SkillFile => ({
    dirName, variant, filePath: 'SKILL.md', content, limit: MAX_SKILL_CHARACTERS,
  });
  const reference = (content: string): SkillFile => ({
    dirName: 'xirang-explore', variant: 'default', filePath: 'references/example.md', content,
    limit: MAX_REFERENCE_CHARACTERS,
  });

  it('counts Unicode code points per file and rejects even a single overlong line', () => {
    const skillAtLimit = '🐛'.repeat(20_000);
    const referenceAtLimit = '文'.repeat(MAX_REFERENCE_CHARACTERS);
    expect(formatOverLimitReport([skill('default', skillAtLimit), reference(referenceAtLimit)])).toBeUndefined();

    const report = formatOverLimitReport([skill('default', skillAtLimit), reference(referenceAtLimit + '🐛')]);
    expect(report).not.toContain('SKILL.md');
    expect(report).toContain('references/example.md (default): 12501 characters (+1, limit 12500)');

    const tooLongSkill = formatOverLimitReport([skill('default', skillAtLimit + '🐛')]);
    expect(tooLongSkill).toContain('SKILL.md (default): 20001 characters (+1, limit 20000)');
  });

  it('groups only identical lengths of the same file and reports the longest first', () => {
    const files = ['default', 'claude', 'codex'].flatMap(variant => [
      skill(variant, 'x'.repeat(MAX_SKILL_CHARACTERS + 41)),
      skill(variant, 'x'.repeat(MAX_SKILL_CHARACTERS + (variant === 'default' ? 80 : 104)), 'xirang-propose'),
    ]);
    expect(formatOverLimitReport(files)?.split('\n')).toEqual([
      '6 skill template file variant(s) exceed configured character limits.',
      '',
      `• xirang-propose/SKILL.md (claude, codex): ${MAX_SKILL_CHARACTERS + 104} characters (+104, limit ${MAX_SKILL_CHARACTERS})`,
      `• xirang-propose/SKILL.md (default): ${MAX_SKILL_CHARACTERS + 80} characters (+80, limit ${MAX_SKILL_CHARACTERS})`,
      `• xirang-explore/SKILL.md (default, claude, codex): ${MAX_SKILL_CHARACTERS + 41} characters (+41, limit ${MAX_SKILL_CHARACTERS})`,
    ]);
  });
});
