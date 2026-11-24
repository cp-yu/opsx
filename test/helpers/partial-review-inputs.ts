import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { markdownScript } from './markdown-script.js';

export function partialReviewFixture(review: string) {
  const captureInputs = markdownScript(review, /\breadGroupInputs\b/);
  const compareInputs = markdownScript(review, /\breadTreeInputs\b/);
  const root = mkdtempSync(join(tmpdir(), 'xirang-review-inputs-'));
  const cwd = join(root, 'implementation');
  mkdirSync(cwd);
  const git = (...args: string[]) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  const nulPaths = (bytes: Buffer) => bytes.toString().split('\0').filter(Boolean);
  const indexed = (dir: string, paths: string[]) => {
    const entries = nulPaths(git('-C', dir, 'ls-files', '--stage', '-z', '--', ...paths));
    return new Map(entries.map(entry => {
      const tab = entry.indexOf('\t');
      const [mode, oid] = entry.slice(0, tab).split(' ');
      return [entry.slice(tab + 1), { mode, oid }];
    }));
  };
  const readGroupInputs = (paths: string[], options: { includeUntracked: boolean }) => {
    const tracked = indexed(cwd, paths);
    const names = new Set(tracked.keys());
    if (options.includeUntracked) {
      for (const name of nulPaths(git('ls-files', '-z', '--others', '--', ...paths))) names.add(name);
    }
    const inputs = new Map<string, { mode: string; bytes: Buffer }>();
    for (const name of names) {
      const path = join(cwd, name);
      const stat = lstatSync(path, { throwIfNoEntry: false });
      if (!stat) continue;
      if (tracked.get(name)?.mode === '160000' && stat.isDirectory()) {
        if (git('-C', path, 'rev-parse', '--show-prefix').toString().trim() || git('-C', path, 'status', '--porcelain').length) {
          throw new Error(`Cannot reproduce submodule ${name}`);
        }
        inputs.set(name, { mode: '160000', bytes: git('-C', path, 'rev-parse', 'HEAD') });
      } else if (stat.isSymbolicLink()) {
        inputs.set(name, { mode: '120000', bytes: readlinkSync(path, { encoding: 'buffer' }) });
      } else if (stat.isFile()) {
        const executable = process.platform === 'win32' ? tracked.get(name)?.mode === '100755' : Boolean(stat.mode & 0o100);
        inputs.set(name, { mode: executable ? '100755' : '100644', bytes: readFileSync(path) });
      } else {
        throw new Error(`Unsupported input ${name}`);
      }
    }
    return inputs;
  };
  const readTreeInputs = (tree: string, paths: string[]) => {
    const checkout = mkdtempSync(join(root, 'review-'));
    // Use the selected tree's attributes and index, even when live attributes differ.
    git('worktree', 'add', '--quiet', '--detach', '--no-checkout', checkout, 'HEAD');
    git('-C', checkout, 'read-tree', '--reset', '-u', tree);
    return new Map([...indexed(checkout, paths)].map(([name, { mode, oid }]) => {
      const path = join(checkout, name);
      if (mode === '160000') return [name, { mode, bytes: Buffer.from(oid + '\n') }];
      const bytes = mode === '120000' ? readlinkSync(path, { encoding: 'buffer' }) : readFileSync(path);
      return [name, { mode, bytes }];
    }));
  };
  const changeDir = '.xirang/changes/example';
  const modelPaths = ['.xirang/model/elements/goal.md'];
  const evidencePaths = ['src/evidence.ts'];
  const files = [
    ...['.apply-isolation.json', 'proposal.md', 'design.md', 'tasks.md', 'metamodel/kind.yaml',
      'elements/goal.md', 'relationships/edge.yaml', 'views/view.yaml'].map(name => `${changeDir}/${name}`),
    ...modelPaths, ...evidencePaths,
  ];
  const initialize = () => {
    git('init', '-q');
    git('config', 'user.name', 'fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'commit.gpgSign', 'false');
    for (const name of files) {
      mkdirSync(dirname(join(cwd, name)), { recursive: true });
      writeFileSync(join(cwd, name), 'reviewed');
    }
  };
  const capture = (tasksApplicable = true) => captureInputs.runInNewContext({
    changeDir, modelPaths, evidencePaths, tasksApplicable, readGroupInputs,
  });
  const decide = (reviewCommit: string, groupCheck: unknown) => compareInputs.runInNewContext({
    groupCheck, reviewCommit, readTreeInputs, git: (...args: string[]) => git(...args).toString().trim(), isDeepStrictEqual,
  });
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { cwd, git, capture, decide, files, changeDir, evidencePaths, initialize, cleanup };
}
