import { createHash } from 'node:crypto';
import { existsSync, promises as fs, watch, type FSWatcher } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { describeError, diagnostic } from '../utils/output.js';
import { XIRANG_DIR_NAME } from './config.js';
import { compileChangeDelta, readFormalSemanticModel } from './change-compiler.js';
import { deriveLocalNames } from './likec4/local-names.js';
import { generateLikeC4 } from './likec4/generator.js';
import { generateLikeC4Artifacts } from '../commands/arch/export.js';
import {
  projectBrowserArchitecture,
  projectBrowserDeclaration,
  type BrowserSemanticModel,
} from './likec4/definition.js';
import { resolveViewSelection, type ResolvedViewSelection } from './likec4/runtime-projection.js';
import { serializeElementUnit } from './model/serializer.js';
import { PARTITIONS, relationshipIdentity, type Partition, type SemanticModel } from './model/types.js';
import { projectContractLinks, type ContractLink, type ContractOrigin } from './contract-links.js';
import type { ChangeDiagnostic, ChangeDiff } from './semantic-diff.js';
import { runLikeC4 } from '../commands/arch/runner.js';
import { validateCandidateSnapshot } from './candidate/validator.js';
import { parseSemanticModelFiles, type ParsedModel } from './model/parser.js';

export interface ViewLaunchOptions {
  projectRoot: string;
  likec4SourceDir: string;
  changeManifestFile: string;
  listen?: string;
  port?: number;
  json?: boolean;
}

export type ViewLauncher = (options: ViewLaunchOptions) => Promise<void>;

