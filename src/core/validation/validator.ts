import { XIRANG_DIR_NAME } from '../config.js';
import { promises as fs } from 'fs';
import path from 'path';
import { ValidationReport, ValidationIssue } from './types.js';
import {
  CONTRACT_STRUCTURE_GUIDANCE,
  MAX_SECTION_TEXT_LENGTH,
  SECTION_PROSE_EXAMPLE,
  VALIDATION_MESSAGES
} from './constants.js';
import {
  parseDeltaSpec,
  extractContractProse,
  normalizeSectionName,
  type SectionBlock,
} from '../parsers/section-blocks.js';
import { splitFrontmatter } from '../model/frontmatter.js';
import { normalizeProse, readEntity, readDeltaFiles } from '../model/parser.js';
import type { ModelElement } from '../model/types.js';
import { serializeContract } from '../model/serializer.js';
import { containsShallOrMust } from '../parsers/section-text.js';

export interface ChangeDeltaValidationContext {
  projectRoot?: string;
  allowAlreadyApplied?: boolean;
  files?: ReadonlyMap<string, string>;
  hasUnreadableUnits?: boolean;
}

export class Validator {
  private strictMode: boolean;

  constructor(strictMode: boolean = false) {
    this.strictMode = strictMode;
  }

  /**
   * Notation-level validation of the Section deltas carried by the change's Element units.
   * Identity resolution against the Formal model belongs to `applySemanticDelta`, not here.
   */
  async validateChangeDeltaSpecs(changeDir: string, context?: ChangeDeltaValidationContext): Promise<ValidationReport> {
    const issues: ValidationIssue[] = [];
    const missingHeaderSpecs: string[] = [];
    const emptySectionSpecs: Array<{ path: string; sections: string[] }> = [];
    const files = context?.files ?? await readDeltaFiles(changeDir);

    for (const [entryPath, unit, bodyStartLine] of elementDeltaUnits(files)) {
      const plan = parseDeltaSpec(unit);
      const fileLine = (line: number) => bodyStartLine + line - 1;
      const sectionNames: string[] = [];
      if (plan.sectionPresence.added) sectionNames.push('## ADDED Sections');
      if (plan.sectionPresence.modified) sectionNames.push('## MODIFIED Sections');
      if (plan.sectionPresence.removed) sectionNames.push('## REMOVED Sections');
      const hasSections = sectionNames.length > 0;
      const hasEntries = plan.added.length + plan.modified.length + plan.removed.length > 0;
      for (const bodyLine of plan.malformedOperationLines) {
        const line = fileLine(bodyLine);
        issues.push({ level: 'ERROR', path: entryPath, line, message: `Expected a named ## Section operation header at line ${line}` });
      }
      for (const bodyLine of plan.malformedSectionLines) {
        const line = fileLine(bodyLine);
        issues.push({ level: 'ERROR', path: entryPath, line, message: `Malformed Section header at line ${line}; use ### Section: <name>` });
      }
      for (const bodyLine of plan.unscopedContentLines) {
        const line = fileLine(bodyLine);
        issues.push({ level: 'ERROR', path: entryPath, line, message: `Content at line ${line} is outside a Section operation` });
      }
      for (const bodyLine of plan.removedContentLines) {
        const line = fileLine(bodyLine);
        issues.push({ level: 'ERROR', path: entryPath, line, message: `REMOVED Sections may only name a Section (line ${line})` });
      }
      for (const { name, line } of plan.unscopedSections) issues.push({
        level: 'ERROR', path: entryPath, line: fileLine(line),
        message: `Section "${name}" is outside an ADDED, MODIFIED or REMOVED Sections block`,
      });
      for (const { name, line } of plan.unsupportedSections) issues.push({
        level: 'ERROR', path: entryPath, line: fileLine(line),
        message: `${name} is unsupported. Use ADDED, MODIFIED or REMOVED Sections. For a rename, use REMOVED old Section plus ADDED new Section.`,
      });
      if (!hasEntries) {
        if (hasSections) emptySectionSpecs.push({ path: entryPath, sections: sectionNames });
        else missingHeaderSpecs.push(entryPath);
      }

      const addedNames = new Set<string>();
      const modifiedNames = new Set<string>();
      const removedNames = new Set<string>();

      this.collectSectionNames(plan.added, 'ADDED', addedNames, entryPath, issues);
      this.collectSectionNames(plan.modified, 'MODIFIED', modifiedNames, entryPath, issues);

      // Validate REMOVED (names only)
      for (const name of plan.removed) {
        const key = normalizeSectionName(name);
        if (removedNames.has(key)) {
          issues.push({ level: 'ERROR', path: entryPath, message: `Duplicate Section in REMOVED: "${name}"` });
        } else {
          removedNames.add(key);
        }
      }

      // Cross-section conflicts within the same unit
      for (const n of modifiedNames) {
        if (removedNames.has(n)) {
          issues.push({ level: 'ERROR', path: entryPath, message: `Section present in both MODIFIED and REMOVED: "${n}"` });
        }
        if (addedNames.has(n)) {
          issues.push({ level: 'ERROR', path: entryPath, message: `Section present in both MODIFIED and ADDED: "${n}"` });
        }
      }
      for (const n of addedNames) {
        if (removedNames.has(n)) {
          issues.push({ level: 'ERROR', path: entryPath, message: `Section present in both ADDED and REMOVED: "${n}"` });
        }
      }
    }

    for (const { path: specPath, sections } of emptySectionSpecs) {
      issues.push({
        level: 'ERROR',
        path: specPath,
        message: `Delta sections ${this.formatSectionList(sections)} were found, but no Section entries parsed. Ensure each section includes at least one "### Section:" block (REMOVED may use bullet list syntax).`,
      });
    }
    for (const path of missingHeaderSpecs) {
      issues.push({
        level: 'ERROR',
        path,
        message: 'No delta sections found. Add headers such as "## ADDED Sections" to the Element delta unit.',
      });
    }

    if (!context?.allowAlreadyApplied && !context?.hasUnreadableUnits && files.size === 0 && !await declaresExplicitNoDelta(changeDir)) {
      issues.push({ level: 'ERROR', path: 'file', message: this.enrichTopLevelError('change', VALIDATION_MESSAGES.CHANGE_NO_DELTAS) });
    }

    return this.createReport(issues);
  }

