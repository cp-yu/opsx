import { describe, expect, it } from 'vitest';
import { commandSchemas } from '../../src/core/quality/command-schema.js';
import { renderQualityPayloadSchema } from '../../src/core/quality/protocol.js';
import { getReviewerSubagentTemplate } from '../../src/core/templates/workflows/reviewer.js';

const review = { reviewKind: 'full-change', commit: 'a'.repeat(40), result: 'PASS', summary: 'Reviewed fixture implementation.', findings: [] };

describe('reviewer output schema binding', () => {
  it('embeds the runtime Review opinion schema', () => {
    expect(getReviewerSubagentTemplate().prompt).toContain(renderQualityPayloadSchema('review'));
  });

  it('keeps partial advisory output separate from the Quality schema', () => {
    const prompt = getReviewerSubagentTemplate().prompt;
    const schemas = [...prompt.matchAll(/```json\n([^]*?)\n```/g)].map((match) => JSON.parse(match[1]));
    const partial = schemas.find((schema) => schema.properties?.reviewKind?.const === 'partial');
    const opinion = { reviewKind: 'partial', commit: 'a'.repeat(40), result: 'PASS', summary: 'Advisory review.', findings: [] };

    expect(partial).toBeDefined();
    expect(partial!.required).toEqual(['reviewKind', 'commit', 'result', 'summary', 'findings']);
    expect(commandSchemas.review.safeParse(opinion).success).toBe(false);
    expect(prompt).toContain('it is advisory and is never recorded in Quality');
  });

  it('accepts strict commit-bound Review opinions', () => {
    expect(commandSchemas.review.parse(review)).toEqual(review);
    expect(commandSchemas.review.safeParse({ ...review, gitDiffSummary: 'not allowed' }).success).toBe(false);
  });
});
