import { describe, expect, it } from 'vitest';
import { commandSchemas } from '../../src/core/quality/command-schema.js';
import { z } from 'zod';
import { markdownCodeBlocks } from '../helpers/markdown-script.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

const review = { reviewKind: 'full-change', commit: 'a'.repeat(40), result: 'PASS', summary: 'Reviewed fixture implementation.', findings: [] };

describe('reviewer output schema binding', () => {
  it('embeds the formal runtime schema and its partial advisory counterpart', () => {
    const prompt = getReviewerSubagentTemplate().prompt;
    const schemas = markdownCodeBlocks(prompt, 'json').map(value => JSON.parse(value));
    const formal = z.toJSONSchema(commandSchemas.review, { io: 'input' });
    expect(schemas).toHaveLength(2);
    expect(schemas).toContainEqual(formal);
    expect(schemas).toContainEqual({
      ...formal,
      properties: { ...formal.properties, reviewKind: { type: 'string', const: 'partial' } },
    });
    const opinion = { ...review, reviewKind: 'partial' };
    expect(commandSchemas.review.safeParse(opinion).success).toBe(false);
    expect(prompt).toContain('it is advisory and is never recorded in Quality');
  });

  it('accepts strict commit-bound Review opinions', () => {
    expect(commandSchemas.review.parse(review)).toEqual(review);
    expect(commandSchemas.review.safeParse({ ...review, gitDiffSummary: 'not allowed' }).success).toBe(false);
  });
});
