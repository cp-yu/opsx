import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { commandSchemas } from '../../../src/core/quality/command-schema.js';
import { clarificationDiagnostics, optSequenceDiagnostic } from '../../../src/core/quality/diagnostics.js';
import { getApplyChangeSkillTemplate } from '../../../src/core/templates/skill-templates.js';
import { markdownCodeBlocks } from '../../helpers/markdown-script.js';
import { runCLI } from '../../helpers/run-cli.js';

const reference = () => getApplyChangeSkillTemplate().referenceFiles!.find(file => file.path === 'references/quality-cli.md')!.content;
const workflowDirections = [
  /(?:reconcile|resolve).{0,60}(?:concurren|conflict).{0,70}(?:retry|again)/i,
  /preserve.{0,90}(?:legacy|unsupported).{0,70}(?:unchanged|bytes)|preserve.{0,30}bytes.{0,60}ask/i,
  /(?:\b(?:ask|consult|send|take|surface|route|bring|escalate)\b[^\n.]{0,110}\b(?:user|operator|human)\b[^\n.]{0,110}\b(?:adjudicat\w*|rul\w*|decid\w*|decision)\b|\b(?:user|operator|human)\b[^\n.]{0,90}\b(?:must|should)\b[^\n.]{0,60}\b(?:adjudicat\w*|rul\w*|decid\w*)\b)/i,
];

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
    if (name === 'seal') {
      expect(blocks).toContainEqual(expect.objectContaining({ properties: expect.objectContaining({
        canRun: expect.objectContaining({ const: true }), testsExpectedToPass: expect.objectContaining({ const: true }),
      }) }));
    } else {
      expect(blocks).toContainEqual(schema);
    }
    expect(blocks.filter(value => !('$schema' in value)).map(example => commandSchemas[name].parse(example)))
      .toMatchObject(variants);
    expect(help.stdout).toContain('--version');
    for (const direction of workflowDirections) expect(help.stdout).not.toMatch(direction);
  });

  it('delivers recovery guidance through the Apply reference, not CLI help', async () => {
    const rootHelp = await runCLI(['quality', '--help']);
    expect(rootHelp.exitCode).toBe(0);
    for (const direction of workflowDirections) expect(rootHelp.stdout).not.toMatch(direction);
    for (const recovery of workflowDirections.slice(0, 2)) expect(reference()).toMatch(recovery);
    for (const { code, message } of [...Object.values(clarificationDiagnostics), optSequenceDiagnostic]) {
      expect(reference()).toContain(`${code}: ${message}`);
    }
  });
});
