import { promises as fs } from 'node:fs';
import path from 'node:path';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import type { SemanticModel } from '../model/types.js';

export interface TaskStructureIssue {
  code: 'missing-goals-section' | 'unsupported-task-format' | 'missing-goals' | 'malformed-goal' | 'missing-goal-contract' | 'unknown-goal-contract' | 'missing-goal-verification';
  message: string;
  line?: number;
  identity?: string;
  severity: 'error' | 'warning';
}

export interface TaskStructureValidation {
  valid: boolean;
  issues: TaskStructureIssue[];
  actions: string[];
  checks: string[];
  format: 'goal-level';
  progress: { total: number; completed: number };
}

const GOAL_SECTION = /^##\s+Goals\s*$/;
const CORRECTIONS_SECTION = /^##\s+Required Corrections\s*$/;
const CORRECTION_ITEM = /^\s*-\s+\[[ xX]\]\s+\[(?:code_fix|artifact_fix)\]\s+\S/;
const GOAL_ITEM = /^\s*-\s+\[([ xX])\]\s+(G\d+):\s*([\s\S]*)$/;
const CONTRACT_FIELD = /^\s+-\s+Contract:\s*`([^`]+)`\s*\/\s*Section\s+"([^\r\n]+)"\s*$/;
const VERIFY_FIELD = /^\s+-\s+Verify:\s*([\s\S]*)$/;
const markdown = unified().use(remarkParse);
type MarkdownNode = ReturnType<typeof markdown.parse>['children'][number];

function hasMarkdownContent(content: string): boolean {
  const visible = (node: MarkdownNode): boolean => {
    if (node.type === 'text' || node.type === 'inlineCode' || node.type === 'code') return node.value.trim() !== '';
    if (node.type === 'image' || node.type === 'imageReference') return !!node.alt?.trim();
    return 'children' in node && node.children.some(visible);
  };
  return markdown.parse(content).children.some(visible);
}

function taskListLayout(content: string) {
  const headings = new Set<number>();
  const items = new Set<number>();
  const fieldParents = new Map<number, number>();
  const paragraphEnds = new Map<number, number>();
  for (const block of markdown.parse(content).children) {
    if (block.type === 'heading' && block.depth <= 2 && block.position) headings.add(block.position.start.line - 1);
    if (block.type !== 'list') continue;
    for (const item of block.children) {
      const first = item.children[0];
      if (!item.position || first?.type !== 'paragraph' || !first.position) continue;
      const line = item.position.start.line - 1;
      items.add(line);
      paragraphEnds.set(line, first.position.end.line - 1);
      for (const child of item.children) {
        if (child.type !== 'list') continue;
        for (const field of child.children) {
          const paragraph = field.children[0];
          if (field.position && paragraph?.type === 'paragraph' && paragraph.position) {
            const start = field.position.start.line - 1;
            fieldParents.set(start, line);
            paragraphEnds.set(start, paragraph.position.end.line - 1);
          }
        }
      }
    }
  }
  return { headings, items, fieldParents, paragraphEnds };
}

export async function readChangeTasks(changeDir: string): Promise<string | undefined> {
  return fs.readFile(path.join(changeDir, 'tasks.md'), 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  });
}

export function validateChangeTaskStructure(content: string, formal: SemanticModel, expected: SemanticModel | null): TaskStructureValidation {
  // An unparseable Delta makes absence undecidable, but task layout can still be checked.
  if (!expected) return validateTaskStructure(content);
  const sections = new Map<string, Set<string>>();
  for (const model of [formal, expected]) {
    for (const { declaration, sections: declared } of model.elements) {
      let names = sections.get(declaration.identity);
      if (!names) sections.set(declaration.identity, names = new Set());
      for (const { name } of declared) names.add(name);
    }
  }
  return validateTaskStructure(content, (element, section) => sections.get(element)?.has(section) === true);
}

export function validateTaskStructure(content: string, hasSection?: (element: string, section: string) => boolean): TaskStructureValidation {
  const normalized = content.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const { headings, items, fieldParents, paragraphEnds } = taskListLayout(normalized);
  const paragraphText = (start: number) => lines.slice(start, (paragraphEnds.get(start) ?? start) + 1)
    .map((line, index) => index === 0 ? line : line.trimStart()).join('\n');
  const issues: TaskStructureIssue[] = [];
  const sectionStart = lines.findIndex((line, index) => headings.has(index) && GOAL_SECTION.test(line));
  const goalIds: string[] = [];
  let completed = 0;

  if (sectionStart < 0) {
    issues.push(error('unsupported-task-format', 'Expected the goal-level ## Goals section.'));
    return result(issues, goalIds, completed);
  }
  const firstContent = lines.findIndex(line => line.trim() !== '');
  if (firstContent !== sectionStart) {
    issues.push(error('unsupported-task-format', 'Expected ## Goals before any task content.', firstContent + 1));
  }

  let current: { id: string; line: number; hasContract: boolean; hasVerify: boolean } | undefined;
  const finishGoal = () => {
    if (!current) return;
    if (!current.hasContract) {
      issues.push(error('missing-goal-contract', `Goal ${current.id} must reference a Contract Section.`, current.line));
    }
    if (!current.hasVerify) {
      issues.push(error('missing-goal-verification', `Goal ${current.id} must state a verification direction.`, current.line));
    }
  };

  let section: 'goals' | 'corrections' | 'unsupported' = 'goals';
  for (let i = sectionStart + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (headings.has(i)) {
      finishGoal();
      current = undefined;
      if (section === 'goals' && CORRECTIONS_SECTION.test(line)) section = 'corrections';
      else {
        section = 'unsupported';
        issues.push(error('unsupported-task-format', 'Only ## Required Corrections may follow the Goals section.', i + 1));
      }
      continue;
    }
    if (section === 'unsupported') continue;
    if (section === 'corrections') {
      if (items.has(i) && CORRECTION_ITEM.test(paragraphText(i))) i = paragraphEnds.get(i) ?? i;
      else issues.push(error('unsupported-task-format', 'Expected a Required Corrections checkbox.', i + 1));
      continue;
    }
    if (items.has(i) && /^\s*-\s+\[[ xX]\]/.test(line)) {
      finishGoal();
      const match = paragraphText(i).match(GOAL_ITEM);
      if (!match || !hasMarkdownContent(match[3])) {
        issues.push(error('malformed-goal', 'Goal checkbox must use `G<n>: <goal>` with non-empty goal content.', i + 1));
        current = undefined;
      } else {
        current = { id: match[2], line: i + 1, hasContract: false, hasVerify: false };
        if (goalIds.includes(current.id)) {
          issues.push(error('malformed-goal', `Duplicate goal identity ${current.id}.`, i + 1));
        }
        goalIds.push(current.id);
        if (match[1].toLowerCase() === 'x') completed++;
        i = paragraphEnds.get(i) ?? i;
      }
      continue;
    }
    if (!current || fieldParents.get(i) !== current.line - 1) {
      issues.push(error('unsupported-task-format', 'Expected a goal with one nested Contract and one nested Verify field.', i + 1));
      continue;
    }
    const contract = !current.hasContract ? line.match(CONTRACT_FIELD) : null;
    const verify = !current.hasVerify ? paragraphText(i).match(VERIFY_FIELD) : null;
    if (contract) {
      current.hasContract = true;
      const [, element, section] = contract;
      if (hasSection && !hasSection(element, section)) {
        issues.push({
          ...error('unknown-goal-contract', `Goal ${current.id} must reference a Section in the Expected or Formal Contract; "${element}#${section}" does not exist.`, i + 1),
          identity: `${element}#${section}`,
        });
      }
    } else if (verify && hasMarkdownContent(verify[1])) {
      current.hasVerify = true;
      i = paragraphEnds.get(i) ?? i;
    } else issues.push(error('unsupported-task-format', 'Expected a goal with one nested Contract and one nested Verify field.', i + 1));
  }
  finishGoal();

  if (goalIds.length === 0) {
    issues.push(error('missing-goals', 'The ## Goals section must contain at least one goal.'));
  }

  return result(issues, goalIds, completed);
}

function error(code: TaskStructureIssue['code'], message: string, line?: number): TaskStructureIssue {
  return { severity: 'error', code, message, line };
}

function result(issues: TaskStructureIssue[], goalIds: string[], completed: number): TaskStructureValidation {
  return {
    valid: issues.every((issue) => issue.severity !== 'error'),
    issues,
    actions: goalIds,
    checks: [],
    format: 'goal-level',
    progress: { total: goalIds.length, completed },
  };
}
