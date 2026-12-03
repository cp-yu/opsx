import { execFileSync } from 'node:child_process';
import { lstatSync, mkdirSync, mkdtempSync, existsSync, readdirSync, readFileSync, readlinkSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, sep } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { markdownDecision } from './markdown-script.js';

export function partialReviewFixture(review: string, { materializeSymlinks = true } = {}) {
  const captureInputs = markdownDecision(review, 'partial-input-snapshot').runInNewContext();
  const dispatchRule = markdownDecision(review, 'partial-review-dispatch').runInNewContext();
  const root = mkdtempSync(join(tmpdir(), 'xirang-review-inputs-'));
  const cwd = join(root, 'implementation');
  mkdirSync(cwd);
  const git = (...args: string[]) => execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
  const nulPaths = (bytes: Buffer) => bytes.toString().split('\0').filter(Boolean);
  const readInputs = (dir: string, paths: string[], includeUntracked: boolean, committed = false) => {
    const inputs = new Map<string, { mode: string; bytes?: Buffer }>();
    // Batch mode lookups per enclosing repository, for this snapshot only.
    const modesByRepository = new Map<string, Map<string, string>>();
    function trackedMode(path: string) {
      let repository = dirname(path);
      while (repository !== dir && !lstatSync(join(repository, '.git'), { throwIfNoEntry: false })) {
        const parent = dirname(repository);
        if (parent === repository) throw new Error(`Cannot find enclosing checkout for ${path}`);
        repository = parent;
      }
      let modes = modesByRepository.get(repository);
      if (!modes) {
        const entries = committed
          ? git('-C', repository, 'ls-tree', '-rz', '--full-tree', 'HEAD')
          : git('-C', repository, 'ls-files', '--full-name', '--stage', '-z');
        // Keep Git's raw path bytes distinct, even for unselected non-UTF-8 names.
        modes = new Map(entries.toString('latin1').split('\0').filter(Boolean)
          .map(entry => [entry.slice(entry.indexOf('\t') + 1), entry.split(' ', 1)[0]]));
        modesByRepository.set(repository, modes);
      }
      const gitPath = relative(repository, path).split(sep).join('/');
      return modes.get(Buffer.from(gitPath).toString('latin1'));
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
      const bytes = readlinkSync(path, { encoding: 'buffer' });
      const target = decodeName(bytes, name);
      const segments = (sep === '/' ? target : target.replaceAll(sep, '/')).split('/');
      // Do not collapse `..` across a symlink or jump straight to the final target.
      if (isAbsolute(target) || segments.includes('..') || segments.includes('.git')) {
        throw new Error(`Cannot verify link target within checkout: ${name}`);
      }
      statSync(path + suffix); // Fail closed on dangling links or cycles.
      const destination = join(dirname(name), target).split(sep).join('/');
      if (destination === '.') throw new Error(`Cannot verify link to checkout root: ${name}`);
      inputs.set(name, { mode: '120000', bytes });
      visitPath(destination + suffix);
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
          const tracked = trackedMode(path);
          const executable = process.platform === 'win32' ? tracked === '100755' : Boolean(stat.mode & 0o100);
          const mode = committed || tracked === '120000' ? tracked : executable ? '100755' : '100644';
          if (mode !== '120000' && mode !== '100644' && mode !== '100755') {
            throw new Error(`Cannot verify file mode for ${name}`);
          }
          inputs.set(name, { mode, bytes: readFileSync(path) });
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
    // Real empty paths keep the overrides valid on every platform: the NUL device, an empty-string
    // template dir and a missing hooks path all make `git init` fail on Windows runners.
    const noAttributes = join(root, 'no-attributes');
    if (!existsSync(noAttributes)) writeFileSync(noAttributes, '');
    const emptyDir = join(root, 'no-hooks');
    if (!existsSync(emptyDir)) mkdirSync(emptyDir);
    const isolatedGit = (dir: string, ...args: string[]) => execFileSync('git', [
      '-c', 'core.attributesFile=' + noAttributes, '-c', 'init.templateDir=' + emptyDir,
      '-c', 'core.hooksPath=' + emptyDir, ...args,
    ], {
      cwd: dir, stdio: ['ignore', 'pipe', 'pipe'], env: {
        ...process.env, GIT_CONFIG_GLOBAL: noAttributes, GIT_CONFIG_NOSYSTEM: '1', GIT_ATTR_NOSYSTEM: '1',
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
      if (!materializeSymlinks) isolatedGit(pristine, 'config', 'core.symlinks', 'false');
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
    if (!materializeSymlinks) git('config', 'core.symlinks', 'false');
    git('config', 'user.name', 'fixture');
    git('config', 'user.email', 'fixture@example.invalid');
    git('config', 'commit.gpgSign', 'false');
    for (const name of files) {
      mkdirSync(dirname(join(cwd, name)), { recursive: true });
      writeFileSync(join(cwd, name), 'reviewed');
    }
  };
  const capture = (tasksApplicable = true) => captureInputs(changeDir, tasksApplicable, modelPaths, evidencePaths, readGroupInputs);
  type HistoryRead = (dir: string, args: string[]) => { cwd: string; exitCode: number | null; output: unknown };
  const dispatch = (reviewCommit: string, groupCheck: unknown, detachedRoot: string, runXirang: HistoryRead, onRead?: () => void) => {
    // The dispatch rule defers on any thrown read; surface the underlying error
    // so CI failures do not hide the cause behind a bare 'defer' result.
    const failures: string[] = [];
    const guarded = <A extends unknown[], R>(label: string, run: (...args: A) => R) =>
      (...args: A): R => {
        try {
          return run(...args);
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          const stderr = (error as { stderr?: Buffer | string }).stderr;
          const tail = stderr ? String(stderr).trim().slice(0, 400) : '';
          failures.push(`${label}: ${detail}${tail ? ` :: stderr: ${tail}` : ''}`);
          throw error;
        }
      };
    const result = dispatchRule(cwd, detachedRoot, reviewCommit, groupCheck, 'example', runXirang,
      guarded('gitAt', (dir: string, ...args: string[]) => git('-C', dir, ...args).toString().trim()),
      guarded('readCommittedInputs', readCommittedInputs),
      guarded('readCheckoutInputs', (dir: string, paths: string[], options: { includeUntracked: boolean }) => {
        onRead?.();
        return readInputs(dir, paths, options.includeUntracked);
      }),
      isDeepStrictEqual);
    if (result.action === 'defer' && failures.length > 0) {
      console.error('[partial-review-fixture] defer caused by:', failures.join(' | '));
    }
    return result;
  };
  const decide = (reviewCommit: string, groupCheck: unknown, prepare?: (path: string) => void) => {
    const path = checkout(reviewCommit);
    prepare?.(path);
    return dispatch(reviewCommit, groupCheck, path, dir => ({ cwd: dir, exitCode: 0, output: { record: { reviews: [] } } })).action;
  };
  const cleanup = () => rmSync(root, { recursive: true, force: true });
  return { cwd, git, capture, checkout, dispatch, decide, files, changeDir, evidencePaths, initialize, cleanup };
}
