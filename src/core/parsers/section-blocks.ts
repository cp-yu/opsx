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

export function normalizeSectionName(name: string): string {
  return name.trim();
}

const SPECIFICATION_HEADER = /^ {0,3}##[ \t]+Specification[ \t]*$/i;
const SECTION_HEADER = /^ {0,3}###[ \t]+Section:(.*)$/;
const SECTION_LIKE = /^ {0,3}###\s*Section:/;
const REMOVED_BULLET_PREFIX = /^ {0,3}-[ \t]+`?###[ \t]+Section:/;
const SETEXT_OPERATION = /^\s*(?:ADDED|MODIFIED|REMOVED|RENAMED)[ \t]+Sections\s*$/i;
const OVER_INDENTED_OPERATION = /^(?: {4}|[ \t]*\t)[ \t]*##[ \t]+\S.*[ \t]+Sections[ \t]*#*[ \t]*$/i;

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

export function trimMarkdownEdges(lines: string[], ownedWhitespace: boolean[], start: number, end: number): string {
  const isSeparator = (line: number) => !ownedWhitespace[line] && /^[ \t]*$/.test(lines[line]);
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
export function extractContractProse(content: string): Map<string, string> {
  const { markdown, sections } = specificationLayout(content);
  const paragraphs = markdown.proseByLine();
  return new Map(sections.map(({ name, start, end }) => {
    const prose: string[] = [];
    for (let line = start + 1; line < end && !markdown.acceptanceCases.has(line); line++) {
      const paragraph = paragraphs.get(line);
      if (paragraph !== undefined) prose.push(paragraph);
    }
    return [name, prose.join('\n').trim()];
  }));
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
  sectionPresence: {
    added: boolean;
    modified: boolean;
    removed: boolean;
  };
}

/**
 * Parse a delta-formatted change unit into a DeltaPlan with raw blocks.
 */
export function parseDeltaSpec(content: string): DeltaPlan {
  const normalized = normalizeLineEndings(content);
  const { sections, removed, unscopedSections, malformedOperationLines, malformedSectionLines, unscopedContentLines, removedContentLines } = splitTopLevelSections(normalized);
  const added = sections.find(({ name }) => name.toLowerCase() === 'added sections');
  const modified = sections.find(({ name }) => name.toLowerCase() === 'modified sections');
  const seen = new Set<string>();
  const duplicateSections: NamedMarker[] = [];
  const unsupportedSections: NamedMarker[] = [];
  for (const { name, line } of sections) {
    const key = name.toLowerCase();
    if (!/^(added|modified|removed) sections$/.test(key)) {
      unsupportedSections.push({ name, line });
      continue;
    }
    if (seen.has(key)) duplicateSections.push({ name, line });
    seen.add(key);
  }
  return {
    added: added?.blocks ?? [],
    modified: modified?.blocks ?? [],
    removed,
    unsupportedSections,
    duplicateSections,
    unscopedSections,
    malformedOperationLines,
    malformedSectionLines,
    unscopedContentLines,
    removedContentLines,
    sectionPresence: {
      added: added !== undefined,
      modified: modified !== undefined,
      removed: seen.has('removed sections'),
    },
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
  const { headings, literal, removalItems } = markdown;
  let block: OperationBlock | undefined;
  let section: { start: number; name: string } | undefined;
  const finishSection = (end: number) => {
    if (section && block) block.blocks.push(makeSectionBlock(lines, markdown, section.start, end, section.name));
    section = undefined;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const heading = headings.get(i);
    if (heading && heading.end > i && section && !lines.slice(i, heading.end).some(text => SETEXT_OPERATION.test(text))) {
      i = heading.end;
      continue;
    }
    if ((heading && heading.end > i) || (!literal[i] && OVER_INDENTED_OPERATION.test(line))) {
      finishSection(i);
      malformedOperationLines.push(i + 1);
      block = undefined;
      i = heading?.end ?? i;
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
      else if (operation === 'removed sections') removed.push(name);
      else if (operation === 'added sections' || operation === 'modified sections') section = { start: i, name };
    } else if (operation === 'removed sections') {
      const prefix = line.match(REMOVED_BULLET_PREFIX)?.[0];
      if (!prefix || !removalItems.has(i)) removedContentLines.push(i + 1);
      else {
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
