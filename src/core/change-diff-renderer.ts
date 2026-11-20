import type { ChangeDiff, ChangeDiffEntry } from './semantic-diff.js';

function symbol(operation: ChangeDiffEntry['operation']): string {
  return operation === 'ADDED' ? '+' : operation === 'MODIFIED' ? '~' : '-';
}

function renderEntry(entry: ChangeDiffEntry, indent = ''): string[] {
  const lines = [`${indent}${symbol(entry.operation)} ${entry.kind} ${entry.identity}`];
  for (const child of entry.children ?? []) lines.push(...renderEntry(child, `${indent}  `));
  return lines;
}

function renderSummary(diff: ChangeDiff): string {
  return `${diff.summary.total} semantic changes (+${diff.summary.ADDED} ~${diff.summary.MODIFIED} -${diff.summary.REMOVED})`;
}

export function renderChangeDiff(diff: ChangeDiff): string {
  const lines = [
    `Change: ${diff.change}`,
    `Status: ${diff.valid ? 'Passed' : 'Failed'}`,
    `Summary: ${renderSummary(diff)}`,
    '',
    'Semantic Delta',
  ];
  if (diff.entries.length === 0) lines.push('  No semantic changes.');
  else for (const entry of diff.entries) lines.push(...renderEntry(entry, '  '));
  return `${lines.join('\n')}\n`;
}

export function conciseDiffEntries(diff: ChangeDiff): Array<Pick<ChangeDiffEntry, 'kind' | 'identity' | 'operation'>> {
  return diff.entries.map(({ kind, identity, operation }) => ({ kind, identity, operation }));
}
