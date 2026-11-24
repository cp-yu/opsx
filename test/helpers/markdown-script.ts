import { Script } from 'node:vm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

/** Find the executable example even when its fence is nested in a list or quote. */
export function markdownScript(markdown: string, binding: RegExp): Script {
  const tree = unified().use(remarkParse).parse(markdown);
  type Node = typeof tree | (typeof tree.children)[number];
  function find(node: Node): string | undefined {
    if (node.type === 'code' && binding.test(node.value)) return node.value;
    if ('children' in node) {
      for (const child of node.children) {
        const code = find(child);
        if (code !== undefined) return code;
      }
    }
  }
  const code = find(tree);
  if (code === undefined) throw new Error(`Missing decision for ${binding}`);
  return new Script(code);
}
