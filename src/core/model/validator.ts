import { CONTRACT_STRUCTURE_GUIDANCE } from '../validation/constants.js';
import { validateBusinessSpecification } from './business-specification.js';
import {
  DIAGNOSTIC_UNIT,
  mayIntroduceIdentity,
  IDENTITY_PATTERN,
  RESERVED_AUTHORED_VIEW_IDENTITY,
  relationshipIdentity,
  type DiagnosticEntity,
  type ElementKind,
  type ModelDiagnostic,
  type SemanticModel,
} from './types.js';

function error(code: string, message: string, identity?: string, entity?: DiagnosticEntity, unit?: ModelDiagnostic[typeof DIAGNOSTIC_UNIT]): ModelDiagnostic {
  return {
    level: 'ERROR',
    code,
    path: '',
    message,
    ...(identity ? { identity } : {}),
    ...(entity ? { entity } : {}),
    ...(unit ? { [DIAGNOSTIC_UNIT]: unit } : {}),
  };
}

function checkIdentities(model: SemanticModel, diagnostics: ModelDiagnostic[]): void {
  const identities: Array<[string, DiagnosticEntity, string]> = [
    ...model.elements.map(item => ['element', 'element-declaration', item.declaration.identity] as [string, DiagnosticEntity, string]),
    ...model.elementKinds.map(item => ['element kind', 'element-kind', item.identity] as [string, DiagnosticEntity, string]),
    ...model.relationshipKinds.map(item => ['relationship kind', 'relationship-kind', item.identity] as [string, DiagnosticEntity, string]),
    ...model.views.map(item => ['authored view', 'authored-view', item.identity] as [string, DiagnosticEntity, string]),
  ];
  for (const [label, entity, identity] of identities) {
    if (!IDENTITY_PATTERN.test(identity)) {
      diagnostics.push(error('INVALID_IDENTITY', `Invalid ${label} identity: ${identity}`, identity, entity));
    }
  }

  for (const view of model.views) {
    if (view.identity === RESERVED_AUTHORED_VIEW_IDENTITY) {
      diagnostics.push(error(
        'RESERVED_VIEW_IDENTITY',
        'Authored View identity full-model is reserved for the default Full Model',
        view.identity,
        'authored-view',
      ));
    }
  }

  for (const [label, entity, items] of [
    ['element', 'element-declaration', model.elements.map(item => item.declaration.identity)],
    ['authored view', 'authored-view', model.views.map(item => item.identity)],
  ] as const) {
    const seen = new Set<string>();
    for (const identity of items) {
      if (seen.has(identity)) diagnostics.push(error('DUPLICATE_IDENTITY', `Duplicate ${label} identity: ${identity}`, identity, entity));
      seen.add(identity);
    }
  }

  const kindScopes = new Map<string, DiagnosticEntity>();
  for (const [entity, items] of [
    ['element-kind', model.elementKinds],
    ['relationship-kind', model.relationshipKinds],
  ] as const) {
    for (const item of items) {
      const previous = kindScopes.get(item.identity);
      if (previous !== undefined) {
        diagnostics.push(error('DUPLICATE_KIND_IDENTITY', `Duplicate kind identity in Metamodel: ${item.identity}`, item.identity, previous));
      } else {
        kindScopes.set(item.identity, entity);
      }
    }
  }
}

function containmentCycle(parents: Map<string, string | null>): string[] | null {
  const completed = new Set<string>();
  for (const start of parents.keys()) {
    if (completed.has(start)) continue;
    const seen = new Map<string, number>();
    const trail: string[] = [];
    let current: string | null = start;
    while (current !== null && parents.has(current) && !completed.has(current)) {
      const position = seen.get(current);
      if (position !== undefined) return [...trail.slice(position), current];
      seen.set(current, trail.length);
      trail.push(current);
      current = parents.get(current) ?? null;
    }
    for (const identity of trail) completed.add(identity);
  }
  return null;
}

type CouldBeOmitted = (entity: DiagnosticEntity, identity?: string) => boolean;

function checkKindReferences(model: SemanticModel, kinds: Map<string, ElementKind>, diagnostics: ModelDiagnostic[], omitted: CouldBeOmitted): void {
  for (const element of model.elements) {
    const { identity, kind } = element.declaration;
    if (!kinds.has(kind) && !omitted('element-kind', kind)) {
      diagnostics.push(error('UNDECLARED_ELEMENT_KIND', `Element ${identity} references undeclared Element Kind ${kind}`, identity, 'element-declaration'));
    }
  }

  const constraints: Array<[string, DiagnosticEntity, string, string[] | undefined]> = [
    ...model.elementKinds.flatMap(kind => [
      [kind.identity, 'element-kind', 'parents', kind.parents],
      [kind.identity, 'element-kind', 'children', kind.children],
    ] as Array<[string, DiagnosticEntity, string, string[] | undefined]>),
    ...model.relationshipKinds.flatMap(kind => [
      [kind.identity, 'relationship-kind', 'sourceKinds', kind.sourceKinds],
      [kind.identity, 'relationship-kind', 'targetKinds', kind.targetKinds],
    ] as Array<[string, DiagnosticEntity, string, string[] | undefined]>),
  ];
  for (const [owner, entity, field, references] of constraints) {
    for (const reference of references ?? []) {
      if (!kinds.has(reference) && !omitted('element-kind', reference)) {
        diagnostics.push(error(
          'UNRESOLVED_KIND_REFERENCE',
          `Kind ${owner} ${field} references undeclared Element Kind ${reference}`,
          owner,
          entity,
        ));
      }
    }
  }
}

