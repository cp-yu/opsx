import { diagnostic } from '../../utils/output.js';
/**
 * Shared Artifact Sync Engine.
 *
 * Single orchestration engine for planning, rendering, transforming,
 * and writing skill artifacts. Skills-only workflow surface.
 */

import path from 'path';
import * as fs from 'fs';
import { createHash } from 'crypto';
import { parse as parseYaml } from 'yaml';
import { parse as parseToml, TomlError } from 'smol-toml';
import { FileSystemUtils } from '../../utils/file-system.js';
import { getAITool, XIRANG_DIR_NAME } from '../config.js';
import {
  generateSkillContent,
  getInstallableSkillTemplates,
  getManagedSkillDirNames,
} from '../shared/skill-generation.js';
import {
  CODEX_AGENT_PROMPT_OPEN,
  getInternalSubagentTemplates,
  generateSubagentContent,
  type SubagentArtifactFormat,
  type SubagentTemplate,
} from '../shared/subagent-generation.js';
import { blockedArtifactParent, hasGeneratedSkillOwnership, hasRealArtifactParents, hasRetiredArtifactOwnership } from '../shared/artifact-ownership.js';
import type { SkillTemplateEntry } from '../shared/skill-generation.js';
import { runTransforms } from './transforms/index.js';
import {
  normalizeWorkflowIds,
  type WorkflowId,
} from '../workflow-surface.js';
import { ToolProfileRegistry } from './tool-profile/index.js';
import { getCommonSkillTemplate } from './workflows/common.js';
import type { SkillReferenceFile } from './types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ArtifactSyncRequest {
  toolId: string;
  projectPath: string;
  workflows: readonly string[];
  version: string;
  requireCompleteDelivery?: boolean;
}

export interface ArtifactSyncResult {
  toolId: string;
  toolName: string;
  skillsWritten: number;
  agentsWritten: number;
  skillsRemoved: number;
  commandsRemoved: number;
  error?: Error;
}

export interface ArtifactSyncSummary {
  results: ArtifactSyncResult[];
  totalSkillsWritten: number;
  totalAgentsWritten: number;
  totalSkillsRemoved: number;
  totalCommandsRemoved: number;
  failed: ArtifactSyncResult[];
  succeeded: ArtifactSyncResult[];
}

// ---------------------------------------------------------------------------
// Plan types
// ---------------------------------------------------------------------------

interface SkillWriteEntry {
  template: SkillTemplateEntry['template'];
  dirName: string;
  workflowId: string;
}

interface SubagentWriteEntry {
  template: SubagentTemplate;
}

interface SharedReferenceSource {
  template: {
    referenceFiles?: readonly SkillReferenceFile[];
    referenceDependencies?: readonly SkillReferenceFile[];
  };
  workflowId: string;
}

export interface SharedReferenceFile {
  fileName: string;
  sourcePath: string;
  content: string;
}