export function findXirangProjectRoot(startPath: string): string | undefined {
  let current = path.resolve(startPath);

  while (true) {
    if (existsSync(path.join(current, XIRANG_DIR_NAME))) {
      return current;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

export const launchEmbeddedLikeC4: ViewLauncher = async ({ likec4SourceDir, changeManifestFile, listen, port, json }) => {
  const args = [
    'start',
    likec4SourceDir,
    '--xirang-change-manifest',
    changeManifestFile,
  ];
  if (listen !== undefined) {
    args.push('--listen', listen);
  }
  if (port !== undefined) {
    args.push('--port', String(port));
  }
  await runLikeC4(args, { json });
};

function runtimeLikeC4(model: SemanticModel): { likec4Sources: Record<string, string>; likec4ElementPaths: Record<string, string> };
function runtimeLikeC4(model: SemanticModel, sourcesKey: 'diffLikec4Sources', pathsKey: 'diffLikec4ElementPaths'): { diffLikec4Sources: Record<string, string>; diffLikec4ElementPaths: Record<string, string> };
function runtimeLikeC4(
  model: SemanticModel,
  sourcesKey: 'likec4Sources' | 'diffLikec4Sources' = 'likec4Sources',
  pathsKey: 'likec4ElementPaths' | 'diffLikec4ElementPaths' = 'likec4ElementPaths',
): { likec4Sources?: Record<string, string>; likec4ElementPaths?: Record<string, string>; diffLikec4Sources?: Record<string, string>; diffLikec4ElementPaths?: Record<string, string> } {
  const names = deriveLocalNames(model.elements);
  const sources = Object.fromEntries(generateLikeC4(model));
  const paths = Object.fromEntries(model.elements.map(element => [element.declaration.identity, names.pathOf(element.declaration.identity)]));
  return { [sourcesKey]: sources, [pathsKey]: paths };
}
export interface ViewRuntimeSemanticModel {
  id: 'full-model';
  label: 'Full Model';
  source: 'semantic-model';
  valid: true;
  sourceFingerprint: string;
  partitionFingerprints: Record<Partition, string>;
  architecture: BrowserSemanticModel;
  contracts: Record<string, string>;
  contractLinks: Record<string, ContractLink[]>;
  contractFingerprint: string;
  likec4Sources: Record<string, string>;
  likec4ElementPaths: Record<string, string>;
  diagnostics: ChangeDiagnostic[];
}

export interface ViewRuntimeChangeDerivedView {
  change: string;
  label: string;
  valid: boolean;
  semanticModelFingerprint?: string;
  changeFingerprint?: string;
  sourceFingerprint?: string;
  diffSourceFingerprint?: string;
  partitionFingerprints?: Record<Partition, string>;
  diff?: ChangeDiff;
  architecture?: BrowserSemanticModel;
  diffArchitecture?: BrowserSemanticModel;
  /** element identity → Contract markdown; the only Contract transport to the Browser. */
  contracts?: Record<string, string>;
  contractLinks?: Record<string, ContractLink[]>;
  contractFingerprint?: string;
  likec4Sources?: Record<string, string>;
  likec4ElementPaths?: Record<string, string>;
  diffLikec4Sources?: Record<string, string>;
  diffLikec4ElementPaths?: Record<string, string>;
  diagnostics: ChangeDiagnostic[];
  /** Change plan files (design.md, proposal.md, tasks.md — keys are file basenames). */
  changePlan?: Record<string, string>;
  /** Authored Views resolved against this Change's Expected Semantic Model. */
  authoredViews?: Record<string, ViewRuntimeAuthoredView>;
}

export interface ViewRuntimeCandidateSource {
  id: 'candidate';
  label: 'Candidate';
  source: 'candidate';
  valid: boolean;
  semanticModelFingerprint?: string;
  sourceFingerprint?: string;
  diffSourceFingerprint?: string;
  partitionFingerprints?: Record<Partition, string>;
  diff?: ChangeDiff;
  architecture?: BrowserSemanticModel;
  diffArchitecture?: BrowserSemanticModel;
  /** element identity → Contract markdown; the only Contract transport to the Browser. */
  contracts?: Record<string, string>;
  contractLinks?: Record<string, ContractLink[]>;
  contractFingerprint?: string;
  likec4Sources?: Record<string, string>;
  likec4ElementPaths?: Record<string, string>;
  diffLikec4Sources?: Record<string, string>;
  diffLikec4ElementPaths?: Record<string, string>;
  diagnostics: ChangeDiagnostic[];
  /** Authored Views resolved against the Candidate target model instance. */
  authoredViews?: Record<string, ViewRuntimeAuthoredView>;
}

/** A View Selection entry: its display label plus the resolved selection boundary. */
export interface ViewRuntimeAuthoredView extends ResolvedViewSelection {
  title: string;
}

export interface ViewRuntimeSnapshot {
  version: 5;
  modelFingerprint: string;
  model: ViewRuntimeSemanticModel;
  authoredViews: Record<string, ViewRuntimeAuthoredView>;
  candidate?: ViewRuntimeCandidateSource;
  changes: Record<string, ViewRuntimeChangeDerivedView>;
}

function runtimeFingerprint(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export async function listActiveChanges(projectRoot: string): Promise<string[]> {
  const changesDir = path.join(projectRoot, XIRANG_DIR_NAME, 'changes');
  const entries = await fs.readdir(changesDir, { withFileTypes: true }).catch(() => []);
  return entries
    .filter(entry => entry.isDirectory() && entry.name !== 'archive' && !entry.name.startsWith('.'))
    .map(entry => entry.name)
    .sort((left, right) => left.localeCompare(right));
}

/** Elements without a Contract are absent, so a lookup miss is exactly "no Contract". */
export function projectContracts(model: SemanticModel): Record<string, string> {
  const contracts: Record<string, string> = {};
  for (const element of [...model.elements].sort((left, right) =>
    left.declaration.identity.localeCompare(right.declaration.identity))) {
    if (element.sections.length === 0) continue;
    contracts[element.declaration.identity] = serializeElementUnit(element);
  }
  return contracts;
}

function sourceUnits(parsed: ParsedModel, root: string): Map<string, string> {
  return new Map(parsed.model.elements.flatMap(element => {
    const module = parsed.index.moduleOf('element-declaration', element.declaration.identity);
    return module ? [[path.resolve(root, ...module.path.split('/')), element.declaration.identity] as const] : [];
  }));
}

function contractRuntime(model: SemanticModel, origin: ContractOrigin, units: ReadonlyMap<string, string>) {
  const contractLinks = projectContractLinks(model, origin, units);
  const origins = model.elements.flatMap(e => e.sections.map(s => [e.declaration.identity, s.name, origin(e.declaration.identity, s.name)]));
  return {
    contracts: projectContracts(model),
    contractLinks,
    contractFingerprint: runtimeFingerprint({ origins, units: [...units].sort(), contractLinks }),
  };
}

function parsedContracts(parsed: ParsedModel, root: string) {
  const units = sourceUnits(parsed, root);
  const paths = new Map([...units].map(([file, identity]) => [identity, file]));
  return contractRuntime(parsed.model, identity => paths.get(identity), units);
}

export function projectBrowserDiff(diff: ChangeDiff): ChangeDiff {
  const projectEntry = (entry: ChangeDiff['entries'][number]): ChangeDiff['entries'][number] => ({
    ...entry,
    ...(entry.kind === 'element-declaration' && entry.before
      ? { before: projectBrowserDeclaration(entry.before as SemanticModel['elements'][number]['declaration']) }
      : {}),
    ...(entry.kind === 'element-declaration' && entry.after
      ? { after: projectBrowserDeclaration(entry.after as SemanticModel['elements'][number]['declaration']) }
      : {}),
  });
  return { ...diff, entries: diff.entries.map(projectEntry) };
}

function hashString(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

export function partitionFingerprints(model: SemanticModel): Record<Partition, string> {
  const byPartition: Record<Partition, unknown> = {
    elements: model.elements,
    metamodel: [model.elementKinds, model.relationshipKinds],
    relationships: model.relationships,
    views: model.views,
  };
  return Object.fromEntries(
    PARTITIONS.map(partition => [partition, runtimeFingerprint(byPartition[partition])]),
  ) as Record<Partition, string>;
}

async function buildSemanticModelSource(formal: ParsedModel, projectRoot: string): Promise<ViewRuntimeSemanticModel> {
  const { model } = formal;
  const fingerprints = partitionFingerprints(model);
  return {
    id: 'full-model',
    label: 'Full Model',
    source: 'semantic-model',
    valid: true,
    sourceFingerprint: hashString(JSON.stringify(fingerprints)),
    partitionFingerprints: fingerprints,
    architecture: projectBrowserArchitecture(model),
    ...parsedContracts(formal, path.join(projectRoot, XIRANG_DIR_NAME, 'model')),
    ...runtimeLikeC4(model),
    diagnostics: [],
  };
}

function unionSemanticModels(before: SemanticModel, after: SemanticModel): SemanticModel {
  const elements = new Map(before.elements.map(item => [item.declaration.identity, item]))
  for (const item of after.elements) elements.set(item.declaration.identity, item)
  const elementKinds = new Map(before.elementKinds.map(item => [item.identity, item]))
  for (const item of after.elementKinds) elementKinds.set(item.identity, item)
  const relationshipKinds = new Map(before.relationshipKinds.map(item => [item.identity, item]))
  for (const item of after.relationshipKinds) relationshipKinds.set(item.identity, item)
  const relationships = new Map(before.relationships.map(item => [relationshipIdentity(item), item]))
  for (const item of after.relationships) relationships.set(relationshipIdentity(item), item)
  return {
    ...after,
    elementKinds: [...elementKinds.values()],
    relationshipKinds: [...relationshipKinds.values()],
    elements: [...elements.values()],
    relationships: [...relationships.values()],
  }
}


/** Authored Views of one model instance resolved against that same instance. */
function sourceAuthoredViews(target: SemanticModel): Record<string, ViewRuntimeAuthoredView> {
  const views: Record<string, ViewRuntimeAuthoredView> = {};
  for (const view of target.views) {
    views[view.identity] = {
      title: view.title ?? view.identity,
      ...resolveViewSelection(view, target),
    };
  }
  return views;
}

/**
 * Target + before-after union runtime derivation shared by Change-derived and Candidate sources,
 * so the manifest alignment contract holds by construction. `includeRuntime` carries each
 * caller's validity gate: the Change path computes whenever a target exists, while the
 * Candidate path computes only for valid snapshots (broken targets cannot be rendered).
 */
function runtimeProjectionFor(
  formalModel: SemanticModel | null | undefined,
  target: SemanticModel | null | undefined,
  includeRuntime: boolean,
  contractProjection: ReturnType<typeof contractRuntime>,
): {
  partitionFingerprints?: Record<Partition, string>;
  architecture?: BrowserSemanticModel;
  contracts?: Record<string, string>;
  contractLinks?: Record<string, ContractLink[]>;
  contractFingerprint?: string;
  likec4Sources?: Record<string, string>;
  likec4ElementPaths?: Record<string, string>;
  authoredViews?: Record<string, ViewRuntimeAuthoredView>;
  diffSourceFingerprint?: string;
  diffArchitecture?: BrowserSemanticModel;
  diffLikec4Sources?: Record<string, string>;
  diffLikec4ElementPaths?: Record<string, string>;
} {
  const unionModel = formalModel && target ? unionSemanticModels(formalModel, target) : undefined;
  return {
    ...(target && includeRuntime ? { partitionFingerprints: partitionFingerprints(target) } : {}),
    ...(target ? { architecture: projectBrowserArchitecture(target) } : {}),
    ...(target && includeRuntime ? contractProjection : {}),
    ...(target && includeRuntime ? runtimeLikeC4(target) : {}),
    ...(target ? { authoredViews: sourceAuthoredViews(target) } : {}),
    ...(unionModel && includeRuntime ? { diffSourceFingerprint: hashString(JSON.stringify(partitionFingerprints(unionModel))) } : {}),
    ...(unionModel && includeRuntime ? { diffArchitecture: projectBrowserArchitecture(unionModel) } : {}),
    ...(unionModel && includeRuntime ? runtimeLikeC4(unionModel, 'diffLikec4Sources', 'diffLikec4ElementPaths') : {}),
  };
}

async function buildChangeDerivedView(projectRoot: string, change: string, formal: ParsedModel): Promise<ViewRuntimeChangeDerivedView> {
  try {
    const compiledDelta = await compileChangeDelta(projectRoot, change, { base: formal });
    const compiled = compiledDelta.compiled;
    const formalUnits = sourceUnits(formal, path.join(projectRoot, XIRANG_DIR_NAME, 'model'));
    const basePaths = new Map([...formalUnits].map(([file, identity]) => [identity, file]));
    const sectionPaths = new Map<string, string>();
    const units = new Map(formalUnits);
    for (const source of compiledDelta.sources) {
      const file = path.resolve(projectRoot, XIRANG_DIR_NAME, 'changes', change, ...source.path.split('/'));
      for (const entity of source.entities) {
        if (entity.entity === 'element-declaration') units.set(file, entity.identity);
        if (entity.entity === 'section') {
          sectionPaths.set(entity.identity, file);
          units.set(file, entity.identity.slice(0, entity.identity.indexOf('#')));
        }
      }
    }
    const projection = contractRuntime(compiled.target ?? compiledDelta.base.model,
      (identity, section) => sectionPaths.get(`${identity}#${section}`) ?? basePaths.get(identity), units);
    const runtime = runtimeProjectionFor(compiledDelta.base.model, compiled.target, compiled.valid, projection);
    const changeRoot = path.join(projectRoot, XIRANG_DIR_NAME, 'changes', change);
    const planFiles = ['design.md', 'proposal.md', 'tasks.md'] as const;
    const planResults = await Promise.allSettled(
      planFiles.map(file =>
        fs.readFile(path.join(changeRoot, file), 'utf8')
          .then(content => [file, content] as const),
      ),
    );
    const changePlan: Record<string, string> = {};
    for (const result of planResults) {
      if (result.status === 'fulfilled') changePlan[result.value[0]] = result.value[1];
    }
    return {
      change,
      label: change,
      valid: compiled.valid,
      semanticModelFingerprint: compiled.formalFingerprint,
      changeFingerprint: compiled.changeFingerprint,
      sourceFingerprint: hashString(compiled.formalFingerprint + compiled.changeFingerprint),
      ...(runtime.diffSourceFingerprint ? { diffSourceFingerprint: runtime.diffSourceFingerprint } : {}),
      ...(runtime.partitionFingerprints ? { partitionFingerprints: runtime.partitionFingerprints } : {}),
      diff: projectBrowserDiff(compiled.diff),
      ...(runtime.architecture ? { architecture: runtime.architecture } : {}),
      ...(runtime.diffArchitecture ? { diffArchitecture: runtime.diffArchitecture } : {}),
      ...(runtime.likec4Sources && runtime.likec4ElementPaths
        ? { likec4Sources: runtime.likec4Sources, likec4ElementPaths: runtime.likec4ElementPaths }
        : {}),
      ...(runtime.diffLikec4Sources && runtime.diffLikec4ElementPaths
        ? { diffLikec4Sources: runtime.diffLikec4Sources, diffLikec4ElementPaths: runtime.diffLikec4ElementPaths }
        : {}),
      ...(runtime.contracts ? { contracts: runtime.contracts, contractLinks: runtime.contractLinks, contractFingerprint: runtime.contractFingerprint } : {}),
      ...(runtime.authoredViews ? { authoredViews: runtime.authoredViews } : {}),
      diagnostics: compiled.diagnostics,
      ...(Object.keys(changePlan).length > 0 ? { changePlan } : {}),
    };
  } catch (error) {
    return {
      change,
      label: change,
      valid: false,
      diagnostics: [{
        level: 'ERROR',
        code: 'CHANGE_RUNTIME_FAILED',
        path: path.posix.join('.xirang', 'changes', change),
        message: error instanceof Error ? error.message : 'Unable to compile active change',
      }],
    };
  }
}
async function buildCandidateSources(
  projectRoot: string,
  formal: ParsedModel,
): Promise<ViewRuntimeCandidateSource | undefined> {
  const candidateRoot = path.join(projectRoot, XIRANG_DIR_NAME, 'candidate');
  const candidateExists = existsSync(candidateRoot);
  if (!candidateExists) return undefined;

  try {
    const validation = await validateCandidateSnapshot(projectRoot);
    const { result, snapshot } = validation;
    
    const candidateModel = parseSemanticModelFiles(
      snapshot.files
        .filter(file => PARTITIONS.some(p => file.path.startsWith(`${p}/`)))
        .map(file => [file.path, file.bytes.toString('utf8')] as const),
    );

    const runtime = runtimeProjectionFor(
      result.comparison.baseline === 'formal' ? formal.model : undefined,
      candidateModel.model,
      result.valid,
      parsedContracts(candidateModel, candidateRoot),
    );
    // The combined fingerprint includes both candidate content and the formal model baseline
    // so the candidate source invalidates when either changes.
    const formalFp = result.comparison.baseline === 'formal' ? result.comparison.formalFingerprint : ''
    const sourceFingerprint = snapshot.reviewDigest
      ? hashString(snapshot.reviewDigest + formalFp)
      : undefined;

    return {
      id: 'candidate',
      label: 'Candidate',
      source: 'candidate',
      valid: result.valid,
      ...(result.comparison.baseline === 'formal' ? { semanticModelFingerprint: result.comparison.formalFingerprint } : {}),
      ...(sourceFingerprint ? { sourceFingerprint } : {}),
      ...(runtime.partitionFingerprints ? { partitionFingerprints: runtime.partitionFingerprints } : {}),
      ...(result.diff ? { diff: projectBrowserDiff(result.diff) } : {}),
      ...(runtime.architecture ? { architecture: runtime.architecture } : {}),
      ...(runtime.diffArchitecture ? { diffArchitecture: runtime.diffArchitecture } : {}),
      ...(runtime.diffSourceFingerprint ? { diffSourceFingerprint: runtime.diffSourceFingerprint } : {}),
      ...(runtime.diffLikec4Sources && runtime.diffLikec4ElementPaths
        ? { diffLikec4Sources: runtime.diffLikec4Sources, diffLikec4ElementPaths: runtime.diffLikec4ElementPaths }
        : {}),
      ...(runtime.contracts ? { contracts: runtime.contracts, contractLinks: runtime.contractLinks, contractFingerprint: runtime.contractFingerprint } : {}),
      ...(runtime.likec4Sources && runtime.likec4ElementPaths
        ? { likec4Sources: runtime.likec4Sources, likec4ElementPaths: runtime.likec4ElementPaths }
        : {}),
      ...(runtime.authoredViews ? { authoredViews: runtime.authoredViews } : {}),
      diagnostics: result.diagnostics,
    };
  } catch (error) {
    return {
      id: 'candidate',
      label: 'Candidate',
      source: 'candidate',
      valid: false,
      diagnostics: [{
        level: 'ERROR',
        code: 'CANDIDATE_RUNTIME_FAILED',
        path: path.posix.join('.xirang', 'candidate'),
        message: error instanceof Error ? error.message : 'Unable to build Candidate sources',
      }],
    };
  }
}

function retainLastKnownGood<T extends ViewRuntimeChangeDerivedView | ViewRuntimeCandidateSource>(next: T, previous?: T): T {
  if (next.valid || !previous?.contracts) return next;
  return {
    ...previous,
    valid: false,
    diagnostics: next.diagnostics,
    ...('change' in next && previous.diff ? { diff: { ...previous.diff, valid: false, diagnostics: next.diagnostics } } : {}),
    ...('changePlan' in next ? { changePlan: next.changePlan } : {}),
  };
}

export async function buildViewRuntimeSnapshot(
  projectRoot: string,
  options: { previous?: ViewRuntimeSnapshot; onlyChange?: string; onlyCandidate?: boolean } = {},
): Promise<ViewRuntimeSnapshot> {
  const formal = await readFormalSemanticModel(projectRoot);
  if (options.onlyCandidate) {
    // A Candidate-only edit cannot change the formal model; reuse its derived sources when
    // the fingerprint is unchanged and fall back to a full rebuild otherwise (e.g. a
    // dropped watcher event during promotion).
    const formalFingerprint = hashString(JSON.stringify(partitionFingerprints(formal.model)));
    const previous = options.previous;
    if (previous && previous.model.sourceFingerprint === formalFingerprint
      && previous.model.contractFingerprint === parsedContracts(formal, path.join(projectRoot, XIRANG_DIR_NAME, 'model')).contractFingerprint) {
      const { candidate: _previousCandidate, ...rest } = previous;
      const nextCandidate = await buildCandidateSources(projectRoot, formal);
      const candidate = nextCandidate ? retainLastKnownGood(nextCandidate, previous.candidate) : undefined;
      return { ...rest, ...(candidate ? { candidate } : {}) };
    }
  }
  const changes = await listActiveChanges(projectRoot);
  const previous = options.previous?.changes ?? {};
  const entries = await Promise.all(
    changes.map(async change => {
      const cached = options.onlyChange && options.onlyChange !== change ? previous[change] : undefined;
      return [change, cached ?? retainLastKnownGood(await buildChangeDerivedView(projectRoot, change, formal), previous[change])] as const;
    }),
  );
  const sources = Object.fromEntries(entries);

  const [candidateSources, semanticModel] = await Promise.all([
    buildCandidateSources(projectRoot, formal),
    buildSemanticModelSource(formal, projectRoot),
  ]);

  // The Browser server consumes the resolved selection directly, so closure, exclude precedence
  // and virtual-root detection stay in one place instead of being re-derived per consumer.
  const authoredViews = sourceAuthoredViews(formal.model);

  return {
    version: 5,
    modelFingerprint: semanticModel.sourceFingerprint,
    model: semanticModel,
    authoredViews,
    ...(candidateSources ? { candidate: retainLastKnownGood(candidateSources, options.previous?.candidate) } : {}),
    changes: sources,
  };
}

async function writeViewRuntimeSnapshot(snapshot: ViewRuntimeSnapshot, directory: string): Promise<string> {
  const target = path.join(directory, 'xirang-change-manifest.json');
  const temporary = `${target}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(temporary, JSON.stringify(snapshot));
    // On Windows an open reader can briefly prevent replacing the manifest.
    for (let retryDelay = 10; ; retryDelay *= 2) {
      try {
        await fs.rename(temporary, target);
        return target;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EPERM' || retryDelay > 80) throw error;
        await delay(retryDelay);
      }
    }
  } catch (error) {
    try {
      await fs.rm(temporary, { force: true });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Unable to publish or clean up the view manifest');
    }
    throw error;
  }
}

/**
 * Normalizes a filesystem watcher path to a forward-slash, relative-to-XIRANG_DIR string.
 * Handles both POSIX and Windows separators so the same detection keys work on all platforms.
 */
export function normalizeWatcherPath(raw: Buffer | string, root?: string): string | null {
  const value = raw.toString().replace(/\\/g, '/');
  if (!root) return value;
  const rootPath = path.resolve(root);
  const absolute = path.resolve(rootPath, value);
  const relative = path.relative(rootPath, absolute);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join('/');
}

export function changeFromWatcherPath(normalized: string): string | null {
  const change = normalized.match(/^changes\/([^/]+)(?:\/|$)/)?.[1];
  return change && change !== 'archive' ? change : null;
}

export type WatcherRefresh = { all: true } | { all: false; change: string } | { all: false; candidate: true };

export function watcherRefreshForPath(normalized: string | null): WatcherRefresh | null {
  if (normalized === null || normalized === 'changes/archive' || normalized.startsWith('changes/archive/')) {
    return { all: true };
  }
  if (PARTITIONS.some(partition => normalized.startsWith(`model/${partition}/`))) return { all: true };
  if (normalized === 'candidate' || normalized.startsWith('candidate/')) return { all: false, candidate: true };
  const change = changeFromWatcherPath(normalized);
  return change ? { all: false, change } : null;
}

export class ViewCommand {
  constructor(private readonly launch: ViewLauncher = launchEmbeddedLikeC4) {}

  async execute(startPath: string = '.', options: { listen?: string; port?: number; json?: boolean } = {}): Promise<void> {
    const projectRoot = findXirangProjectRoot(startPath);
    if (!projectRoot) {
      throw new Error('未找到 Xirang 项目');
    }

    const snapshotDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-view-'));
    try {
      let runtimeSnapshot = await buildViewRuntimeSnapshot(projectRoot);
      const changeManifestFile = await writeViewRuntimeSnapshot(runtimeSnapshot, snapshotDirectory);
      let sourceWatcher: FSWatcher | undefined;
      let refreshTimer: NodeJS.Timeout | undefined;
      let refreshing = Promise.resolve();
      let refreshAll = false;
      let refreshCandidate = false;
      const refreshChanges = new Set<string>();
      const refresh = () => {
        const all = refreshAll;
        const candidate = refreshCandidate;
        const changes = [...refreshChanges];
        refreshAll = false;
        refreshCandidate = false;
        refreshChanges.clear();
        refreshing = refreshing.then(async () => {
          let next = runtimeSnapshot;
          if (all) next = await buildViewRuntimeSnapshot(projectRoot, { previous: runtimeSnapshot });
          else {
            for (const change of changes) {
              next = await buildViewRuntimeSnapshot(projectRoot, { previous: next, onlyChange: change });
            }
            if (candidate) {
              next = await buildViewRuntimeSnapshot(projectRoot, { previous: next, onlyCandidate: true });
            }
          }
          if (all) await generateLikeC4Artifacts(projectRoot);
          await writeViewRuntimeSnapshot(next, snapshotDirectory);
          runtimeSnapshot = next;
        }).catch(error => {
          diagnostic(`View refresh failed: ${describeError(error)}`, 'VIEW_RUNTIME_REFRESH_FAILED', options.json);
        });
      };
      try {
        sourceWatcher = watch(path.join(projectRoot, XIRANG_DIR_NAME), { recursive: true }, (_event, filename) => {
          const normalized = filename
            ? normalizeWatcherPath(filename, path.join(projectRoot, XIRANG_DIR_NAME))
            : null;
          if (filename && !normalized) return;
          const requested = watcherRefreshForPath(normalized);
          if (!requested) return;
          if (requested.all) refreshAll = true;
          else if ('candidate' in requested) refreshCandidate = true;
          else refreshChanges.add(requested.change);
          if (refreshTimer) clearTimeout(refreshTimer);
          refreshTimer = setTimeout(refresh, 75);
        });
      } catch {
        sourceWatcher = undefined;
      }
      try {
        await this.launch({
          projectRoot,
          likec4SourceDir: await generateLikeC4Artifacts(projectRoot),
          changeManifestFile,
          listen: options.listen,
          port: options.port,
          json: options.json,
        });
      } finally {
        sourceWatcher?.close();
        if (refreshTimer) clearTimeout(refreshTimer);
        await refreshing;
      }
    } finally {
      await fs.rm(snapshotDirectory, { recursive: true, force: true });
    }
  }
}
