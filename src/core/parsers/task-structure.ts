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
}

const GOAL_SECTION = /^##\s+Goals\s*$/;
const CORRECTIONS_SECTION = /^##\s+Required Corrections\s*$/;
const CORRECTION_ITEM = /^\s*-\s+\[[ xX]\]\s+\[(?:code_fix|artifact_fix)\]\s+\S/;
const GOAL_ITEM = /^\s*-\s+\[([ xX])\]\s+(G\d+):\s*(\S.*)$/;
const CONTRACT_FIELD = /^\s+-\s+Contract:\s*`([^`]+)`\s*\/\s*Section\s+"([^"]+)"\s*$/;
const VERIFY_FIELD = /^\s+-\s+Verify:\s*(\S.*)$/;

export function validateChangeTaskStructure(content: string, formal: SemanticModel, expected: SemanticModel | null): TaskStructureValidation {
  const sections = new Map<string, Set<string>>();
  for (const model of [formal, expected]) {
    for (const { declaration, sections: declared } of model?.elements ?? []) {
      let names = sections.get(declaration.identity);
      if (!names) sections.set(declaration.identity, names = new Set());
      for (const { name } of declared) names.add(name);
    }
  }
  return validateTaskStructure(content, (element, section) => sections.get(element)?.has(section) === true);
}

export function validateTaskStructure(content: string, hasSection?: (element: string, section: string) => boolean): TaskStructureValidation {
  const lines = content.replace(/\r\n?/g, '\n').split('\n');
  const issues: TaskStructureIssue[] = [];
  const sectionStart = lines.findIndex((line) => GOAL_SECTION.test(line));
  const goalIds: string[] = [];

  if (sectionStart < 0) {
    issues.push(error('unsupported-task-format', 'Expected the goal-level ## Goals section.'));
    return result(issues, goalIds);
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

  let inCorrections = false;
  for (let i = sectionStart + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (inCorrections) {
      if (!CORRECTION_ITEM.test(line)) issues.push(error('unsupported-task-format', 'Expected a Required Corrections checkbox.', i + 1));
      continue;
    }
    if (CORRECTIONS_SECTION.test(line)) {
      inCorrections = true;
      continue;
    }
    if (/^\s*-\s+\[[ xX]\]/.test(line)) {
      finishGoal();
      const match = line.match(GOAL_ITEM);
      if (!match) {
        issues.push(error('malformed-goal', 'Goal checkbox must use `G<n>: <goal>` format.', i + 1));
        current = undefined;
      } else {
        current = { id: match[2], line: i + 1, hasContract: false, hasVerify: false };
        if (goalIds.includes(current.id)) {
          issues.push(error('malformed-goal', `Duplicate goal identity ${current.id}.`, i + 1));
        }
        goalIds.push(current.id);
      }
      continue;
    }
    const contract = current && !current.hasContract ? line.match(CONTRACT_FIELD) : null;
    if (current && contract) {
      current.hasContract = true;
      const [, element, section] = contract;
      if (hasSection && !hasSection(element, section)) {
        issues.push({
          ...error('unknown-goal-contract', `Goal ${current.id} must reference a Section in the Expected or Formal Contract; "${element}#${section}" does not exist.`, i + 1),
          identity: `${element}#${section}`,
        });
      }
    } else if (current && !current.hasVerify && VERIFY_FIELD.test(line)) current.hasVerify = true;
    else issues.push(error('unsupported-task-format', 'Expected a goal with one Contract and one Verify field.', i + 1));
  }
  finishGoal();

  if (goalIds.length === 0) {
    issues.push(error('missing-goals', 'The ## Goals section must contain at least one goal.'));
  }

  return result(issues, goalIds);
}

function error(code: TaskStructureIssue['code'], message: string, line?: number): TaskStructureIssue {
  return { severity: 'error', code, message, line };
}

function result(issues: TaskStructureIssue[], goalIds: string[]): TaskStructureValidation {
  return {
    valid: issues.every((issue) => issue.severity !== 'error'),
    issues,
    actions: goalIds,
    checks: [],
    format: 'goal-level',
  };
}
