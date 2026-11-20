import { describe, expect, it } from 'vitest';
import { extractContractProse, extractSpecificationSection, parseDeltaSpec } from '../../../src/core/parsers/section-blocks.js';

describe('Specification section extraction', () => {
  it('only credits referenced footnote prose within the same Section before its first case', () => {
    const contract = [
      '## Specification',
      '### Section: Local\n\nSee the condition.[^local]\n\n[^local]: The system MUST keep the record.',
      '### Section: No reference\n\nSee the condition.\n\n[^unused]: The system SHALL keep the record.',
      '### Section: Cross reference\n\nSee the condition.[^local]',
      '### Section: Case definition\n\nSee the condition.[^case-definition]\n\n#### Acceptance Case: Condition\n\n[^case-definition]: This MUST not count.',
      '### Section: Case reference\n\n[^case-reference]: This SHALL not count.\n\n#### Acceptance Case: Condition\n\nSee the condition.[^case-reference]',
    ].join('\n\n');
    const prose = extractContractProse(contract);
    expect(prose.get('Local')).toContain('MUST');
    for (const name of ['No reference', 'Cross reference', 'Case definition', 'Case reference']) {
      expect(prose.get(name)).not.toMatch(/SHALL|MUST/);
    }
  });
  it('does not treat continuation lines in a Markdown link title as structure', () => {
    const example = '[guide](/path "Title\n    ## RENAMED Sections\n###Section: example\nEnd")';
    const block = `### Section: Actual\n\nRoot SHALL retain ${example}.`;
    const formal = extractSpecificationSection(`## Specification\n\n${block}`);
    const delta = parseDeltaSpec(`## ADDED Sections\n\n${block}`);
    expect(formal.malformedSectionLines).toEqual([]);
    expect(delta.malformedSectionLines).toEqual([]);
    expect(delta.malformedOperationLines).toEqual([]);
    expect(formal.bodyBlocks.map(section => section.raw)).toEqual([block]);
    expect(delta.added.map(section => section.raw)).toEqual([block]);
  });

  it('keeps Section-like text inside a list out of Formal and Delta structure', () => {
    const block = '### Section: Actual\n\n- Example\n  ###Section:\n  This stays in the list.';
    const formal = extractSpecificationSection(`## Specification\n\n${block}`);
    const delta = parseDeltaSpec(`## ADDED Sections\n\n${block}`);
    expect(formal.malformedSectionLines).toEqual([]);
    expect(delta.malformedSectionLines).toEqual([]);
    expect(formal.bodyBlocks.map(section => section.raw)).toEqual([block]);
    expect(delta.added.map(section => section.raw)).toEqual([block]);
  });

  it('ignores Section headings inside fenced code blocks', () => {
    const parts = extractSpecificationSection(`## Specification

\`\`\`md
### Section: Example only
The example SHALL not be indexed.
\`\`\`

### Section: Actual behavior
The system SHALL behave.
`);

    expect(parts.bodyBlocks.map(block => block.name)).toEqual(['Actual behavior']);
    expect(parts.preamble).toContain('### Section: Example only');
  });
});

describe('Section delta parsing', () => {
  it.each(['-     ### Section: Existing', '-     `### Section: Existing`'])('does not use an indented code block inside a removal item as a selector (%j)', selector => {
    const plan = parseDeltaSpec(`## REMOVED Sections\n\n${selector}`);
    expect(plan.removed).toEqual([]);
    expect(plan.removedContentLines).toEqual([3]);
  });

  it.each(['```', '~~~~'])('preserves headings and operation examples inside %s fences', fence => {
    const raw = `### Section: Actual\n\nThe system SHALL preserve examples.\n\n${fence}markdown\n## MODIFIED Sections\n### Section: Fenced example\n#### Acceptance Case: Example only\n# Fenced heading\n##\nRENAMED Sections\n---------\n${fence}\n\n---\n\nTail text.`;
    const plan = parseDeltaSpec(`## ADDED Sections\n\n${raw}\n\n## REMOVED Sections\n\n### Section: Removed`);
    expect(plan.added).toMatchObject([{ name: 'Actual', headerLine: '### Section: Actual', raw }]);
    expect(plan.modified).toEqual([]);
    expect(plan.removed).toEqual(['Removed']);
  });

  it.each([
    '~~~md\n    ## RENAMED Sections\n~~~',
    '* Top item\n  * Nested item\n\n    ## RENAMED Sections',
  ])('keeps an over-indented example inside a fenced or nested Markdown block (%j)', example => {
    const section = `### Section: Actual\n\nRoot SHALL preserve examples.\n\n${example}`;
    const plan = parseDeltaSpec(`## ADDED Sections\n\n${section}`);
    expect(plan.malformedOperationLines).toEqual([]);
    expect(plan.unsupportedSections).toEqual([]);
    expect(plan.added.map(block => block.raw)).toEqual([section]);
  });

  it('detects unscoped Sections, not example headings in a fence', () => {
    const plan = parseDeltaSpec([
      '```md', '### Section: Example', '```', '### Section: Unscoped',
      '## ADDED Sections', '### Section: Scoped', 'The system SHALL keep this behavior.',
    ].join('\n'));
    expect(plan.unscopedSections).toEqual([{ name: 'Unscoped', line: 4 }]);
    expect(plan.added.map(section => section.name)).toEqual(['Scoped']);
  });

  it.each(['    ```md', '\t~~~md', '```not`a valid info string'])('does not treat an invalid opening fence as hiding operation headings (%j)', opening => {
    const plan = parseDeltaSpec([
      '## ADDED Sections', '### Section: Actual', 'The system SHALL keep this behavior.',
      opening, '## RENAMED Sections', '### Section: Old',
    ].join('\n'));
    expect(plan.unsupportedSections).toEqual([{ name: 'RENAMED Sections', line: 5 }]);
    expect(plan.added.map(section => section.name)).toEqual(['Actual']);
  });

  it('keeps headings inside a real fence when a proposed closing line has four leading spaces', () => {
    const plan = parseDeltaSpec([
      '## ADDED Sections', '### Section: Actual', 'The system SHALL keep this behavior.',
      '   ```md', '    ```', '## RENAMED Sections', '### Section: Example only', '   ```',
      '## REMOVED Sections', '### Section: Retired',
    ].join('\n'));
    expect(plan.unsupportedSections).toEqual([]);
    expect(plan.removed).toEqual(['Retired']);
    expect(plan.added[0].raw).toContain('## RENAMED Sections');
  });

  it('marks RENAMED Sections as an unsupported operation section', () => {
    const plan = parseDeltaSpec(`## RENAMED Sections

FROM: ### Section: Old
TO: ### Section: New
`);

    expect(plan.unsupportedSections).toEqual([{ name: 'RENAMED Sections', line: 1 }]);
    expect(plan.added).toEqual([]);
    expect(plan.modified).toEqual([]);
    expect(plan.removed).toEqual([]);
  });
});