  /** Element Contract validation over the IR; the Contract is the `## Specification` section alone. */
  validateElementContract(element: ModelElement, unitPath: string): ValidationReport {
    const issues: ValidationIssue[] = [];
    if (element.sections.length === 0) {
      issues.push({ level: 'ERROR', path: unitPath, identity: element.declaration.identity,
        message: `${VALIDATION_MESSAGES.CONTRACT_NO_SECTIONS}. ${CONTRACT_STRUCTURE_GUIDANCE}` });
    }
    const prose = extractContractProse(serializeContract(element));
    for (const section of element.sections) {
      const identity = `${element.declaration.identity}#${section.name}`;
      const text = prose.get(section.name) ?? '';
      if (!containsShallOrMust(text)) {
        const requirement = text ? VALIDATION_MESSAGES.SECTION_NO_SHALL : VALIDATION_MESSAGES.SECTION_EMPTY;
        issues.push({ level: 'ERROR', path: unitPath, identity, message: `Section "${section.name}": ${requirement}. ${SECTION_PROSE_EXAMPLE}` });
      }
      if (section.body.length > MAX_SECTION_TEXT_LENGTH) {
        issues.push({ level: 'INFO', path: unitPath, identity, message: `Section "${section.name}": ${VALIDATION_MESSAGES.SECTION_TOO_LONG}` });
      }
    }
    return this.createReport(issues);
  }

  private enrichTopLevelError(itemId: string, baseMessage: string): string {
    const msg = baseMessage.trim();
    if (msg === VALIDATION_MESSAGES.CHANGE_NO_DELTAS) {
      return `${msg}. ${VALIDATION_MESSAGES.GUIDE_NO_DELTAS}`;
    }
    return msg;
  }

  private createReport(issues: ValidationIssue[]): ValidationReport {
    const errors = issues.filter(i => i.level === 'ERROR').length;
    const warnings = issues.filter(i => i.level === 'WARNING').length;
    const info = issues.filter(i => i.level === 'INFO').length;
    
    const valid = this.strictMode 
      ? errors === 0 && warnings === 0
      : errors === 0;
    
    return {
      valid,
      issues,
      summary: {
        errors,
        warnings,
        info,
      },
    };
  }

  isValid(report: ValidationReport): boolean {
    return report.valid;
  }

  private collectSectionNames(
    blocks: SectionBlock[],
    section: 'ADDED' | 'MODIFIED',
    seenNames: Set<string>,
    entryPath: string,
    issues: ValidationIssue[],
  ): void {
    for (const block of blocks) {
      const key = normalizeSectionName(block.name);

      if (seenNames.has(key)) {
        issues.push({ level: 'ERROR', path: entryPath, message: `Duplicate Section in ${section}: "${block.name}"` });
      } else {
        seenNames.add(key);
      }
    }
  }

  private formatSectionList(sections: string[]): string {
    if (sections.length === 0) return '';
    if (sections.length === 1) return sections[0];
    const head = sections.slice(0, -1);
    const last = sections[sections.length - 1];
    return `${head.join(', ')} and ${last}`;
  }
}

/** `.delta-noop` is the explicit declaration that a Change intentionally carries no Semantic Delta. */
async function declaresExplicitNoDelta(changeDir: string): Promise<boolean> {
  return fs.lstat(path.join(changeDir, '.delta-noop')).then(stat => stat.isFile()).catch(() => false);
}

/** Section notation applies by declared entity, independent of which partition holds the unit. */
function elementDeltaUnits(files: ReadonlyMap<string, string>): Array<[string, string, number]> {
  return [...files].flatMap(([file, content]): Array<[string, string, number]> => {
    const split = splitFrontmatter(content);
    return split.ok && readEntity(split.data) === 'element-declaration'
      && normalizeProse(split.body) !== '' ? [[file, split.body, split.bodyStartLine]] : [];
  });
}