interface ToolSyncPlan {
  toolId: string;
  toolName: string;
  skillsDir: string;
  agentsDir?: string;
  agentFormat?: SubagentArtifactFormat;
  skillEntries: SkillWriteEntry[];
  subagentEntries: SubagentWriteEntry[];
  expectedSkillDirNames: string[];
  managedSkillDirNames: string[];
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

function resolveEffectiveWorkflows(
  _projectPath: string,
  workflows: readonly string[]
): readonly WorkflowId[] {
  return normalizeWorkflowIds(workflows);
}

function buildPlan(request: ArtifactSyncRequest): ToolSyncPlan | null {
  const profile = ToolProfileRegistry.get(request.toolId);
  if (!profile?.skillsDir) return null;

  const normalizedWorkflows = resolveEffectiveWorkflows(request.projectPath, request.workflows);

  const skillTemplates = getInstallableSkillTemplates(normalizedWorkflows);

  const skillEntries: SkillWriteEntry[] = skillTemplates.map((entry) => ({
    template: entry.template,
    dirName: entry.dirName,
    workflowId: entry.workflowId,
  }));

  return {
    toolId: request.toolId,
    toolName: profile.name,
    skillsDir: profile.skillsDir,
    agentsDir: profile.agentsDir,
    agentFormat: profile.agentFormat,
    skillEntries,
    subagentEntries: profile.agentsDir && profile.agentFormat
      ? getInternalSubagentTemplates().map((template) => ({ template }))
      : [],
    expectedSkillDirNames: skillEntries.map((e) => e.dirName),
    managedSkillDirNames: getManagedSkillDirNames(),
  };
}

const REFERENCE_GROUPS = new Set([
  'apply', 'archive', 'artifacts', 'build', 'configuration', 'debugging', 'explore',
  'implementation', 'model', 'propose', 'quality', 'records', 'snack', 'testing',
]);

function toSharedReferenceFileName(referencePath: string): string {
  // Source declarations use POSIX paths; only the filesystem join is platform-specific.
  const [root, group = '', name, ...rest] = referencePath.split('/');
  if (root !== 'references' || !REFERENCE_GROUPS.has(group) ||
      !/^[a-z][a-z0-9-]*\.md$/.test(name ?? '') || rest.length) {
    throw new Error(`Invalid skill reference path: ${referencePath}`);
  }
  return path.posix.join(group, name);
}

function assertToolNeutralReference(referencePath: string, content: string): void {
  if (/\[\[(?:skill|invoke):|\/xirang:|\$xirang-|(?:^|[^\w./-])\/(?:skill:)?xirang-/m.test(content)) {
    throw new Error(`Tool-specific syntax in skill reference file: ${referencePath}`);
  }
}

export function collectSharedReferenceFiles(
  sources: readonly SharedReferenceSource[]
): SharedReferenceFile[] {
  const byFileName = new Map<string, { workflowId: string; reference: SharedReferenceFile }>();

  function add(source: SharedReferenceSource, file: SkillReferenceFile, dependency = false): void {
    const fileName = toSharedReferenceFileName(file.path);
    const previous = byFileName.get(fileName);
    if (previous) {
      // A dependency reuses the canonical file; two owners still conflict.
      if (dependency && previous.reference.content === file.content) return;
      throw new Error(
        `Duplicate skill reference file name: ${fileName} from ${previous.workflowId} and ${source.workflowId}`
      );
    }
    assertToolNeutralReference(file.path, file.content);
    byFileName.set(fileName, {
      workflowId: source.workflowId,
      reference: { fileName, sourcePath: file.path, content: file.content },
    });
  }

  for (const source of sources) {
    for (const file of source.template.referenceFiles ?? []) add(source, file);
  }
  for (const source of sources) {
    for (const file of source.template.referenceDependencies ?? []) add(source, file, true);
  }
  return [...byFileName.values()].map(({ reference }) => reference);
}

const STALE_SHARED_REFERENCE_FILES = [
  'opsx-apply-phase2-optimization.md',
  'xirang-apply-phase2-optimization.md',
  'xirang-apply-step-3-phase1-verification.md',
  'xirang-apply-step-4-phase2-optimization.md',
  'xirang-apply-step-5-phase3-seal.md',
  'xirang-definition-framing.md',
  'xirang-relation-authoring.md',
] as const;

// Unmarked bodies from the last flat layout (314861fe), after stripping its delivery marker.
// This inventory also restores the baseline's exact-body check for registered tool-local copies.
const BASELINE_FLAT_REFERENCE_HASHES: Readonly<Record<string, string>> = {
  'xirang-apply-design-revision.md': '69365a429ef63928e2007931b02d18e121e84ae379d825c316676e44e693e6fa',
  'xirang-apply-step-1-preparation.md': 'ccf2245ac93c8fd880e36270388d233c5719bb50ae2b5c9303e42ae137eece77',
  'xirang-apply-step-2-branch-isolation.md': '8b02783213294b3af709c3e0e961678495759d9e2dc67ed85871c0106e325201',
  'xirang-apply-step-2-current-branch.md': 'f4c9b16bf2bc53584762c6bd59ba65054b289da0d16e3098372f5a650ec1aebc',
  'xirang-apply-step-2-worktree-isolation.md': '538c67e9f1c7ea31205fbf4de040119a76ec11607901191fce5533bf40bd9e63',
  'xirang-apply-step-3-review.md': '8ed85ec6d24c10241b6f90a335d846297786985a178500ffe3f7b6294b2d1b58',
  'xirang-apply-step-4-optimization.md': '6fa36f05d67d9fb2c62102308a73fe6013c5458ee8491a8189997e84ffb88986',
  'xirang-apply-step-5-seal.md': '91917013e50918bcb8441ef720af7a76f5e1bad6482aeb5beef0156d9d4f1755',
  'xirang-apply-step-6-output.md': 'd77ed0f2da0c33b01681774dd1c193ebc9fbe15e759686135d9fb1acfa07f829',
  'xirang-archive-commit-message.md': 'f018d51eeabef54364df304e91f0817131522d2f2f3d90fd6d072a702ab2da1f',
  'xirang-artifact-design.md': '25b7d8f5c7669bffba96312934b16a48b758148e1cf713ebe54e6202f49776a1',
  'xirang-artifact-proposal.md': 'd49d71525dc429f954df66e82280dc3dacb9a38e0305d48b9d3d34dc247ae2a1',
  'xirang-artifact-semantic-delta.md': 'd1b4c2a09c4242b2393e60baa1f7af6506661dfcbdd8486881971206e8253494',
  'xirang-artifact-tasks.md': 'd77d967f1c0147fa55fa2117bf612b3f338c78a4895ba6c8f7d96ae701d6d429',
  'xirang-boundary-commit-message.md': 'f8d867e9f02d6430567342b806b476cca27ae1495c2302430ae47bf65fe8a1a2',
  'xirang-business-specification-standard.md': '0ffeea568f4f56fb3bb29316b046d9610534b4c4475ff56c54360e17f0433724',
  'xirang-configuration-edit.md': '047572300c162b72b517f44e2be72c535e108e861bfa47d2244bd729d2c1d1af',
  'xirang-decomposition-authoring.md': '15f8e10484e3732abebb3ae3432bce97f2d7ff70b46740131ebb795afecee43b',
  'xirang-design-record-compilation.md': '6716e6af237d077189e857198be52fa11ee69b3eafdba88165d885ca114dd590',
  'xirang-design-record.md': 'ea648ce52bc5b31dd2328e37fdbad4e350f1febb589589c1bc50c2a1aa63dcec',
  'xirang-explore-supperpowers-style.md': '81dfe5863053cc7f28f0733a13dcebf61e327d2554b5d82a9b194a9a42c38e57',
  'xirang-merge-summary-message.md': '68e5562766d8178ae472900b8c84cf24f37a058cac0a9f08fb99f08d19152492',
  'xirang-model-context.md': '8153b497ee74b3626d0a17c97547868cfaa9fb8b901f38bb8487fe9899b17237',
  'xirang-model-notation.md': '654010dd49742151c942b094fcb1eaf83dfd6215dd8e26937823a8820f4ce85d',
  'xirang-optimization-failure-diagnosis.md': '7e411cea5b6a9ca57f721ab44de1477b6ff30496eb086e0891afdf3e3bc1d1b8',
  'xirang-quality-cli.md': 'fc4d8079e419ccbb51f20388ae981eb11708bc8b1ea80f882bb4946c5e0810ff',
  'xirang-quality-recovery.md': '76373d3fb52955c513ce9a48711828c2c280c0dcb4326b055604751668162aab',
  'xirang-semantic-authoring.md': 'b0a0cae56baf195a363f803b1e1e7d19b447d3573448a6d2f0529e631d8d41c0',
  'xirang-semantic-refinement.md': 'a479fd2bcdb827b15cd3e419bfdb49f342b5d618fed1d60f0b57ec9530e2d2b4',
  'xirang-test-quality.md': '52f5b92e60805a00bee1a7c4fc4ce86925a96b7252e4826bb6e7770cd0547368',
};

const RETIRED_MANAGED_REFERENCE_HASHES: Readonly<Record<string, string>> = {
  'xirang-configuration-use.md': '290c84f4fa3296985ec0d462ea9d8c15356dfc3028b75dea3630fb0d2720f802',
  'xirang-artifact-specs.md': '67ce28b1dec2286b9961e7912e59762f5bc73f18c3dec7db2ea441d2a8e854fd',
  'xirang-self-read-protocol.md': '60441cc8f4477c03c9eb89fbd3c18aeb5959d7cf5a25ddf8264cff77eaced901',
  'xirang-decision-rules.md': 'f6f5364e560aa9bf22b88c72734f9dcb9188db21832b3c0301b028e484449ae9',
  'xirang-output-protocol.md': 'c840a954078cc0a5dc8c1932d2efb78fe4d0223dec8c8b7ba32bcfd4677e1932',
  'xirang-evidence-protocol.md': '0908fc37927b9cf418ef1c7339559100168d0acbee880ccc728cd7a59bf4ed86',
  'xirang-terminology-awareness.md': 'c6a0cca37dd18bb74196204012e50a3919ee375393b9fb968aa5b7a142692218',
  'xirang-report-schema.md': 'ec1c8fb035345bd57bf08beb8cc0823eb4f75921568b9ce6ba5c9274fbf7c623',
};

const LEGACY_FLAT_REFERENCE_HASHES: Readonly<Record<string, string>> = {
  'xirang-decomposition-use.md': '27d9be6a3f6f4185cefda00b805d9909f530d0d3b85441c24a58940ec9501b79',
  'xirang-artifact-design.md': '1a7ea39e0aa075246b02c26a7bb6d95863ec8e58526244fa44be759ff84e5071',
  'xirang-model-context.md': '8fc434f184f1c3177ad682b8771575e2d141b1ad89123a9c1e41aa5c74c2cb38',
};
const RETIRED_SHARED_REFERENCE_NAMES = new Set([
  ...STALE_SHARED_REFERENCE_FILES, ...Object.keys(BASELINE_FLAT_REFERENCE_HASHES),
  ...Object.keys(LEGACY_FLAT_REFERENCE_HASHES), ...Object.keys(RETIRED_MANAGED_REFERENCE_HASHES),
]);

const MANAGED_REFERENCE_MARKER = '<!-- Generated by Xirang -->\n';
function hasManagedReferenceMarker(content: string): boolean {
  return content.replace(/\r\n/g, '\n').startsWith(MANAGED_REFERENCE_MARKER);
}
const LEGACY_AGENT_HASHES: Readonly<Record<string, string>> = {
  "pi:xirang-reviewer": "421e3ca13ef70de651bd0d3516e01d1563657a73ac78f9d76021a26a83180ade",
  "pi:xirang-optimizer": "143f479f1f0524f8b00e9867933bedf06e7e81ec167317bbb1bd585f7816d6c5",
  "pi:xirang-experimenter": "ceda7145a530329fc9d71457e644c41825e2f6c63f513d87a47e13ab6e67b375",
  "claude:xirang-reviewer": "421e3ca13ef70de651bd0d3516e01d1563657a73ac78f9d76021a26a83180ade",
  "claude:xirang-optimizer": "11f5fce90fb0e657ce843efebc9631e4e4487c284c7dcc51f448a741606a224b",
  "claude:xirang-experimenter": "012049acdbd456d44445f85ec4f68d8e8e9b053947d4bebeb0ed733042842f67",
  "opencode:xirang-reviewer": "62d071f41981e059a0854f7c2dbdaf132488cb797e89b2bf31c0d2b5ae6f8f1b",
  "opencode:xirang-optimizer": "92889c144de2318348027cb7b5c6e9b47fb8b637e4bb3af63f83156bb5ce86e8",
  "opencode:xirang-experimenter": "8b397ba73d9165a01be78b702ed0f49bd8af8e602286fbc8e6bf6a007156eed5",
  "codex:xirang-reviewer": "f5eb58a7deed4a498bb26dcec0e073f122cb6962c63c5486270b7936dd6b6580",
  "codex:xirang-optimizer": "e1b820a8abb1cf11e4e299d53dfb0fabf54482dfecc26f42fa76a5f95a3387ae",
  "codex:xirang-experimenter": "249530ca8e4311de37801df39df10913722b959eec399ecb58687b7b705361a1"
};

function reportPreservedUserOwned(file: string): void {
  diagnostic(`Preserved user-owned file: ${file}; move it or explicitly adopt managed content before refreshing this surface.`, 'UNMANAGED_FILE');
}

async function canReplaceManagedFile(file: string, owned: (content: string) => boolean): Promise<boolean> {
  try {
    const stat = await fs.promises.lstat(file);
    if (!stat.isSymbolicLink() && stat.isFile() && owned(await fs.promises.readFile(file, 'utf8'))) return true;
    reportPreservedUserOwned(file);
    return false;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true;
    throw error;
  }
}

function ownsRetiredReference(content: string, fileName: string): boolean {
  if (hasManagedReferenceMarker(content)) return true;
  const digest = createHash('sha256').update(content.replace(/\r\n/g, '\n')).digest('hex');
  return digest === BASELINE_FLAT_REFERENCE_HASHES[fileName] || digest === LEGACY_FLAT_REFERENCE_HASHES[fileName] ||
    digest === RETIRED_MANAGED_REFERENCE_HASHES[fileName];
}

/** Validate the whole parent chain before creating or retiring any shared reference. */
function checkProjectReferenceDirectories(projectPath: string, references: readonly SharedReferenceFile[]): void {
  const workspace = path.join(projectPath, XIRANG_DIR_NAME);
  const referencesDir = path.join(workspace, 'references');
  const groups = new Set(references.map(({ fileName }) => path.dirname(path.join(referencesDir, fileName))));
  for (const dir of [workspace, referencesDir, ...groups]) {
    if (!hasRealArtifactParents(projectPath, path.join(dir, '_'))) {
      throw new Error(`Managed reference directory is not a real directory: ${dir}`);
    }
  }
}

async function ensureReferenceDirectory(dir: string): Promise<void> {
  try {
    await fs.promises.mkdir(dir, { recursive: true });
    // Refuse a user-owned link or file at a reference directory path.
    if ((await fs.promises.lstat(dir)).isDirectory()) return;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  throw new Error(`Managed reference directory is not a directory: ${dir}`);
}

async function writeSharedReferences(
  projectPath: string,
  references: readonly SharedReferenceFile[]
): Promise<number> {
  checkProjectReferenceDirectories(projectPath, references);
  const referencesDir = path.join(projectPath, XIRANG_DIR_NAME, 'references');
  await ensureReferenceDirectory(referencesDir);

  const writes: { file: string; content: string }[] = [];
  for (const reference of references) {
    const file = path.join(referencesDir, reference.fileName);
    await ensureReferenceDirectory(path.dirname(file));
    const normalized = reference.content.replace(/\r\n/g, '\n');
    if (!await canReplaceManagedFile(file, content => hasManagedReferenceMarker(content) ||
      content.replace(/\r\n/g, '\n') === normalized
    )) {
      throw new Error(`Cannot deliver the built-in reference at ${file}: move the user-owned object before refreshing this workspace.`);
    }
    const current = await fs.promises.readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return undefined;
    });
    if (current?.replace(/\r\n/g, '\n') !== MANAGED_REFERENCE_MARKER + normalized) {
      writes.push({ file, content: MANAGED_REFERENCE_MARKER + reference.content });
    }
  }
  for (const { file, content } of writes) await FileSystemUtils.writeFileAtomically(file, content);
  return writes.length;
}

// The former registrations for tool-local cleanup, by skill directory.
const LEGACY_SKILL_REFERENCES: Readonly<Record<string, readonly string[]>> = {
  'xirang-common': [
    'artifact-proposal.md',
    'artifact-semantic-delta.md',
    'artifact-design.md',
    'artifact-tasks.md',
    'configuration-edit.md',
    'business-specification-standard.md',
    'design-record.md',
    'design-record-compilation.md',
    'semantic-refinement.md',
    'model-context.md',
    'semantic-authoring.md',
    'test-quality.md',
    'decomposition-authoring.md',
    'model-notation.md',
  ],
  'xirang-apply-change': [
    'apply-step-1-preparation.md',
    'apply-step-2-branch-isolation.md',
    'apply-step-2-worktree-isolation.md',
    'apply-step-2-current-branch.md',
    'apply-design-revision.md',
    'quality-recovery.md',
    'quality-cli.md',
    'optimization-failure-diagnosis.md',
    'apply-step-3-review.md',
    'apply-step-4-optimization.md',
    'apply-step-5-seal.md',
    'apply-step-6-output.md',
  ],
  'xirang-archive-change': [
    'archive-commit-message.md',
    'boundary-commit-message.md',
    'merge-summary-message.md',
  ],
  'xirang-explore': [
    'explore-supperpowers-style.md',
  ],
};

async function readRegularFile(file: string): Promise<string | undefined> {
  try {
    if (!(await fs.promises.lstat(file)).isFile()) return undefined;
    return await fs.promises.readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return undefined;
  }
}

async function removeOwnedFile(
  projectPath: string, file: string, owns: (content: string) => boolean, reportPreserved = false,
): Promise<boolean> {
  if (!hasRealArtifactParents(projectPath, file)) return false;
  try {
    if (!(await fs.promises.lstat(file)).isFile() || !owns(await fs.promises.readFile(file, 'utf8'))) {
      if (reportPreserved) reportPreservedUserOwned(file);
      return false;
    }
    await fs.promises.unlink(file);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
}

async function retireToolReferences(projectPath: string, plan: ToolSyncPlan): Promise<void> {
  const skillsDir = path.join(projectPath, plan.skillsDir, 'skills');
  let removed = 0;
  try {
    for (const [dirName, names] of Object.entries(LEGACY_SKILL_REFERENCES)) {
      const skillDir = path.join(skillsDir, dirName);
      const file = path.join(skillDir, 'SKILL.md');
      if (!hasRealArtifactParents(projectPath, file)) continue;
      const skill = await readRegularFile(file);
      if (skill === undefined || !hasGeneratedSkillOwnership(skill)) continue;
      for (const name of names) {
        if (await removeOwnedFile(projectPath, path.join(skillDir, 'references', name),
          content => ownsRetiredReference(content, `xirang-${name}`))) removed++;
      }
    }
  } finally {
    if (removed) diagnostic(`Removed ${removed} retired tool-local reference file(s) for ${plan.toolName}.`, 'REFERENCES_RETIRED');
  }
}

function renderSkill(entry: SkillWriteEntry, toolId: string, version: string): string {
  return generateSkillContent(entry.template, version, instructions => runTransforms(instructions, {
    toolId, workflowId: entry.workflowId, artifactType: 'skill',
  }));
}

async function canWriteToolArtifact(request: ArtifactSyncRequest, file: string, owns: (content: string) => boolean): Promise<boolean> {
  const blocked = blockedArtifactParent(request.projectPath, file);
  if (blocked !== undefined) {
    if (request.requireCompleteDelivery) throw new Error(`Cannot deliver ${file}: ${blocked} is not a real directory; existing object preserved.`);
    return false;
  }
  const replaceable = await canReplaceManagedFile(file, owns);
  if (!replaceable && request.requireCompleteDelivery) throw new Error(`Cannot deliver ${file}: user-owned object preserved.`);
  return replaceable;
}

async function writeSkills(request: ArtifactSyncRequest, plan: ToolSyncPlan): Promise<number> {
  const { projectPath, toolId, version } = request;
  let written = 0;
  const baseDir = path.join(projectPath, plan.skillsDir, 'skills');

  for (const entry of plan.skillEntries) {
    const skillFile = path.join(baseDir, entry.dirName, 'SKILL.md');
    if (!await canWriteToolArtifact(request, skillFile, hasGeneratedSkillOwnership)) continue;
    await FileSystemUtils.writeFileAtomically(skillFile, renderSkill(entry, toolId, version));
    written++;
  }

  return written;
}

function codexAgentModel(content: string): unknown {
  try {
    return parseToml(content).model;
  } catch (error) {
    if (!(error instanceof TomlError)) throw error;
    const lines = content.split('\n');
    const line = lines[error.line - 1]?.replace(/\r$/, '');
    const interruptedOpen = line && error.line === lines.length && CODEX_AGENT_PROMPT_OPEN.startsWith(line);
    const unfinishedBody = line === CODEX_AGENT_PROMPT_OPEN && error.column === CODEX_AGENT_PROMPT_OPEN.length - 2;
    if (!interruptedOpen && !unfinishedBody) throw error;
    // Older Xirang wrote the generated prompt (the last field) in place.
    // Repair its truncated tail only when the preceding user settings parse.
    return parseToml(lines.slice(0, error.line - 1).join('\n') + '\n').model;
  }
}

function extractUserModel(
  content: string,
  extension: string
): string | undefined {
  if (extension === 'toml') {
    const model = codexAgentModel(content);
    return typeof model === 'string' ? model : undefined;
  }

  const fmMatch = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!fmMatch) return undefined;
  const fm = parseYaml(fmMatch[1]) as Record<string, unknown> | null;
  return typeof fm?.model === 'string' ? fm.model : undefined;
}

const RETIRED_SWEEPER_AGENT_NAMES = [
  'xirang-impact-sweeper',
  'opsx-impact-sweeper',
] as const;

const RETIRED_SWEEPER_AGENT_HASHES = new Set([
  // xirang-impact-sweeper
  '506e4a65501583b87d24903646bb37f5e57375606e1ce02add7b635549d4ba3f',
  '8aa784ad9ce0968679ff707a0ffc7d4be1e48a902284b5daac44942647dbb83c',
  'bd138bbc5397df5d7e952af0282af4b88369b9a831932ed091442da9ff7c3c73',
  '70561628e52da745070ef469b4ede9a8d88bb9cd785e053ce033d3adf1e363b4',
  '13887e077eb13514c3ecdf469329dd496456b7efc052708a3af65a0516ba6bae',
  // opsx-impact-sweeper
  '6ab3c7809e6448511ca320810fdc4d4e1ab3637eb84a979cb17a9336bfe73654',
  '09233a9e991ae90f0be7ed899c49501637f02104818ac9d475b2cacbfa7c2e4c',
  '1e30cd812a15e8dbcbc0947bbf4992d2e5148f93e1d927a84554c5bd759aee84',
  '244bdc71bbe7d78a4db1fea45b181268a380a39f9105bc2f7f8ab52596eaa1b1',
  '501112f4fa52bad92b392837ac7f4268a4d13d04daafe8308775aea1eea1dfe0',
  'a94960c017f72d094b41e950309c750b216fe7627c60cdb56ae665e1eb075fd7',
  '62f02e96ddc262eed46fee4c62a3c5d05dbd8a88417d42dbfd47b3af592ad106',
  '600e6c19efb6ec0b0c622f4858d20f72c91eba6b4ff52fdc74b311994c121051',
  '23a30f2f5e3051271cc14bbb179fa9574b3dc124e88998ccd4e9ff3cfebf6837',
  '83a014e1084eb1034eb616cbf38e56aa04eb1c2313f084f1776829062c75213a',
]);

function hasGeneratedAgentOwnership(content: string, name: string, extension: string): boolean {
  const hash = createHash('sha256').update(content).digest('hex');
  if (RETIRED_SWEEPER_AGENT_HASHES.has(hash)) return true;
  if (extension === 'toml') return content.startsWith(`# Generated by Xirang: ${name} `);
  if (extension !== 'md') return false;

  const frontmatter = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!frontmatter) return false;
  try {
    const parsed = parseYaml(frontmatter[1]) as { name?: string; metadata?: { xirangAgent?: string; generatedBy?: unknown } } | null;
    return (parsed?.metadata?.xirangAgent === name && typeof parsed?.metadata?.generatedBy === 'string') ||
      (parsed?.name === name && hasRetiredArtifactOwnership(content));
  } catch { return false; }
}

// Use the same ownership test for replacement and recovery from an interrupted refresh.
function ownsCurrentSubagent(content: string, toolId: string, name: string, extension: string): boolean {
  const normalized = content.replace(/\r\n/g, '\n').replace(/^model\s*[:=].*\n/gm, '');
  if (createHash('sha256').update(normalized).digest('hex') === LEGACY_AGENT_HASHES[`${toolId}:${name}`]) return true;
  if (extension === 'toml') return content.startsWith(`# Generated by Xirang: ${name} `);
  const frontmatter = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n/);
  if (!frontmatter) return false;
  try {
    const parsed = parseYaml(frontmatter[1]) as { metadata?: { generatedBy?: unknown; xirangAgent?: string } };
    return typeof parsed.metadata?.generatedBy === 'string' && parsed.metadata.xirangAgent === name;
  } catch { return false; }
}

