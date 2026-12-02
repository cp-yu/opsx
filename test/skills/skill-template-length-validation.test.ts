import { describe, expect, it } from 'vitest';

import {
  type SkillTemplateEntry,
  generateSkillContent,
  getInstallableSkillTemplates,
} from '../../src/core/shared/skill-generation.js';
import { runTransforms } from '../../src/core/templates/transforms/index.js';

import { characterCount, MAX_REFERENCE_CHARACTERS, MAX_SKILL_CHARACTERS } from '../helpers/guidance-length.js';

const VARIANTS = [
  { label: 'default', toolId: undefined },
  { label: 'claude', toolId: 'claude' },
  { label: 'codex', toolId: 'codex' },
] as const;

interface SkillFile {
  dirName: string;
  variant: string;
  filePath: string;
  content: string;
  limit: number;
}

function collectSkillFiles(): SkillFile[] {
  return VARIANTS.flatMap(({ label, toolId }) =>
    getInstallableSkillTemplates().flatMap(({ dirName, template, workflowId }: SkillTemplateEntry) => [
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
    const skillAtLimit = '🐛'.repeat(MAX_SKILL_CHARACTERS);
    const referenceAtLimit = '文'.repeat(MAX_REFERENCE_CHARACTERS);
    expect(formatOverLimitReport([skill('default', skillAtLimit), reference(referenceAtLimit)])).toBeUndefined();

    const report = formatOverLimitReport([skill('default', skillAtLimit), reference(referenceAtLimit + '🐛')]);
    expect(report).not.toContain('SKILL.md');
    expect(report).toContain('references/example.md (default): 12501 characters (+1, limit 12500)');
  });

  it('groups only identical lengths of the same file and reports the longest first', () => {
    const files = ['default', 'claude', 'codex'].flatMap(variant => [
      skill(variant, 'x'.repeat(20_341)),
      skill(variant, 'x'.repeat(variant === 'default' ? 20_380 : 20_404), 'xirang-propose'),
    ]);
    expect(formatOverLimitReport(files)?.split('\n')).toEqual([
      '6 skill template file variant(s) exceed configured character limits.',
      '',
      '• xirang-propose/SKILL.md (claude, codex): 20404 characters (+404, limit 20000)',
      '• xirang-propose/SKILL.md (default): 20380 characters (+380, limit 20000)',
      '• xirang-explore/SKILL.md (default, claude, codex): 20341 characters (+341, limit 20000)',
    ]);
  });
});