function checkHierarchy(model: SemanticModel, kinds: Map<string, ElementKind>, diagnostics: ModelDiagnostic[], omitted: CouldBeOmitted, modified: CouldBeOmitted): void {
  const declarations = model.elements.map(item => item.declaration);
  const byIdentity = new Map(declarations.map(item => [item.identity, item]));
  const roots: string[] = [];

  let possibleRoot = omitted('element-declaration') || declarations.some(d => modified('element-declaration', d.identity)
    || (d.parent === null && modified('element-kind', d.kind)));
  for (const declaration of declarations) {
    if (!kinds.has(declaration.kind) && omitted('element-kind', declaration.kind)) {
      possibleRoot ||= declaration.parent === null;
      continue;
    }
    const isRootKind = kinds.get(declaration.kind)?.root === true;
    if (isRootKind && declaration.parent === null) roots.push(declaration.identity);
    if (isRootKind && declaration.parent !== null) {
      diagnostics.push(error('INVALID_PROJECT_ROOT', `Project Root ${declaration.identity} must not have a parent`, declaration.identity, 'element-declaration'));
    }
    if (!isRootKind && declaration.parent === null) {
      diagnostics.push(error('MISSING_PARENT', `Non-root element ${declaration.identity} has no parent`, declaration.identity, 'element-declaration'));
    }
  }

  if (roots.length === 0 && !possibleRoot) diagnostics.push(error('MISSING_PROJECT_ROOT', 'Semantic Model has no Project Root'));
  else if (roots.length > 1) {
    diagnostics.push(error('MULTIPLE_PROJECT_ROOTS', `Semantic Model has multiple Project Roots: ${roots.join(', ')}`));
  }

  const cycle = containmentCycle(new Map(declarations.map(item => [item.identity, item.parent])));
  if (cycle) diagnostics.push(error('CONTAINMENT_CYCLE', `Containment cycle detected: ${cycle.join(' → ')}`, cycle[0], 'element-declaration'));

  for (const declaration of declarations) {
    if (declaration.parent === null) continue;
    const parent = byIdentity.get(declaration.parent);
    if (!parent) {
      if (omitted('element-declaration', declaration.parent)) continue;
      diagnostics.push(error('MISSING_PARENT', `Element ${declaration.identity} references missing parent ${declaration.parent}`, declaration.identity, 'element-declaration'));
      continue;
    }
    const parentKind = kinds.get(parent.kind);
    const childKind = kinds.get(declaration.kind);
    if (parentKind?.children && !parentKind.children.includes(declaration.kind)
      || childKind?.parents && !childKind.parents.includes(parent.kind)) {
      diagnostics.push(error(
        'INVALID_CONTAINMENT',
        `Invalid containment: ${parent.identity} (${parent.kind}) → ${declaration.identity} (${declaration.kind})`,
        declaration.identity,
        'element-declaration',
      ));
    }
  }
}

function checkRelationships(model: SemanticModel, diagnostics: ModelDiagnostic[], omitted: CouldBeOmitted): void {
  const kindOf = new Map(model.elements.map(item => [item.declaration.identity, item.declaration.kind]));
  const relationshipKinds = new Map(model.relationshipKinds.map(item => [item.identity, item]));
  const seen = new Set<string>();

  for (const relationship of model.relationships) {
    const label = `${relationship.source} -[${relationship.kind}]-> ${relationship.target}`;
    const key = relationshipIdentity(relationship);
    const unit = { entity: 'relationship', identity: key } as const;
    if (seen.has(key)) diagnostics.push(error('DUPLICATE_RELATION', `Duplicate relation: ${label}`, relationship.source, 'element-declaration', unit));
    seen.add(key);

    const source = kindOf.get(relationship.source);
    const target = kindOf.get(relationship.target);
    const definition = relationshipKinds.get(relationship.kind);
    if (!definition && !omitted('relationship-kind', relationship.kind)) {
      diagnostics.push(error(
        'UNDECLARED_RELATIONSHIP_KIND',
        `Relationship ${label} references undeclared Relationship Kind ${relationship.kind}`,
        relationship.source,
        'element-declaration',
        unit,
      ));
    }
    if (source === undefined || target === undefined) {
      if ((source === undefined && !omitted('element-declaration', relationship.source))
        || (target === undefined && !omitted('element-declaration', relationship.target))) {
        diagnostics.push(error('INVALID_RELATION_ENDPOINT', `Relation ${label} has an unresolved endpoint`, relationship.source, 'element-declaration', unit));
      }
      continue;
    }
    if (definition?.sourceKinds && !definition.sourceKinds.includes(source)
      || definition?.targetKinds && !definition.targetKinds.includes(target)) {
      diagnostics.push(error('INVALID_RELATION_ENDPOINT', `Invalid ${relationship.kind} endpoints: ${relationship.source} (${source}) → ${relationship.target} (${target})`, relationship.source, 'element-declaration', unit));
    }
  }
}

