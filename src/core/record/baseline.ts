import { canonicalJson } from '../semantic-diff.js';
import { compareUtf8Bytes } from '../candidate/canonical.js';
import { relationshipIdentity, type SemanticModel } from '../model/types.js';
import { structureIdentities } from './structure.js';
import type { DesignRecordPayload, RelevantSemanticModelBaseline } from './types.js';

function normalized(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalized);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key,
    ['parents', 'children', 'sourceKinds', 'targetKinds', 'include', 'exclude'].includes(key) && Array.isArray(item)
      ? [...item].sort(compareUtf8Bytes) : normalized(item),
  ]));
}

export function captureRelevantBaseline(
  model: SemanticModel | null,
  payload: DesignRecordPayload,
): RelevantSemanticModelBaseline {
  if (!model) return { modelState: 'absent', objects: {} };
  const objects = new Map<string, unknown>();
  const elements = new Map(model.elements.map(item => [item.declaration.identity, item]));
  const kinds = new Map(model.elementKinds.map(item => [item.identity, item]));
  const relationKinds = new Map(model.relationshipKinds.map(item => [item.identity, item]));
  const views = new Map(model.views.map(item => [item.identity, item]));
  const pending = [...new Set([...payload.relatedIdentities, ...structureIdentities(payload.structure)])];
  const seen = new Set<string>();
  while (pending.length) {
    const identity = pending.pop()!;
    if (seen.has(identity)) continue;
    seen.add(identity);
    const element = elements.get(identity);
    const kind = kinds.get(identity);
    const relationKind = relationKinds.get(identity);
    const view = views.get(identity);
    if (!element && !kind && !relationKind && !view) objects.set(`identity:${identity}`, null);
    if (element) {
      objects.set(`element:${identity}`, element);
      pending.push(element.declaration.kind);
      if (element.declaration.parent) pending.push(element.declaration.parent);
    }
    if (kind) {
      objects.set(`element-kind:${identity}`, kind);
      pending.push(...(kind.parents ?? []), ...(kind.children ?? []));
    }
    if (relationKind) {
      objects.set(`relationship-kind:${identity}`, relationKind);
      pending.push(...(relationKind.sourceKinds ?? []), ...(relationKind.targetKinds ?? []));
    }
    if (view) objects.set(`view:${identity}`, view);
    for (const relation of model.relationships) {
      if (relation.source === identity || relation.target === identity || relation.kind === identity) {
        objects.set(`relationship:${relationshipIdentity(relation)}`, relation);
        pending.push(relation.source, relation.target, relation.kind);
      }
    }
  }
  return { modelState: 'present', objects: Object.fromEntries([...objects].sort(([a], [b]) => compareUtf8Bytes(a, b)).map(([key, value]) => [key, normalized(value)])) };
}

export interface BaselineDriftResult {
  status: 'fresh' | 'unrelated-drift' | 'relevant-drift';
  changed: string[];
  current: RelevantSemanticModelBaseline;
}

export function classifyBaselineDrift(
  savedFingerprint: string, currentFingerprint: string,
  saved: RelevantSemanticModelBaseline, model: SemanticModel | null,
  payload: DesignRecordPayload,
): BaselineDriftResult {
  const current = captureRelevantBaseline(model, payload);
  const keys = [...new Set([...Object.keys(saved.objects), ...Object.keys(current.objects)])].sort(compareUtf8Bytes);
  const changed = keys.filter(key => canonicalJson(saved.objects[key]) !== canonicalJson(current.objects[key]));
  if (saved.modelState !== current.modelState) changed.unshift('model-state');
  return {
    status: changed.length ? 'relevant-drift' : savedFingerprint === currentFingerprint ? 'fresh' : 'unrelated-drift',
    changed, current,
  };
}

export type CoverageLocation =
  | { element: string; section?: string; acceptanceCase?: string }
  | { relationship: { source: string; kind: string; target: string } }
  | { elementKind: string }
  | { relationshipKind: string }
  | { view: string };

export type CoverageRef = CoverageLocation | { identity: string };
export type CoverageBaseline = Array<{ ref: CoverageRef; value: unknown }>;

function readCoverageRef(model: SemanticModel, ref: CoverageRef): { identity: string; value: unknown } {
  if ('identity' in ref) {
    const { identity } = ref;
    return { identity, value: [
      model.elements.find(item => item.declaration.identity === identity),
      model.elementKinds.find(item => item.identity === identity),
      model.relationshipKinds.find(item => item.identity === identity),
      model.views.find(item => item.identity === identity),
    ].map(item => item ?? null) };
  }
  if ('element' in ref) {
    const element = model.elements.find(item => item.declaration.identity === ref.element);
    if (!ref.section) return { identity: ref.element, value: element?.declaration ?? null };
    const section = element?.sections.find(item => item.name === ref.section);
    const identity = `${ref.element}#${ref.section}`;
    if (!ref.acceptanceCase) return { identity, value: section ?? null };
    return { identity: `${identity}#${ref.acceptanceCase}`, value: section?.acceptanceCases.find(item => item.name === ref.acceptanceCase) ?? null };
  }
  if ('relationship' in ref) {
    const identity = relationshipIdentity(ref.relationship);
    return { identity, value: model.relationships.some(item => relationshipIdentity(item) === identity) };
  }
  if ('elementKind' in ref) return { identity: ref.elementKind, value: model.elementKinds.find(item => item.identity === ref.elementKind) ?? null };
  if ('relationshipKind' in ref) return { identity: ref.relationshipKind, value: model.relationshipKinds.find(item => item.identity === ref.relationshipKind) ?? null };
  return { identity: ref.view, value: model.views.find(item => item.identity === ref.view) ?? null };
}

/** Coverage watches direct references, not the traversal used to review Record context. */
export function coverageRefs(payload: DesignRecordPayload, locations: CoverageLocation[]): CoverageRef[] {
  const refs: CoverageRef[] = [
    ...payload.relatedIdentities.map(identity => ({ identity })),
    ...payload.structure.elements.map(({ identity }) => ({ element: identity })),
    ...payload.structure.relationships.map(({ source, kind, target }) => ({ relationship: { source, kind, target } })),
    ...payload.structure.elementKinds.map(({ identity }) => ({ elementKind: identity })),
    ...payload.structure.relationshipKinds.map(({ identity }) => ({ relationshipKind: identity })),
    ...locations,
  ];
  return [...new Map(refs.map(ref => [canonicalJson(ref), ref])).values()];
}

export function captureCoverageBaseline(model: SemanticModel, payload: DesignRecordPayload, locations: CoverageLocation[]): CoverageBaseline {
  return coverageRefs(payload, locations).map(ref => ({ ref, value: normalized(readCoverageRef(model, ref).value) }));
}

export function changedCoverageIdentities(model: SemanticModel, baseline: CoverageBaseline): string[] {
  return [...new Set(baseline.flatMap(({ ref, value }) => {
    const current = readCoverageRef(model, ref);
    return canonicalJson(value) === canonicalJson(normalized(current.value)) ? [] : [current.identity];
  }))].sort(compareUtf8Bytes);
}
