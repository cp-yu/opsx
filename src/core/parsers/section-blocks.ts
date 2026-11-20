import { readSectionMarkdown } from './section-text.js';

export interface SectionBlock {
  headerLine: string; // e.g., '### Section: Something'
  line: number; // one-based within the Markdown body
  name: string; // e.g., 'Something'
  raw: string; // full block including headerLine and following content
  body: { lines: string[]; ownedWhitespace: boolean[]; acceptanceCases: ReadonlyMap<number, string> };
}

export interface SpecificationSectionParts {
  before: string;
  headerLine: string; // empty when the Specification is absent
  preamble: string; // content between headerLine and the first Section block
  bodyBlocks: SectionBlock[]; // parsed Section blocks in order
  after: string;
  malformedSectionLines: number[];
}

const SPECIFICATION_HEADER = /^ {0,3}##[ \t]+Specification[ \t]*$/i;
const SECTION_HEADER = /^ {0,3}###[ \t]+Section:(.*)$/s;
const SECTION_LIKE = /^ {0,3}###\s*Section:/;
const REMOVED_BULLET_PREFIX = /^ {0,3}-[ \t]+`?###[ \t]+Section:/;
const SETEXT_OPERATION = /^\s*(?:ADDED|MODIFIED|REMOVED|RENAMED)[ \t]+Sections\s*$/i;

function sectionName(raw: string | undefined): string | undefined {
  const name = raw?.trim();
  return name && !/(?:^|[ \t])#+$/.test(name) ? name : undefined;
}

/** Undefined means prose or literal content; an empty name means a malformed Section marker. */
function sectionMarker(line: string, index: number, { headings, literal }: ReturnType<typeof readSectionMarkdown>): string | undefined {
  if (literal[index] || !SECTION_LIKE.test(line)) return undefined;
  return headings.get(index)?.depth === 3 ? sectionName(line.match(SECTION_HEADER)?.[1]) ?? '' : '';
}

function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n?/g, '\n');
}

/** Markdown blank lines contain only spaces or tabs; other Unicode whitespace can be a paragraph. */
export function isMarkdownBlank(content: string): boolean {
  return !/[^ \t\r\n]/.test(content);
}

export function trimMarkdownEdges(lines: string[], ownedWhitespace: boolean[], start: number, end: number): string {
  const isSeparator = (line: number) => !ownedWhitespace[line] && isMarkdownBlank(lines[line]);
  while (start < end && isSeparator(start)) start++;
  while (end > start && isSeparator(end - 1)) end--;
  return lines.slice(start, end).join('\n');
}

function makeSectionBlock(lines: string[], markdown: ReturnType<typeof readSectionMarkdown>, start: number, end: number, name: string): SectionBlock {
  const headerLine = lines[start];
  const acceptanceCases = new Map<number, string>();
  for (let i = start + 1; i < end; i++) {
    const title = markdown.acceptanceCases.get(i);
    if (title !== undefined) acceptanceCases.set(i - start - 1, title);
  }
  return {
    headerLine,
    line: start + 1,
    name,
    raw: trimMarkdownEdges(lines, markdown.ownedWhitespace, start, end),
    body: {
      lines: lines.slice(start + 1, end),
      ownedWhitespace: markdown.ownedWhitespace.slice(start + 1, end),
      acceptanceCases,
    },
  };
}

function specificationLayout(content: string) {
  const lines = normalizeLineEndings(content).split('\n');
  const markdown = readSectionMarkdown(lines);
  const { headings } = markdown;
  const header = [...headings].find(([line, { depth, end }]) =>
    depth === 2 && end === line && SPECIFICATION_HEADER.test(lines[line]))?.[0];
  const sections: Array<{ name: string; start: number; end: number }> = [];
  const malformedSectionLines: number[] = [];
  const end = header === undefined ? lines.length : [...headings].find(([line, heading]) =>
    line > header && heading.depth <= 2 && heading.end === line)?.[0] ?? lines.length;
  let current: typeof sections[number] | undefined;
  if (header !== undefined) {
    for (let line = header + 1; line < end; line++) {
      const name = sectionMarker(lines[line], line, markdown);
      if (name === undefined) continue;
      if (current) current.end = line;
      if (name === '') {
        malformedSectionLines.push(line + 1);
        current = undefined;
      } else {
        current = { name, start: line, end };
        sections.push(current);
      }
    }
  }
  return { lines, markdown, header, sections, end, malformedSectionLines };
}

export function extractSpecificationSection(content: string): SpecificationSectionParts {
  const { lines, markdown, header, sections, end, malformedSectionLines } = specificationLayout(content);
  if (header === undefined) return { before: content, headerLine: '', preamble: '', bodyBlocks: [], after: '', malformedSectionLines };
  return {
    before: lines.slice(0, header).join('\n'),
    headerLine: lines[header],
    preamble: lines.slice(header + 1, Math.min(sections[0]?.start ?? end, (malformedSectionLines[0] ?? end + 1) - 1)).join('\n'),
    bodyBlocks: sections.map(range => makeSectionBlock(lines, markdown, range.start, range.end, range.name)),
    after: lines.slice(end).join('\n'),
    malformedSectionLines,
  };
}

/** Resolve Markdown reference links with the whole Contract, then project each Section's own prose. */
export function extractContractProse(content: string): string[] {
  const { markdown, sections } = specificationLayout(content);
  const projectProse = markdown.projectProse();
  return sections.map(({ start, end }) => {
    let proseEnd = start + 1;
    while (proseEnd < end && !markdown.acceptanceCases.has(proseEnd)) proseEnd++;
    return projectProse(start + 1, proseEnd);
  });
}

interface NamedMarker {
  name: string;
  line: number;
}

export interface DeltaPlan {
  added: SectionBlock[];
  modified: SectionBlock[];
  removed: string[]; // Section titles
  unsupportedSections: NamedMarker[];
  duplicateSections: NamedMarker[];
  unscopedSections: NamedMarker[];
  malformedOperationLines: number[];
  malformedSectionLines: number[];
  unscopedContentLines: number[];
  removedContentLines: number[];
  operationLines: Partial<Record<'added' | 'modified' | 'removed', number>>;
}

/**
 * Parse a delta-formatted change unit into a DeltaPlan with raw blocks.
 */
export function parseDeltaSpec(content: string): DeltaPlan {
  const normalized = normalizeLineEndings(content);
  const { sections, removed, unscopedSections, malformedOperationLines, malformedSectionLines, unscopedContentLines, removedContentLines } = splitTopLevelSections(normalized);
  const operationLines: DeltaPlan['operationLines'] = {};
  const duplicateSections: NamedMarker[] = [];
  const unsupportedSections: NamedMarker[] = [];
  for (const { name, line } of sections) {
    const key = name.toLowerCase();
    const operation = (['added', 'modified', 'removed'] as const).find(op => key === `${op} sections`);
    if (!operation) {
      unsupportedSections.push({ name, line });
      continue;
    }
    if (operationLines[operation]) duplicateSections.push({ name, line });
    else operationLines[operation] = line;
  }
  return {
    added: sections.flatMap(({ name, blocks }) => name.toLowerCase() === 'added sections' ? blocks : []),
    modified: sections.flatMap(({ name, blocks }) => name.toLowerCase() === 'modified sections' ? blocks : []),
    removed,
    unsupportedSections,
    duplicateSections,
    unscopedSections,
    malformedOperationLines,
    malformedSectionLines,
    unscopedContentLines,
    removedContentLines,
    operationLines,
  };
}

interface OperationBlock extends NamedMarker {
  blocks: SectionBlock[];
}

function splitTopLevelSections(content: string): {
  sections: OperationBlock[];
  removed: string[];
  unscopedSections: NamedMarker[];
  malformedOperationLines: number[];
  malformedSectionLines: number[];
  unscopedContentLines: number[];
  removedContentLines: number[];
} {
  const lines = content.split('\n');
  const sections: OperationBlock[] = [];
  const removed: string[] = [];
  const unscopedSections: NamedMarker[] = [];
  const malformedOperationLines: number[] = [];
  const malformedSectionLines: number[] = [];
  const unscopedContentLines: number[] = [];
  const removedContentLines: number[] = [];
  const markdown = readSectionMarkdown(lines);
  const { headings, removalItems } = markdown;
  let block: OperationBlock | undefined;
  let section: { start: number; name: string } | undefined;
  let removalHeading: string | undefined;
  const finishSection = (end: number) => {
    if (section && block) block.blocks.push(makeSectionBlock(lines, markdown, section.start, end, section.name));
    if (removalHeading !== undefined) removed.push(removalHeading);
    section = undefined;
    removalHeading = undefined;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (isMarkdownBlank(line)) continue;
    const heading = headings.get(i);
    if (heading && heading.end > i && section && !SETEXT_OPERATION.test(lines.slice(i, heading.end).join(' '))) {
      i = heading.end;
      continue;
    }
    if (heading && heading.end > i) {
      removalHeading = undefined;
      finishSection(i);
      malformedOperationLines.push(i + 1);
      block = undefined;
      i = heading.end;
      continue;
    }
    if (heading && heading.depth <= 2) {
      finishSection(i);
      const title = heading.depth === 2 ? line.trim().slice(2).trim() : '';
      block = title ? { name: title, line: i + 1, blocks: [] } : undefined;
      if (block) sections.push(block);
      else if (heading.depth === 1) unscopedContentLines.push(i + 1);
      else malformedOperationLines.push(i + 1);
      continue;
    }
    const operation = block?.name.toLowerCase();
    const name = sectionMarker(line, i, markdown);
    if (name !== undefined) {
      finishSection(i);
      if (!name) malformedSectionLines.push(i + 1);
      else if (!block) unscopedSections.push({ name, line: i + 1 });
      else if (operation === 'removed sections') removalHeading = name;
      else if (operation === 'added sections' || operation === 'modified sections') section = { start: i, name };
    } else if (operation === 'removed sections') {
      const prefix = line.match(REMOVED_BULLET_PREFIX)?.[0];
      if (!prefix || !removalItems.has(i)) {
        removalHeading = undefined;
        removedContentLines.push(i + 1);
      } else {
        finishSection(i);
        const name = removedBulletName(line, prefix);
        if (name) removed.push(name);
        else malformedSectionLines.push(i + 1);
      }
    } else if (!block || (!section && (operation === 'added sections' || operation === 'modified sections'))) {
      unscopedContentLines.push(i + 1);
    }
  }
  finishSection(lines.length);
  return { sections, removed, unscopedSections, malformedOperationLines, malformedSectionLines, unscopedContentLines, removedContentLines };
}

function removedBulletName(line: string, prefix: string): string | undefined {
  const name = line.slice(prefix.length).trim();
  return sectionName(prefix.includes('`') ? (name.endsWith('`') ? name.slice(0, -1) : undefined) : name);
}
