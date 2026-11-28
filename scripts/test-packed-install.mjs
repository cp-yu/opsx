import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-packed-install-'));
const packageManager = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const installedPackage = path.join(temporaryRoot, 'node_modules', 'xirang');
const installedBinary = path.join(
  temporaryRoot,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'xirang.cmd' : 'xirang'
);

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      CI: 'true',
      XIRANG_NO_COMPLETIONS: '1',
    },
    timeout: 300_000,
  });

  if (result.status !== 0) {
    throw new Error([
      `Command failed: ${command} ${args.join(' ')}`,
      result.stdout,
      result.stderr,
    ].filter(Boolean).join('\n'));
  }

  return result.stdout;
}

try {
  run(packageManager, ['build'], root);
  const packOutput = run(packageManager, ['pack', '--pack-destination', temporaryRoot], root);
  const tarballName = packOutput.trim().split(/\r?\n/).at(-1);
  assert(tarballName, 'pnpm pack did not report a tarball path');

  const tarballPath = path.isAbsolute(tarballName)
    ? tarballName
    : path.join(root, tarballName);
  run(npm, ['install', '--no-audit', '--no-fund', tarballPath], temporaryRoot);

  const likec4Root = path.join(installedPackage, 'likec4');
  const likec4Runtime = path.join(likec4Root, 'packages', 'likec4');
  await fs.rm(likec4Root, { recursive: true, force: true });
  run(packageManager, [
    '--dir', 'likec4',
    '--filter', 'xirang-likec4',
    'deploy', '--legacy', '--prod', likec4Runtime,
  ], root);

  const runnerUrl = pathToFileURL(path.join(installedPackage, 'dist', 'commands', 'arch', 'runner.js')).href;
  const launchMode = run(process.execPath, [
    '--input-type=module',
    '--eval',
    `const { resolveLikeC4Command } = await import(${JSON.stringify(runnerUrl)}); process.stdout.write(resolveLikeC4Command([]).mode);`,
  ], temporaryRoot);
  assert.equal(launchMode, 'dist');
  await fs.access(path.join(likec4Runtime, 'node_modules', '@likec4', 'generators', 'package.json'));
  run(process.execPath, [path.join(likec4Runtime, 'bin', 'likec4.mjs'), '--help'], temporaryRoot);

  const help = run(installedBinary, ['--help'], temporaryRoot);
  assert.match(help, /\bsetup \[options\] \[path\]/);
  assert.match(help, /\bcandidate\b/);
  assert.doesNotMatch(help, /^\s+(init|bootstrap|migrate)\b/m);

  const workspace = path.join(temporaryRoot, 'workspace');
  await fs.mkdir(workspace);
  await fs.access(path.join(installedPackage, 'definitions', 'change-artifacts.yaml'));
  await fs.access(path.join(installedPackage, 'guidance', 'skills', 'common.md'));
  run(installedBinary, ['setup', workspace, '--tools', 'pi', '--project-definition', 'Verify packaged Xirang guidance.'], temporaryRoot);
  for (const id of ['proposal', 'semantic-delta', 'design', 'tasks']) {
    const reference = await fs.readFile(path.join(workspace, '.xirang', 'references', 'artifacts', `${id}.md`), 'utf8');
    assert.match(reference, /^## Template$/m);
  }
  await fs.access(path.join(workspace, '.pi', 'agents', 'xirang-reviewer.md'));
  await fs.access(path.join(workspace, '.pi', 'skills', 'xirang-common', 'SKILL.md'));
  const fragmentsPath = path.join(installedPackage, 'guidance', 'fragments.md');
  const fragments = await fs.readFile(fragmentsPath, 'utf8');
  await fs.writeFile(fragmentsPath, fragments + '\n{{not-in-manifest}}\n');
  assert.throws(() => run(installedBinary, ['update', workspace, '--force'], temporaryRoot), error =>
    error.message.includes('not-in-manifest') && error.message.includes(fragmentsPath));
  await fs.writeFile(fragmentsPath, fragments);

  const artifactPath = path.join(installedPackage, 'guidance', 'references', 'artifacts', 'semantic-delta.md');
  const artifactSource = await fs.readFile(artifactPath, 'utf8');
  const templateOffset = artifactSource.indexOf('\n## Template\n');
  assert(templateOffset > 0);
  await fs.writeFile(artifactPath, artifactSource.slice(0, templateOffset) + '\n');
  assert.throws(() => run(installedBinary, ['update', workspace, '--force'], temporaryRoot), error =>
    error.message.includes("artifact 'semantic-delta'") && error.message.includes('Template') && error.message.includes(artifactPath));
  await fs.writeFile(artifactPath, artifactSource);

  const update = () => run(installedBinary, ['update', workspace, '--force'], temporaryRoot);
  for (const parts of [['skills', 'apply-change.md'], ['agents', 'reviewer.md'], ['references', 'testing', 'test-quality.md']]) {
    const sourcePath = path.join(installedPackage, 'guidance', ...parts);
    const backup = `${sourcePath}.bak`;
    await fs.rename(sourcePath, backup);
    assert.throws(update, error => error.message.includes(sourcePath));
    await fs.rename(backup, sourcePath);
  }
  const referencePath = path.join(installedPackage, 'guidance', 'references', 'testing', 'test-quality.md');
  const deliveredReference = path.join(workspace, '.xirang', 'references', 'testing', 'test-quality.md');
  const source = await fs.readFile(referencePath, 'utf8');
  const withoutFrontmatter = source.replace(/^---\r?\n[\s\S]+?^---\r?\n/m, '');
  const body = (value) => value.replaceAll('\r\n', '\n').trimEnd();
  assert.ok(withoutFrontmatter !== source && body(withoutFrontmatter), 'Expected reference body after frontmatter');
  const delivered = await fs.readFile(deliveredReference, 'utf8');
  assert.equal(body(delivered.replace(/^<!--[^\n]+-->\r?\n/, '')), body(withoutFrontmatter));
  await fs.rename(referencePath, `${referencePath}.bak`);
  await fs.mkdir(referencePath);
  assert.throws(update, error => error.message.includes(referencePath));
  await fs.rmdir(referencePath);
  await fs.rename(`${referencePath}.bak`, referencePath);

  // Creation only scaffolds a directory; callers loading the definition reject both malformed data and the wrong graph.
  const definitionPath = path.join(installedPackage, 'definitions', 'change-artifacts.yaml');
  const definition = await fs.readFile(definitionPath, 'utf8');
  // The production sync must follow the declared path, not derive it from the artifact ID.
  const proposalSource = path.join(installedPackage, 'guidance', 'references', 'artifacts', 'proposal.md');
  const movedProposalSource = path.join(path.dirname(proposalSource), 'proposal-relocated.md');
  const proposalReference = path.join(workspace, '.xirang', 'references', 'artifacts', 'proposal.md');
  const originalProposal = await fs.readFile(proposalReference);
  const relocatedDefinition = definition.replace('guidance: references/artifacts/proposal.md', 'guidance: references/artifacts/proposal-relocated.md');
  assert.notEqual(relocatedDefinition, definition);
  await fs.rename(proposalSource, movedProposalSource);
  await fs.writeFile(definitionPath, relocatedDefinition);
  await fs.unlink(proposalReference);
  update();
  assert.deepEqual(await fs.readFile(path.join(path.dirname(proposalReference), 'proposal-relocated.md')), originalProposal);
  await fs.rename(movedProposalSource, proposalSource);
  await fs.writeFile(definitionPath, definition);

  const replacements = [
    ['id: tasks', 'id: renamed-tasks'],
    [/(id: tasks[\s\S]*?requires:\r?\n) +-[^\n]*\n/, '$1'],
    ['{elements,metamodel,relationships,views}/**/*', 'relationships/**/*'],
    ['completionMarker: .delta-noop', 'completionMarker: .wrong-marker'],
    ['generates: tasks.md', 'generates: other.md'],
  ];
  const brokenDefinitions = ['artifacts: []\n', ...replacements.map(([from, to]) => {
    const mutated = definition.replace(from, to);
    assert.notEqual(mutated, definition, `Must mutate definition: ${from}`);
    return mutated;
  })];
  for (const [index, corrupt] of brokenDefinitions.entries()) {
    await fs.writeFile(definitionPath, corrupt);
    const name = `definition-probe-${index}`;
    run(installedBinary, ['new', 'change', name], workspace);
    const change = path.join(workspace, '.xirang', 'changes', name);
    await fs.access(change);
    for (const artifact of ['proposal.md', 'design.md', '.delta-noop']) await fs.writeFile(path.join(change, artifact), '');
    await fs.writeFile(path.join(change, 'tasks.md'), '## Goals\n\n- [ ] G1: Task\n  - Contract: `demo` / Section "Demo"\n  - Verify: Task is observable.\n');
    assert.throws(() => run(installedBinary, ['status', '--change', name], workspace), error =>
      error.message.includes('Cannot load Change artifacts definition') && error.message.includes(definitionPath));
  }
  console.log('Packed production install command surface and guidance sync verified.');
} finally {
  await fs.rm(temporaryRoot, { recursive: true, force: true });
}
