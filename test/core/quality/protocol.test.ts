import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { commandSchemas, qualityOptionMetadata } from '../../../src/core/quality/command-schema.js';
import {
  renderQualityPayloadSchema, renderQualityCliReference, renderQualityOverview,
  renderQualityErrorRecovery, renderReviewHelp, renderOptHelp, renderSealHelp,
} from '../../../src/core/quality/protocol.js';
import {
  QUALITY_CLI_JSON_SCHEMA_REFERENCE, QUALITY_ERROR_RECOVERY_GUIDE,
} from '../../../src/core/templates/fragments/xirang-fragments.js';
import { clarificationDiagnostics, optSequenceDiagnostic } from '../../../src/core/quality/diagnostics.js';
import { markdownCodeBlocks } from '../../helpers/markdown-script.js';
import { runCLI } from '../../helpers/run-cli.js';

function renderedSchema(name: keyof typeof commandSchemas) {
  const block = renderQualityPayloadSchema(name).match(/```json\n([^]*?)\n```/);
  expect(block).not.toBeNull();
  return JSON.parse(block![1]);
}

describe('quality protocol projection', () => {
  it('derives the CLI reference and recovery fragment from shared protocol renderers', () => {
    expect(QUALITY_CLI_JSON_SCHEMA_REFERENCE).toBe(renderQualityCliReference());
    expect(QUALITY_ERROR_RECOVERY_GUIDE).toBe(renderQualityErrorRecovery());
    expect(renderQualityCliReference()).toContain('xirang quality opt');
    expect(renderQualityCliReference()).toContain('xirang quality seal');
    expect(renderQualityCliReference()).not.toContain('quality checkpoint');
  });

  it.each(Object.keys(commandSchemas) as Array<keyof typeof commandSchemas>)('renders runtime schema for %s', name => {
    const schema = renderedSchema(name);
    expect(schema).toEqual(z.toJSONSchema(commandSchemas[name], { io: 'input' }));
    expect(renderQualityCliReference()).toContain(renderQualityPayloadSchema(name));
  });

  it('projects usable JSON examples for every write shape and the engine diagnostic guidance', async () => {
    for (const [name, help, variants] of [
      ['review', renderReviewHelp(), [{ reviewKind: 'full-change' }, { reviewKind: 'clarification' }]],
      ['opt', renderOptHelp(), [{ disposition: 'delivered' }, { disposition: 'not_performed' }]],
      ['seal', renderSealHelp(), [{ canRun: true, testsExpectedToPass: true }]],
    ] as const) {
      const blocks = markdownCodeBlocks(help, 'json').map(block => JSON.parse(block));
      const examples = blocks.filter(value => !('$schema' in value));
      expect(examples.map(example => commandSchemas[name].parse(example))).toMatchObject(variants);
      expect(renderQualityCliReference()).toContain(help);
      const result = await runCLI(['quality', name, '--help']);
      expect(result.exitCode, result.stderr).toBe(0);
      expect(result.stdout).toContain(help);
    }
    for (const { code, message } of Object.values(clarificationDiagnostics)) expect(renderReviewHelp()).toContain(`${code}: ${message}`);
    expect(renderOptHelp()).toContain(`${optSequenceDiagnostic.code}: ${optSequenceDiagnostic.message}`);
  });

  it('uses runtime options and projects matching payload schemas into command help', async () => {
    for (const option of Object.values(qualityOptionMetadata)) expect(renderQualityOverview()).toContain(option.flags);
    for (const [command, help, schemaName] of [
      ['review', renderReviewHelp(), 'review'],
      ['opt', renderOptHelp(), 'opt'],
      ['seal', renderSealHelp(), 'seal'],
    ] as const) {
      const result = await runCLI(['quality', command, '--help']);
      expect(result.exitCode, result.stderr).toBe(0);
      expect(result.stdout).toContain(renderQualityPayloadSchema(schemaName));
      expect(help).toContain(renderQualityPayloadSchema(schemaName));
    }
  });
});
