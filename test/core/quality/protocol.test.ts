import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { affirmativeSealSchema, commandSchemas } from '../../../src/core/quality/command-schema.js';
import { clarificationDiagnostics, optSequenceDiagnostic, qualityInputDiagnostics, qualityReadDiagnostics, qualityDiagnosticExitCode } from '../../../src/core/quality/diagnostics.js';
import { getApplyChangeSkillTemplate } from '../../../src/core/templates/skill-templates.js';
import { readGuidanceSource } from '../../../src/core/templates/guidance-source.js';
import { markdownCodeBlocks } from '../../helpers/markdown-script.js';
import { runCLI } from '../../helpers/run-cli.js';

const reference = () => getApplyChangeSkillTemplate().referenceFiles!.find(file => file.path === 'references/quality/cli.md')!.content;
const helpUsagePrefix = 'xirang quality ';

function jsonBlocks(markdown: string) {
  return markdownCodeBlocks(markdown, 'json').map(block => JSON.parse(block));
}

describe('quality protocol projection', () => {
  it.each([
    ['review', [{ reviewKind: 'full-change' }, { reviewKind: 'clarification' }]],
    ['opt', [{ disposition: 'delivered' }, { disposition: 'not_performed' }]],
    ['seal', [{ canRun: true, testsExpectedToPass: true }]],
  ] as const)('shows callable %s inputs in help and the Apply reference', async (name, variants) => {
    const help = await runCLI(['quality', name, '--help']);
    expect(help.exitCode, help.stderr).toBe(0);
    const schema = z.toJSONSchema(commandSchemas[name], { io: 'input' });
    expect(jsonBlocks(reference())).toContainEqual(schema);
    const blocks = jsonBlocks(help.stdout);
    const helpSchema = name === 'seal' ? z.toJSONSchema(affirmativeSealSchema, { io: 'input' }) : schema;
    expect(blocks.filter(value => '$schema' in value)).toEqual([helpSchema]);
    expect(blocks.filter(value => !('$schema' in value)).map(example => commandSchemas[name].parse(example)))
      .toMatchObject(variants);
    expect(help.stdout).toContain('--version');
    const suffix = help.stdout.slice(help.stdout.indexOf(`${helpUsagePrefix}${name} <change-name> --version`)).trim();
    // The CLI suffix may contain only usage, example labels, JSON blocks and diagnostic rows.
    // Compare diagnostic rows to their shared definitions, not to a snapshot of English wording.
    const blocksWithoutJson = suffix.replace(/^```json\n[\s\S]+?^```$/gm, '').split(/\n{2,}/).filter(Boolean);
    expect(blocksWithoutJson).toEqual([
      `xirang quality ${name} <change-name> --version <number> [--input <json> | --from <file>]`,
      expect.stringMatching(/^[^\n]+ \(replace sample Git IDs with real full commit IDs\):$/),
      `**${name}**`,
      'Exit 0: the opinion was recorded successfully.',
      ...[...qualityInputDiagnostics.common, ...qualityInputDiagnostics[name]].map(({ code, message }) =>
        `${code} (exit ${qualityDiagnosticExitCode(code)}): ${message}`),
    ]);
  });

  it('separates successful status output from read failures in help', async () => {
    const help = await runCLI(['quality', 'status', '--help']);
    expect(help.exitCode, help.stderr).toBe(0);
    const [success, failures] = help.stdout.split(/^Read failures:\s*$/m);
    expect(failures.trim().split(/\n{2,}/)).toEqual(
      qualityReadDiagnostics.map(({ code, message }) => `${code} (exit ${qualityDiagnosticExitCode(code)}): ${message}`),
    );
    expect(success).toContain('Exit 0:');
    for (const value of ['needs_review', 'needs_optimize', 'all_done']) {
      expect(success).toContain(`  ${value}:`);
    }
    for (const code of [
      'FULL_CHANGE_REVIEW_REQUIRED', 'INCREMENTAL_REVIEW_REQUIRED', 'SUPPLEMENTAL_REVIEW_REQUIRED',
      'POST_OPT_REVIEW_REQUIRED', 'SEAL_REVIEW_COMMIT_MISMATCH', 'OPT_DISPOSITION_REQUIRED', 'SEAL_REQUIRED',
    ]) {
      expect(success).toContain(`  ${code}:`);
      expect(failures).not.toContain(`${code} (exit `);
    }
  });

  it('delivers recovery guidance through the Apply reference, not CLI help', async () => {
    const rootHelp = await runCLI(['quality', '--help']);
    expect(rootHelp.exitCode).toBe(0);
    const commandList = rootHelp.stdout.trim().split(/^Commands:\s*$/m);
    expect(commandList).toHaveLength(2);
    expect(commandList[1].trim().split(/\r?\n/).map(line => line.trim())).toEqual(
      ['review', 'opt', 'seal', 'status'].map(command => `${command} [options] <change-name>`),
    );
    expect(reference()).toContain(readGuidanceSource('references/quality/cli.md').body.split('{{quality-commands}}')[0].trim());
    for (const { code, message } of [...Object.values(clarificationDiagnostics), optSequenceDiagnostic]) {
      expect(reference()).toContain(`${code}: ${message}`);
    }
  });
});
