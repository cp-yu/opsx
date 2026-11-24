import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { markdownScript } from './markdown-script.js';

export function partialReviewFixture(review: string) {
  const captureInputs = markdownScript(review, /\breadGroupInputs\b/);
  const dispatchRule = markdownScript(review, /\brunXirang\b/);
  const root = mkdtempSync(join(tmpdir(), 'xirang-review-inputs-'));
  const cwd = join(root, 'implementation');
  mkdirSync(cwd);
  const git = (...args: string[]) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  const nulPaths = (bytes: Buffer) => bytes.toString().split('\0').filter(Boolean);
  const readInputs = (dir: string, paths: string[], includeUntracked: boolean) => {
    const inputs = new Map<string, { mode: string; bytes?: Buffer }>();
    // Resolve Git metadata in the enclosing checkout, including for a path inside a submodule.
    const modesByDirectory = new Map<string, Map<string, string>>();
    function trackedMode(path: string) {
      const parent = dirname(path);
      let modes = modesByDirectory.get(parent);
      if (!modes) {
        const entries = nulPaths(git('-C', parent, 'ls-files', '--stage', '-z'));
        modes = new Map(entries.map(entry => [entry.slice(entry.indexOf('\t') + 1), entry.split(' ', 1)[0]]));
        modesByDirectory.set(parent, modes);
      }
      return modes.get(basename(path));
    }
    function visit(name: string) {
      if (inputs.has(name)) return;
      const path = join(dir, name);
      const stat = lstatSync(path, { throwIfNoEntry: false });
      if (!stat) return;
      if (stat.isDirectory()) {
        if (trackedMode(path) === '160000') {
          if (!lstatSync(join(path, '.git'), { throwIfNoEntry: false }) || git('-C', path, 'status', '--porcelain').length) {
            throw new Error(`Cannot reproduce submodule ${name}`);
          }
          inputs.set(name, { mode: '160000', bytes: git('-C', path, 'rev-parse', 'HEAD') });
        } else {
          inputs.set(name, { mode: 'directory' });
        }
        for (const child of readdirSync(path)) {
          if (child !== '.git') visit(`${name}/${child}`);
        }
      } else if (includeUntracked || trackedMode(path)) {
        if (stat.isSymbolicLink()) {
          inputs.set(name, { mode: '120000', bytes: readlinkSync(path, { encoding: 'buffer' }) });
        } else if (stat.isFile()) {
          const executable = process.platform === 'win32' ? trackedMode(path) === '100755' : Boolean(stat.mode & 0o100);
          inputs.set(name, { mode: executable ? '100755' : '100644', bytes: readFileSync(path) });
        } else {
          throw new Error(`Unsupported input ${name}`);
        }
      }
    }
    for (const name of paths) visit(name);
    return inputs;
  };
  const readGroupInputs = (paths: string[], options: { includeUntracked: boolean }) => readInputs(cwd, paths, options.includeUntracked);
  const checkout = (commit: string) => {
    const path = mkdtempSync(join(root, 'review-'));
    git('worktree', 'add', '--quiet', '--detach', path, commit);
    return path;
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
  type HistoryRead = (dir: string, args: string[]) => { cwd: string; exitCode: number; output: unknown };
  const dispatch = (reviewCommit: string, groupCheck: unknown, detachedRoot: string, runXirang: HistoryRead) =>
    dispatchRule.runInNewContext({
      groupCheck, reviewCommit, detachedRoot, implementationRoot: cwd, changeName: 'example', runXirang, isDeepStrictEqual,
      gitAt: (dir: string, ...args: string[]) => git('-C', dir, ...args).toString().trim(),
      readCheckoutInputs: (dir: string, paths: string[], options: { includeUntracked: boolean }) => readInputs(dir, paths, options.includeUntracked),
    });
  const decide = (reviewCommit: string, groupCheck: unknown, prepare?: (path: string) => void) => {
    const path = checkout(reviewCommit);
    prepare?.(path);
    return dispatch(reviewCommit, groupCheck, path, dir => ({ cwd: dir, exitCode: 0, output: { record: { reviews: [] } } })).action;
  };
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { cwd, git, capture, checkout, dispatch, decide, files, changeDir, evidencePaths, initialize, cleanup };
}
