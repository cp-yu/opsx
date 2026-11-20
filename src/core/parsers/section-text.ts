import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

const ACCEPTANCE_CASE_HEADER = /^ {0,3}####[ \t]+Acceptance Case:(.*)$/s;
const markdown = unified().use(remarkParse).use(remarkGfm);
type MarkdownNode = ReturnType<typeof markdown.parse>['children'][number];

/** Undefined means no case heading; an empty name means the heading has no title. */
function readAcceptanceCaseHeader(line: string): string | undefined {
  const match = line.match(ACCEPTANCE_CASE_HEADER);
  if (!match) return undefined;
  const title = match[1].trim();
  return /^#+$/.test(title) ? '' : title;
}

export function readSectionMarkdown(lines: string[]) {
  const literal = new Array<boolean>(lines.length).fill(false);
  const ownedWhitespace = new Array<boolean>(lines.length).fill(false);
  const headings = new Map<number, { depth: number; end: number }>();
  const acceptanceCases = new Map<number, string>();
  const removalItems = new Set<number>();
  const source = lines.join('\n');
  const { children } = markdown.parse(source);
  const visit = (node: MarkdownNode, topLevel: boolean, inline: boolean): void => {
    if (!node.position) return;
    const { start, end } = node.position;
    const first = start.line - 1;
    // An exclusive end at column 1 owns no characters on that line.
    const lineLimit = end.column === 1 ? end.line - 1 : end.line;
    if (inline && node.type !== 'text') literal.fill(true, first + 1, lineLimit);
    if (node.type === 'list' || node.type === 'blockquote' || node.type === 'table' || node.type === 'footnoteDefinition') {
      literal.fill(true, first, lineLimit);
    }
    if (node.type === 'code' || (node.type === 'html' && !inline)) {
      ownedWhitespace.fill(true, first, lineLimit);
    }
    if (node.type === 'definition' || node.type === 'code' || (node.type === 'html' && !inline)) {
      literal.fill(true, first, lineLimit);
    } else if (node.type === 'heading') {
      const last = lineLimit - 1;
      // Setext headings remain visible for operation validation, but never contain Section or case markers.
      if (!topLevel || first !== last) literal.fill(true, first, lineLimit);
      if (topLevel) {
        headings.set(first, { depth: node.depth, end: last });
        if (node.depth === 4 && first === last) {
          const title = readAcceptanceCaseHeader(lines[first]);
          if (title !== undefined) acceptanceCases.set(first, title);
        }
      }
    } else if (topLevel && node.type === 'list') {
      for (const item of node.children) {
        const firstBlock = item.children[0];
        const line = item.position?.start.line;
        if (line === undefined || item.children.length !== 1 || firstBlock?.position?.end.line !== line) continue;
        if ((firstBlock.type === 'heading' && firstBlock.depth === 3)
          || (firstBlock.type === 'paragraph' && firstBlock.children.length === 1 && firstBlock.children[0].type === 'inlineCode')) {
          removalItems.add(line - 1);
        }
      }
    }
    if ('children' in node) {
      const childInline = inline || node.type === 'paragraph' || node.type === 'heading';
      node.children.forEach(child => visit(child, false, childInline));
    }
  };
  children.forEach(node => visit(node, true, false));
  return { literal, ownedWhitespace, headings, acceptanceCases, removalItems, projectProse: () => markdownProse(children, source) };
}

/** Whole-word SHALL/MUST detection shared by Contract and Delta validation. */
export function containsShallOrMust(text: string): boolean {
  return /\b(SHALL|MUST)\b/.test(text);
}

/** Only prose contributes, not headings, code, definitions or raw HTML. */
function markdownProse(nodes: MarkdownNode[], source: string): (from: number, to: number) => string {
  const paragraphs = new Map<number, MarkdownNode[]>();
  const footnotes = new Map<string, Extract<MarkdownNode, { type: 'footnoteDefinition' }>>();
  const collect = (node: MarkdownNode): void => {
    if (node.type === 'footnoteDefinition') {
      if (!footnotes.has(node.identifier)) footnotes.set(node.identifier, node);
    } else if ((node.type === 'paragraph' || node.type === 'tableCell') && node.position) {
      const line = node.position.start.line - 1;
      const blocks = paragraphs.get(line);
      if (blocks) blocks.push(node);
      else paragraphs.set(line, [node]);
    } else if (node.type !== 'heading' && 'children' in node) {
      node.children.forEach(collect);
    }
  };
  nodes.forEach(collect);
  const inlineText = (node: MarkdownNode): string => {
    if (node.type === 'text') return node.value;
    const start = node.position?.start.offset;
    // Only an explicitly authored link label can contribute, not a generated autolink label.
    if (node.type === 'link' && (start === undefined || source[start] !== '[')) return ' ';
    if ('children' in node) return node.children.map(inlineText).join('');
    return node.type === 'html' ? '' : ' ';
  };
  return (from, to) => {
    const prose: string[] = [];
    const visited = new Set<string>();
    const contains = (node: MarkdownNode) => node.position && node.position.start.line - 1 >= from
      && node.position.end.line - 1 < to;
    const visit = (node: MarkdownNode): void => {
      if (node.type === 'footnoteReference') {
        const definition = footnotes.get(node.identifier);
        if (definition && contains(definition) && !visited.has(node.identifier)) {
          visited.add(node.identifier);
          definition.children.forEach(visit);
        }
      } else if (node.type !== 'heading' && node.type !== 'footnoteDefinition') {
        if (node.type === 'paragraph' || node.type === 'tableCell') prose.push(inlineText(node));
        if ('children' in node) node.children.forEach(visit);
      }
    };
    for (let line = from; line < to; line++) {
      for (const paragraph of paragraphs.get(line) ?? []) if (contains(paragraph)) visit(paragraph);
    }
    return prose.join('\n').trim();
  };
}
