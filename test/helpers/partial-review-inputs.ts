import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, readlinkSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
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
  const readInputs = (dir: string, paths: string[], includeUntracked: boolean, committed = false) => {
    const inputs = new Map<string, { mode: string; bytes?: Buffer }>();
    // Resolve Git metadata in the enclosing checkout, including for a path inside a submodule.
    const modesByDirectory = new Map<string, Map<string, string>>();
    function trackedMode(path: string) {
      const parent = dirname(path);
      let modes = modesByDirectory.get(parent);
      if (!modes) {
        const entries = nulPaths(committed
          ? git('-C', parent, 'ls-tree', '-z', 'HEAD')
          : git('-C', parent, 'ls-files', '--stage', '-z'));
        modes = new Map(entries.map(entry => [entry.slice(entry.indexOf('\t') + 1), entry.split(' ', 1)[0]]));
        modesByDirectory.set(parent, modes);
      }
      return modes.get(basename(path));
    }
    function decodeName(raw: Buffer, context: string) {
      const name = raw.toString('utf8');
      if (!Buffer.from(name, 'utf8').equals(raw)) {
        throw new Error(`Cannot represent input name losslessly: ${context}`);
      }
      return name;
    }
    function followLink(name: string, suffix = '') {
      const path = join(dir, name);
      inputs.set(name, { mode: '120000', bytes: readlinkSync(path, { encoding: 'buffer' }) });
      const target = relative(realpathSync(dir), decodeName(realpathSync(path, { encoding: 'buffer' }), name));
      const segments = target.split(sep);
      if (!target || segments[0] === '..' || segments.includes('.git') || isAbsolute(target)) {
        throw new Error(`Cannot verify link target within checkout: ${name}`);
      }
      visitPath(segments.join('/') + suffix);
    }
    const visited = new Set<string>();
    function visit(name: string) {
      if (visited.has(name)) return;
      visited.add(name);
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
        const rawChildren = readdirSync(path, { encoding: 'buffer' });
        for (const rawChild of rawChildren) {
          const child = decodeName(rawChild, name);
          if (child !== '.git') visit(`${name}/${child}`);
        }
      } else if (includeUntracked || trackedMode(path)) {
        if (stat.isSymbolicLink()) {
          followLink(name);
        } else if (stat.isFile()) {
          const executable = committed || process.platform === 'win32' ? trackedMode(path) === '100755' : Boolean(stat.mode & 0o100);
          inputs.set(name, { mode: executable ? '100755' : '100644', bytes: readFileSync(path) });
        } else {
          throw new Error(`Unsupported input ${name}`);
        }
      }
    }
    function visitPath(name: string) {
      // A selected file inside a submodule also depends on the checkout of each enclosing gitlink.
      for (let pos = name.indexOf('/'); pos >= 0; pos = name.indexOf('/', pos + 1)) {
        const ancestor = name.slice(0, pos);
        const sub = join(dir, ancestor);
        if (lstatSync(sub, { throwIfNoEntry: false })?.isSymbolicLink()) {
          followLink(ancestor, name.slice(pos));
          return;
        }
        if (lstatSync(join(sub, '.git'), { throwIfNoEntry: false })) {
          inputs.set(ancestor + '/', { mode: '160000', bytes: git('-C', sub, 'rev-parse', 'HEAD') });
        }
      }
      visit(name);
    }
    for (const name of paths) visitPath(name);
    return inputs;
  };
  const readGroupInputs = (paths: string[], options: { includeUntracked: boolean }) => readInputs(cwd, paths, options.includeUntracked);
  const checkout = (commit: string) => {
    const path = mkdtempSync(join(root, 'review-'));
    git('worktree', 'add', '--quiet', '--detach', path, commit);
    return path;
  };
  // Materialize only the requested submodules at their parent tree's recorded commits.
  // The test repositories are local and use only Git's built-in checkout conversions.
  const readCommittedInputs = (commit: string, paths: string[]) => {
    const pristine = mkdtempSync(join(root, 'committed-'));
    // A linked worktree would inherit info/attributes. Import only Git objects into a new repository.
    const isolatedGit = (dir: string, ...args: string[]) => execFileSync('git', [
      '-c', 'core.attributesFile=' + devNull, '-c', 'init.templateDir=',
      '-c', 'core.hooksPath=' + join(root, 'no-hooks'), ...args,
    ], {
      cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], env: {
        ...process.env, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: '1', GIT_ATTR_NOSYSTEM: '1',
        GIT_CONFIG_COUNT: '0', GIT_CONFIG_PARAMETERS: undefined,
      },
    });
    function pinnedSubmodules(dir: string, revision: string, prefix: string) {
      for (const entry of nulPaths(isolatedGit(dir, 'ls-tree', '-rz', revision))) {
        if (!entry.startsWith('160000 commit ')) continue;
        const tab = entry.indexOf('\t');
        const name = entry.slice(tab + 1);
        const path = prefix + name;
        if (!paths.some(p => p === path || p.startsWith(path + '/') || path.startsWith(p + '/'))) continue;
        const oid = entry.slice('160000 commit '.length, tab);
        isolatedGit(dir, '-c', 'protocol.file.allow=always', 'submodule', 'update', '--init', '--checkout', '--', name);
        const sub = join(dir, name);
        if (isolatedGit(sub, 'rev-parse', 'HEAD').toString().trim() !== oid) throw new Error(`Unverified gitlink ${path}`);
        pinnedSubmodules(sub, oid, path + '/');
      }
    }
    try {
      isolatedGit(pristine, 'init', '--quiet');
      isolatedGit(pristine, 'fetch', '--quiet', '--no-tags', '--no-recurse-submodules', cwd, commit);
      isolatedGit(pristine, 'checkout', '--quiet', '--detach', commit);
      pinnedSubmodules(pristine, commit, '');
      return readInputs(pristine, paths, true, true);
    } finally {
      rmSync(pristine, { recursive: true, force: true });
    }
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
  const dispatch = (reviewCommit: string, groupCheck: unknown, detachedRoot: string, runXirang: HistoryRead, onRead?: () => void) =>
    dispatchRule.runInNewContext({
      groupCheck, reviewCommit, detachedRoot, implementationRoot: cwd, readCommittedInputs, changeName: 'example', runXirang, isDeepStrictEqual,
      gitAt: (dir: string, ...args: string[]) => git('-C', dir, ...args).toString().trim(),
      readCheckoutInputs: (dir: string, paths: string[], options: { includeUntracked: boolean }) => {
        onRead?.();
        return readInputs(dir, paths, options.includeUntracked);
      },
    });
  const decide = (reviewCommit: string, groupCheck: unknown, prepare?: (path: string) => void) => {
    const path = checkout(reviewCommit);
    prepare?.(path);
    return dispatch(reviewCommit, groupCheck, path, dir => ({ cwd: dir, exitCode: 0, output: { record: { reviews: [] } } })).action;
  };
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { cwd, git, capture, checkout, dispatch, decide, files, changeDir, evidencePaths, initialize, cleanup };
}