function renderSubagent(template: SubagentTemplate, toolId: string, extension: string, version: string, existing = ''): string {
  const userModel = extractUserModel(existing, extension);
  return generateSubagentContent(userModel && userModel !== 'inherit' ? { ...template, model: userModel } : template, toolId, version);
}

async function writeSubagents(request: ArtifactSyncRequest, plan: ToolSyncPlan): Promise<number> {
  const { projectPath, toolId, version } = request;
  const { agentsDir, agentFormat, subagentEntries } = plan;
  if (!agentsDir || !agentFormat) return 0;

  const extension = agentFormat === 'toml' ? 'toml' : 'md';
  const baseDir = path.join(projectPath, agentsDir, 'agents');

  let written = 0;
  for (const entry of subagentEntries) {
    const agentFile = path.join(baseDir, `${entry.template.name}.${extension}`);

    if (!await canWriteToolArtifact(request, agentFile, content => ownsCurrentSubagent(content, toolId, entry.template.name, extension))) continue;
    const existing = await fs.promises.readFile(agentFile, 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return undefined;
    });
    await FileSystemUtils.writeFileAtomically(agentFile, renderSubagent(entry.template, toolId, extension, version, existing));
    written++;
  }

  return written;
}

const RETIRED_MANAGED_COMMANDS: Readonly<Record<string, readonly string[]>> = {
  claude: ['commands/xirang/apply.md'],
  'github-copilot': ['prompts/opsx-apply.prompt.md', 'prompts/xirang-apply.prompt.md'],
};

