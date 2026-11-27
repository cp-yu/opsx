import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

export const GUIDANCE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'guidance');

export function readGuidanceSource(relativePath: string, root = GUIDANCE_DIR) {
  const sourcePath = path.resolve(root, relativePath);
  const relative = path.relative(root, sourcePath);
  if (!relative || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`Guidance source is outside its directory: ${sourcePath}`);
  }
  try {
    const source = readFileSync(sourcePath, 'utf8');
    const match = /^---\r?\n([\s\S]*?)^---\r?\n/m.exec(source);
    if (!match || match.index !== 0) throw new Error('Missing YAML frontmatter');
    // The last newline delimits the source file, not the delivered body.
    const body = source.slice(match[0].length).replace(/\r?\n$/, '');
    return { sourcePath, frontmatter: parseYaml(match[1]) as unknown, body };
  } catch (error) {
    throw new Error(`Cannot read guidance source '${sourcePath}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

type PlaceholderManifest = Readonly<Record<string, () => string>>;

export function assembleGuidance(
  { body, sourcePath }: { body: string; sourcePath: string },
  manifest: PlaceholderManifest,
  used?: Set<string>,
): string {
  return body.replace(/^[\t ]*\{\{([a-z][a-z0-9-]*)\}\}$/gm, (whole, name: string) => {
    if (!Object.hasOwn(manifest, name)) throw new Error(`Unknown guidance placeholder '${name}' in '${sourcePath}'`);
    used?.add(name);
    return whole.slice(0, whole.indexOf('{{')) + manifest[name]();
  });
}