function checkContracts(model: SemanticModel, diagnostics: ModelDiagnostic[]): void {
  for (const element of model.elements) {
    const elementIdentity = element.declaration.identity;
    const sectionNames = new Set<string>();
    for (const section of element.sections) {
      const unit = { entity: 'section', identity: `${elementIdentity}#${section.name}` } as const;
      if (sectionNames.has(section.name)) {
        diagnostics.push(error(
          'DUPLICATE_SECTION_NAME',
          `Element ${elementIdentity} has duplicate Section name ${section.name}`,
          elementIdentity,
          'element-declaration',
          unit,
        ));
      }
      sectionNames.add(section.name);

      const acceptanceCaseNames = new Set<string>();
      for (const acceptanceCase of section.acceptanceCases) {
        if (acceptanceCaseNames.has(acceptanceCase.name)) {
          diagnostics.push(error(
            'DUPLICATE_ACCEPTANCE_CASE_NAME',
            `Section ${elementIdentity}#${section.name} has duplicate Acceptance Case name ${acceptanceCase.name}`,
            elementIdentity,
            'element-declaration',
            unit,
          ));
        }
        acceptanceCaseNames.add(acceptanceCase.name);
      }
    }
  }
}

function checkViews(model: SemanticModel, diagnostics: ModelDiagnostic[], omitted: CouldBeOmitted): void {
  const elements = new Set(model.elements.map(element => element.declaration.identity));
  for (const view of model.views) {
    const references = [
      ...(view.of === undefined ? [] : [view.of]),
      ...(view.include === '*' ? [] : view.include),
      ...(view.exclude ?? []),
    ];
    for (const reference of references) {
      if (!elements.has(reference) && !omitted('element-declaration', reference)) {
        diagnostics.push(error(
          'UNRESOLVED_VIEW_REFERENCE',
          `Authored View ${view.identity} references undeclared Element ${reference}`,
          view.identity,
          'authored-view',
        ));
      }
    }
  }
}

export function validateSemanticModel(
  model: SemanticModel,
  sourceIssues: readonly ModelDiagnostic[] = [],
  mayOmitSection: (host: string, title?: string) => boolean = () => false,
): ModelDiagnostic[] {
  const owners = sourceIssues.flatMap(issue => issue.omittedOwner ? [issue.omittedOwner] : []);
  const matches = (subset: typeof owners): CouldBeOmitted => (entity, identity) => subset.some(owner =>
    (!owner.entity || owner.entity === entity) && (!identity || !owner.identity || owner.identity === identity));
  const omitted = matches(owners.filter(mayIntroduceIdentity));
  const diagnostics: ModelDiagnostic[] = [];
  const kinds = new Map(model.elementKinds.map(item => [item.identity, item]));

  checkIdentities(model, diagnostics);
  checkKindReferences(model, kinds, diagnostics, omitted);
  checkHierarchy(model, kinds, diagnostics, omitted, matches(owners.filter(owner => owner.operation === 'MODIFIED')));
  checkRelationships(model, diagnostics, omitted);
  checkContracts(model, diagnostics);
  checkViews(model, diagnostics, omitted);

  for (const kind of model.elementKinds) {
    if (kind.contractFormat === 'business-specification' && kind.contract !== 'required') {
      diagnostics.push(error(
        'INVALID_BUSINESS_CONTRACT_POLICY',
        `Business Element Kind ${kind.identity} must declare contract: required`,
        kind.identity,
        'element-kind',
      ));
    }
  }
  for (const element of model.elements) {
    if (kinds.get(element.declaration.kind)?.contractFormat === 'business-specification') {
      diagnostics.push(...validateBusinessSpecification(element, name => mayOmitSection(element.declaration.identity, name)));
    }
    if (kinds.get(element.declaration.kind)?.contract === 'required' && element.sections.length === 0 && !mayOmitSection(element.declaration.identity)) {
      diagnostics.push(error(
        'MISSING_REQUIRED_CONTRACT',
        `Element ${element.declaration.identity} (${element.declaration.kind}) requires at least one Section. ${CONTRACT_STRUCTURE_GUIDANCE}`,
        element.declaration.identity,
        'element-declaration',
      ));
    }
  }
  return diagnostics;
}