async function retireToolArtifacts(request: ArtifactSyncRequest, plan: ToolSyncPlan) {
  const { projectPath, toolId } = request;
  await retireToolReferences(projectPath, plan);
  let commandsRemoved = 0;
  let agentsRemoved = 0;
  let skillsRemoved = 0;
  try {
    for (const relativePath of RETIRED_MANAGED_COMMANDS[toolId] ?? []) {
      const file = path.join(projectPath, plan.skillsDir, relativePath);
      if (await removeOwnedFile(projectPath, file, hasRetiredArtifactOwnership)) commandsRemoved++;
    }
    if (plan.agentsDir && plan.agentFormat) {
      const extension = plan.agentFormat === 'toml' ? 'toml' : 'md';
      for (const name of RETIRED_SWEEPER_AGENT_NAMES) {
        const file = path.join(projectPath, plan.agentsDir, 'agents', `${name}.${extension}`);
        if (await removeOwnedFile(projectPath, file, content => hasGeneratedAgentOwnership(content, name, extension))) agentsRemoved++;
      }
    }
    const expected = new Set(plan.expectedSkillDirNames);
    for (const name of plan.managedSkillDirNames) {
      if (expected.has(name)) continue;
      const dir = path.join(projectPath, plan.skillsDir, 'skills', name);
      if (!await removeOwnedFile(projectPath, path.join(dir, 'SKILL.md'), hasRetiredArtifactOwnership)) continue;
      skillsRemoved++;
      try { await fs.promises.rmdir(dir); } catch (error) {
        if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      }
    }
  } finally {
    const removed = skillsRemoved + agentsRemoved + commandsRemoved;
    if (removed) diagnostic(`Removed ${removed} retired tool artifact(s) for ${plan.toolName}.`, 'TOOL_ARTIFACTS_RETIRED');
  }
  return { skillsRemoved, commandsRemoved };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const ArtifactSyncEngine = {
  async retireProjectReferences(projectPath: string): Promise<void> {
    checkProjectReferenceDirectories(projectPath, []);
    const referencesDir = path.join(projectPath, XIRANG_DIR_NAME, 'references');
    await ensureReferenceDirectory(referencesDir);
    let removed = 0;
    try {
      for (const fileName of RETIRED_SHARED_REFERENCE_NAMES) {
        const file = path.join(referencesDir, fileName);
        if (await removeOwnedFile(projectPath, file, content => ownsRetiredReference(content, fileName), true)) removed++;
      }
    } finally {
      if (removed) diagnostic(`Removed ${removed} retired project reference file(s).`, 'REFERENCES_RETIRED');
    }
  },

  planProjectReferences(workflows: readonly string[], toolIds: readonly string[]): SharedReferenceFile[] {
    const skills = toolIds.length ? getInstallableSkillTemplates(workflows) : [];
    const agents = toolIds.some(id => getAITool(id)?.agentFormat) ? getInternalSubagentTemplates() : [];
    return collectSharedReferenceFiles([
      ...(skills.length ? skills : [{ template: getCommonSkillTemplate(), workflowId: 'common' }]),
      ...agents.map(template => ({ template, workflowId: template.name })),
    ]);
  },

  checkProjectReferenceDirectories,
  syncProjectReferences: writeSharedReferences,

  hasToolDrift(request: ArtifactSyncRequest): boolean {
    const plan = buildPlan(request);
    if (!plan) return false;
    const differs = (file: string, owned: (text: string) => boolean, render: (text: string) => string) => {
      try {
        if (!hasRealArtifactParents(request.projectPath, file) || !fs.lstatSync(file).isFile()) return false;
        const actual = fs.readFileSync(file, 'utf8');
        return owned(actual) && actual.replace(/\r\n/g, '\n') !== render(actual).replace(/\r\n/g, '\n');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true;
        throw new Error(`Cannot inspect generated guidance at ${file}`, { cause: error });
      }
    };
    const skillsDir = path.join(request.projectPath, plan.skillsDir, 'skills');
    for (const entry of plan.skillEntries) {
      if (differs(path.join(skillsDir, entry.dirName, 'SKILL.md'), hasGeneratedSkillOwnership,
        () => renderSkill(entry, request.toolId, request.version))) return true;
    }
    if (plan.agentsDir && plan.agentFormat) {
      const extension = plan.agentFormat === 'toml' ? 'toml' : 'md';
      for (const { template } of plan.subagentEntries) {
        const file = path.join(request.projectPath, plan.agentsDir, 'agents', `${template.name}.${extension}`);
        if (differs(file, content => ownsCurrentSubagent(content, request.toolId, template.name, extension),
          existing => renderSubagent(template, request.toolId, extension, request.version, existing))) return true;
      }
    }
    return false;
  },

  /**
   * Execute a single tool sync.
   */
  async syncOne(request: ArtifactSyncRequest, refresh = true): Promise<ArtifactSyncResult> {
    const plan = buildPlan(request);
    if (!plan) {
      return {
        toolId: request.toolId,
        toolName: request.toolId,
        skillsWritten: 0,
        agentsWritten: 0,
        skillsRemoved: 0,
        commandsRemoved: 0,
        error: new Error(`No tool profile or skillsDir for ${request.toolId}`),
      };
    }

    try {
      let skillsWritten = 0;
      let agentsWritten = 0;
      if (refresh) {
        await writeSharedReferences(request.projectPath, collectSharedReferenceFiles([
          ...plan.skillEntries,
          ...plan.subagentEntries.map(({ template }) => ({ template, workflowId: template.name })),
        ]));
        skillsWritten = await writeSkills(request, plan);
        agentsWritten = await writeSubagents(request, plan);
      }
      // Cleanup must converge even after the new artifacts were already published.
      const { skillsRemoved, commandsRemoved } = await retireToolArtifacts(request, plan);

      return {
        toolId: request.toolId,
        toolName: plan.toolName,
        skillsWritten,
        agentsWritten,
        skillsRemoved,
        commandsRemoved,
      };
    } catch (error) {
      return {
        toolId: request.toolId,
        toolName: plan.toolName,
        skillsWritten: 0,
        agentsWritten: 0,
        skillsRemoved: 0,
        commandsRemoved: 0,
        error: error instanceof Error ? error : new Error(String(error ?? 'Unknown error')),
      };
    }
  },

  /**
   * Execute sync for multiple tools.
   */
  async syncAll(requests: ArtifactSyncRequest[], shouldRefresh = (_request: ArtifactSyncRequest) => true): Promise<ArtifactSyncSummary> {
    const results: ArtifactSyncResult[] = [];
    for (const request of requests) {
      results.push(await this.syncOne(request, shouldRefresh(request)));
    }

    return {
      results,
      totalSkillsWritten: results.reduce((sum, r) => sum + r.skillsWritten, 0),
      totalAgentsWritten: results.reduce((sum, r) => sum + r.agentsWritten, 0),
      totalSkillsRemoved: results.reduce((sum, r) => sum + r.skillsRemoved, 0),
      totalCommandsRemoved: results.reduce((sum, r) => sum + r.commandsRemoved, 0),
      failed: results.filter((r) => r.error),
      succeeded: results.filter((r) => !r.error),
    };
  },
};
