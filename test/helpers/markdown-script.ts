import { Script } from 'node:vm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

export function markdownCodeBlocks(markdown: string, language?: string, id?: string): string[] {
  const tree = unified().use(remarkParse).parse(markdown);
  type Node = typeof tree | (typeof tree.children)[number];
  function collect(node: Node): string[] {
    if (node.type === 'code' && (!language || node.lang?.toLowerCase() === language) && (!id || node.meta?.trim() === id)) return [node.value];
    return 'children' in node ? node.children.flatMap(collect) : [];
  }
  return collect(tree);
}

export function markdownScript(markdown: string, binding: RegExp): Script {
  const code = markdownCodeBlocks(markdown).find(value => binding.test(value));
  if (code === undefined) throw new Error(`Missing decision for ${binding}`);
  return new Script(code);
}

export function markdownDecision(markdown: string, id: string): Script {
  const [code, duplicate] = markdownCodeBlocks(markdown, undefined, id);
  if (!code || duplicate !== undefined) throw new Error(`Expected exactly one decision for ${id}`);
  return new Script(code);
}
