import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { XIRANG_DIR_NAME } from '../../src/core/config.js';
import { WorkflowManifestRegistry } from '../../src/core/templates/manifest/index.js';
import { ArtifactSyncEngine } from '../../src/core/templates/sync-engine.js';
import { ToolProfileRegistry } from '../../src/core/templates/tool-profile/index.js';
import { createWorkflowArtifactPlan, getPlannedToolArtifacts } from '../../src/core/workflow-installation.js';

import { characterCount, MAX_REFERENCE_CHARACTERS, MAX_SKILL_CHARACTERS } from '../helpers/guidance-length.js';

interface GuidanceFile {
  variant: string;
  filePath: string;
  content: string;
  limit: number;
}

async function collectDeliveredFiles(): Promise<GuidanceFile[]> {
  const root = await mkdtemp(path.join(tmpdir(), 'xirang-guidance-length-'));
  try {
    const { version } = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string };
    const workflows = WorkflowManifestRegistry.getAllWorkflowIds();
    const plan = createWorkflowArtifactPlan(workflows);
    const files: GuidanceFile[] = [];

    for (const toolId of ToolProfileRegistry.getToolsWithSkills()) {
      const projectPath = path.join(root, toolId);
      const result = await ArtifactSyncEngine.syncOne({ toolId, projectPath, workflows, version, requireCompleteDelivery: true });
      if (result.error) throw new Error(`Cannot measure ${toolId} guidance`, { cause: result.error });

      const { skillFiles } = getPlannedToolArtifacts(projectPath, toolId, plan);
      for (const file of skillFiles) {
        const skill = path.basename(file) === 'SKILL.md';
        files.push({
          variant: toolId,
          filePath: (skill ? path.join(path.basename(path.dirname(file)), 'SKILL.md')
            : path.relative(path.join(projectPath, XIRANG_DIR_NAME), file)).split(path.sep).join('/'),
          content: await readFile(file, 'utf8'),
          limit: skill ? MAX_SKILL_CHARACTERS : MAX_REFERENCE_CHARACTERS,
        });
      }
    }
    return files;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function formatOverLimitReport(files: GuidanceFile[]): string | undefined {
  const overLimit = files
    .map(({ content, ...file }) => ({ ...file, characters: characterCount(content) }))
    .filter(({ characters, limit }) => characters > limit);
  if (overLimit.length === 0) {
    return undefined;
  }

  const byFile = new Map<string, Map<string, { characters: number; limit: number; variants: string[] }>>();
  for (const { variant, filePath, characters, limit } of overLimit) {
    const byLength = byFile.get(filePath) ?? new Map<string, { characters: number; limit: number; variants: string[] }>();
    const lengthKey = `${characters}:${limit}`;
    const existing = byLength.get(lengthKey) ?? { characters, limit, variants: [] };
    byLength.set(lengthKey, { ...existing, variants: [...existing.variants, variant] });
    byFile.set(filePath, byLength);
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
  it('keeps every delivered Skill and reference within its character limit', async () => {
    const report = formatOverLimitReport(await collectDeliveredFiles());

    if (report) {
      throw new Error(report);
    }
  });

  const skill = (variant: string, content: string, dirName = 'xirang-explore'): GuidanceFile => ({
    variant, filePath: `${dirName}/SKILL.md`, content, limit: MAX_SKILL_CHARACTERS,
  });
  const reference = (content: string): GuidanceFile => ({
    variant: 'default', filePath: 'references/example.md', content,
    limit: MAX_REFERENCE_CHARACTERS,
  });

  it('counts Unicode code points per file and rejects even a single overlong line', () => {
    const skillAtLimit = '🐛'.repeat(20_000);
    const referenceAtLimit = '文'.repeat(12_500);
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
