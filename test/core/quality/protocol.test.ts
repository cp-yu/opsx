import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { commandSchemas } from '../../../src/core/quality/command-schema.js';
import { clarificationDiagnostics, optSequenceDiagnostic } from '../../../src/core/quality/diagnostics.js';
import { getApplyChangeSkillTemplate } from '../../../src/core/templates/skill-templates.js';
import { markdownCodeBlocks } from '../../helpers/markdown-script.js';
import { runCLI } from '../../helpers/run-cli.js';

const reference = () => getApplyChangeSkillTemplate().referenceFiles!.find(file => file.path === 'references/quality-cli.md')!.content;
const workflowRecovery = /(?:reconcile|resolve).{0,60}(?:concurren|conflict).{0,70}(?:retry|again)|preserve.{0,90}(?:legacy|unsupported).{0,70}(?:unchanged|bytes)|do not reset opt history/i;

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
    expect(blocks).toContainEqual(schema);
    expect(blocks.filter(value => !('$schema' in value)).map(example => commandSchemas[name].parse(example)))
      .toMatchObject(variants);
    expect(help.stdout).toContain('--version');
    expect(help.stdout).not.toMatch(workflowRecovery);
  });

  it('delivers recovery guidance through the Apply reference, not CLI help', async () => {
    const rootHelp = await runCLI(['quality', '--help']);
    expect(rootHelp.exitCode).toBe(0);
    expect(rootHelp.stdout).not.toMatch(workflowRecovery);
    expect(reference()).toMatch(workflowRecovery);
    for (const { code, message } of [...Object.values(clarificationDiagnostics), optSequenceDiagnostic]) {
      expect(reference()).toContain(`${code}: ${message}`);
    }
  });
});
