import { readSectionMarkdown } from './section-text.js';

export interface SectionBlock {
  headerLine: string; // e.g., '### Section: Something'
  name: string; // e.g., 'Something'
  raw: string; // full block including headerLine and following content
  body: { lines: string[]; acceptanceCases: ReadonlyMap<number, string> };
}

export interface SpecificationSectionParts {
  before: string;
  headerLine: string; // empty when the Specification is absent
  preamble: string; // content between headerLine and the first Section block
  bodyBlocks: SectionBlock[]; // parsed Section blocks in order
  after: string;
}

export function normalizeSectionName(name: string): string {
  return name.trim();
}

const SPECIFICATION_HEADER = /^ {0,3}##[ \t]+Specification[ \t]*$/i;
const SECTION_HEADER = /^ {0,3}###[ \t]+Section:(.*)$/;
const SECTION_LIKE = /^ {0,3}###\s*Section:/;
const REMOVED_BULLET_PREFIX = /^ {0,3}-[ \t]+`?###[ \t]+Section:/;
const OVER_INDENTED_OPERATION = /^(?: {4}|[ \t]*\t)[ \t]*##[ \t]+\S.*[ \t]+Sections[ \t]*#*[ \t]*$/i;

function sectionName(raw: string | undefined): string | undefined {
  const name = raw?.trim();
  return name && !/(?:^|[ \t])#+$/.test(name) ? name : undefined;
}

function normalizeLineEndings(content: string): string {
  return content.replace(/\r\n?/g, '\n');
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
    name,
    raw: lines.slice(start, end).join('\n').trim(),
    body: {
      lines: lines.slice(start + 1, end),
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
  let end = lines.length;
  if (header !== undefined) {
    for (const [line, heading] of headings) {
      if (line <= header) continue;
      if (heading.depth <= 2) {
        end = line;
        break;
      }
      const name = heading.depth === 3 ? sectionName(lines[line].match(SECTION_HEADER)?.[1]) : undefined;
      if (name === undefined) continue;
      const previous = sections.at(-1);
      if (previous) previous.end = line;
      sections.push({ name, start: line, end });
    }
    const last = sections.at(-1);
    if (last) last.end = end;
  }
  return { lines, markdown, header, sections, end };
}

export function extractSpecificationSection(content: string): SpecificationSectionParts {
  const { lines, markdown, header, sections, end } = specificationLayout(content);
  if (header === undefined) return { before: content, headerLine: '', preamble: '', bodyBlocks: [], after: '' };
  return {
    before: lines.slice(0, header).join('\n'),
    headerLine: lines[header],
    preamble: lines.slice(header + 1, sections[0]?.start ?? end).join('\n'),
    bodyBlocks: sections.map(range => makeSectionBlock(lines, markdown, range.start, range.end, range.name)),
    after: lines.slice(end).join('\n'),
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

export interface DeltaPlan {
  added: SectionBlock[];
  modified: SectionBlock[];
  removed: string[]; // Section titles
  unsupportedSections: string[];
  duplicateSections: string[];
  unscopedSections: string[];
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
  const added = sections.find(([title]) => title.toLowerCase() === 'added sections');
  const modified = sections.find(([title]) => title.toLowerCase() === 'modified sections');
  const seen = new Set<string>();
  const duplicateSections: string[] = [];
  const unsupportedSections: string[] = [];
  for (const [title] of sections) {
    const key = title.toLowerCase();
    if (!/^(added|modified|removed) sections$/.test(key)) {
      unsupportedSections.push(title);
      continue;
    }
    if (seen.has(key)) duplicateSections.push(title);
    seen.add(key);
  }
  return {
    added: added?.[1] ?? [],
    modified: modified?.[1] ?? [],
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

function splitTopLevelSections(content: string): {
  sections: Array<[string, SectionBlock[]]>;
  removed: string[];
  unscopedSections: string[];
  malformedOperationLines: number[];
  malformedSectionLines: number[];
  unscopedContentLines: number[];
  removedContentLines: number[];
} {
  const lines = content.split('\n');
  const sections: Array<[string, SectionBlock[]]> = [];
  const removed: string[] = [];
  const unscopedSections: string[] = [];
  const malformedOperationLines: number[] = [];
  const malformedSectionLines: number[] = [];
  const unscopedContentLines: number[] = [];
  const removedContentLines: number[] = [];
  const markdown = readSectionMarkdown(lines);
  const { headings, literal, removalItems } = markdown;
  let block: [string, SectionBlock[]] | undefined;
  let section: { start: number; name: string } | undefined;
  const finishSection = (end: number) => {
    if (section && block) block[1].push(makeSectionBlock(lines, markdown, section.start, end, section.name));
    section = undefined;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    const heading = headings.get(i);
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
      block = title ? [title, []] : undefined;
      if (block) sections.push(block);
      else if (heading.depth === 1) unscopedContentLines.push(i + 1);
      else malformedOperationLines.push(i + 1);
      continue;
    }
    const operation = block?.[0].toLowerCase();
    const sectionHeader = heading?.depth === 3 ? line.match(SECTION_HEADER) : null;
    if (sectionHeader || (!literal[i] && SECTION_LIKE.test(line))) {
      finishSection(i);
      const name = sectionName(sectionHeader?.[1]);
      if (!name) malformedSectionLines.push(i + 1);
      else if (!block) unscopedSections.push(name);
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
