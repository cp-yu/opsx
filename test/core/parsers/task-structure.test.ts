import { describe, expect, it } from 'vitest';
import { validateTaskStructure } from '../../../src/core/parsers/task-structure.js';

const targetTasks = `## Goals

- [ ] G1: Reject unsupported task layouts
  - Contract: \`task-decomposition\` / Section "Checks 是任务进度源"
  - Verify: Old Files/Checks and Actions/Checks layouts are rejected.
- [x] G2: Track goal completion
  - Contract: \`tasks-document\` / Section "Checks 按可观察行为组织"
  - Verify: Progress counts only goal checkboxes.

## Required Corrections

- [ ] [code_fix] Fix a discovered defect
`;

describe('validateTaskStructure', () => {
  it('accepts goal-level tasks with Contract references and verification directions', () => {
    const result = validateTaskStructure(targetTasks);
    expect(result.valid).toBe(true);
    expect(result.actions).toEqual(['G1', 'G2']);
    expect(result.checks).toEqual([]);
    expect(result.format).toBe('goal-level');
  });

  it('rejects Actions/Checks layouts instead of retaining a legacy parser', () => {
    const result = validateTaskStructure(`## 1. Actions\n\n- [ ] A1 Implement\n\n## 2. Checks\n\n- [ ] C1 Verify\n  - Covers: A1\n  - Test action: one-time\n  - Evidence: checked\n`);
    expect(result.valid).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('unsupported-task-format');
  });

  it('rejects coarse Tasks with Files and nested Checks', () => {
    const result = validateTaskStructure(`### Task 1: Legacy\n\n**Goal**: Implement behavior.\n\n**Files**:\n- Modify: \`src/example.ts\`\n\n**Sections**:\n- Implement it\n\n#### Checks\n- [ ] C1 Verify\n  - Test action: one-time\n  - Evidence: checked\n`);
    expect(result.valid).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('unsupported-task-format');
  });

  it('reports an unrecognized field without needing a list of old layouts', () => {
    const result = validateTaskStructure(targetTasks.replace('  - Verify: Old', '  - Notes: Not a goal field.\n  - Verify: Old'));
    expect(result.valid).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'unsupported-task-format', line: 5 }));
  });

  it('accepts wrapped correction text without treating another block as part of the correction', () => {
    const tasks = targetTasks.replace('Fix a discovered defect', 'Fix a discovered\n  defect in the draft.');
    expect(validateTaskStructure(tasks)).toMatchObject({ valid: true, actions: ['G1', 'G2'], issues: [] });
    const extra = tasks + '\n  Extra paragraph outside the checkbox description.\n';
    expect(validateTaskStructure(extra).issues).toContainEqual(expect.objectContaining({ code: 'unsupported-task-format' }));
  });

  it('rejects unrelated content after Required Corrections', () => {
    const result = validateTaskStructure(targetTasks + '\n## Additional work\n\n- [ ] Untracked task\n');
    expect(result.valid).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ code: 'unsupported-task-format' }));
  });

  it('does not treat an indented Markdown code example as work', () => {
    const example = targetTasks.split('\n\n')[1].split('\n').map(line => `    ${line}`).join('\n');
    const result = validateTaskStructure(`## Goals\n\n${example}`);
    expect(result.valid).toBe(false);
    expect(result.actions).toEqual([]);
    expect(result.issues.map(issue => issue.code)).toContain('missing-goals');
  });

  it('requires both fields to be direct children of their own goal', () => {
    const contract = '  - Contract: `task-decomposition` / Section "Checks 是任务进度源"';
    for (const substitute of [contract.trimStart(), `    ${contract}`, contract.replace('- Contract:', '-     Contract:')]) {
      expect(validateTaskStructure(targetTasks.replace(contract, substitute)).issues)
        .toContainEqual(expect.objectContaining({ code: 'missing-goal-contract' }));
    }
  });

  it.each([
    ['G1: Reject unsupported task layouts', 'G1: <!-- no goal -->', 'malformed-goal', 3],
    ['Verify: Old Files/Checks and Actions/Checks layouts are rejected.', 'Verify: <!-- no direction -->', 'missing-goal-verification', 3],
  ])('rejects a %j field that only contains an HTML comment', (original, comment, code, line) => {
    const result = validateTaskStructure(targetTasks.replace(original, comment));
    expect(result.valid).toBe(false);
    expect(result.issues).toContainEqual(expect.objectContaining({ code, line }));
  });

  it('accepts formatted goal and verification content with an adjacent comment', () => {
    const content = targetTasks.replace('Reject unsupported task layouts', '**Reject** unsupported task layouts <!-- note -->')
      .replace('Old Files/Checks and Actions/Checks layouts are rejected.', '`validate` rejects unsupported layouts.');
    expect(validateTaskStructure(content).valid).toBe(true);
  });

  it('accepts goal and Verify text wrapped within their Markdown paragraphs', () => {
    const text = targetTasks.replace('Reject unsupported task layouts', 'Reject unsupported\n  task layouts')
      .replace('Verify: Old Files/Checks and Actions/Checks layouts are rejected.', 'Verify:\n    Old layouts are rejected\n    and the result is observable.');
    expect(validateTaskStructure(text)).toMatchObject({ valid: true, actions: ['G1', 'G2'], issues: [] });
    const extraField = text.replace('    and the result is observable.', '  - Check: Separate, unsupported item.');
    expect(validateTaskStructure(extraField).issues).toContainEqual(expect.objectContaining({ code: 'unsupported-task-format' }));
  });

  it('rejects a second Verify field on the same goal', () => {
    const content = targetTasks.replace('\n- [x] G2:', '\n  - Verify: Another direction.\n- [x] G2:');
    const result = validateTaskStructure(content);
    expect(result.valid).toBe(false);
    expect(result.issues).toEqual([expect.objectContaining({ code: 'unsupported-task-format', line: 6 })]);
  });

  it('rejects goal entries without a verification direction', () => {
    const result = validateTaskStructure(`## Goals\n\n- [ ] G1: Implement behavior\n  - Contract: \`some-element\` / Section "Behavior"\n`);
    expect(result.valid).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain('missing-goal-verification');
  });
});
