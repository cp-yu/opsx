import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Validator } from '../../src/core/validation/validator.js';
import { compileChange } from '../../src/core/change-compiler.js';
import { elementUnit, minimalModel, writeChangeDelta, writeProjectModel } from '../helpers/model-fixture.js';

const OLD_CONTRACT = '## Specification\n\n### Section: Old behavior\nThe system SHALL behave.\n\n#### Acceptance Case: Existing acceptanceCase\n- **WHEN** old\n- **THEN** result';

describe('compileChange', () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'xirang-change-compiler-'));
    await writeProjectModel(root, {
      elementKinds: [
        { identity: 'project', root: true, children: ['capability'] },
        { identity: 'domain' },
        { identity: 'capability', parents: ['project', 'capability'] },
      ],
      relationshipKinds: [{ identity: 'invokes' }],
      elements: [
        { identity: 'project.root', kind: 'project', parent: null, title: 'Root', definition: 'Root' },
        { identity: 'old.id', parent: 'project.root', title: 'Old', definition: 'Old summary', sections: OLD_CONTRACT },
        { identity: 'old.child', parent: 'old.id', title: 'Child', definition: 'Child summary' },
        { identity: 'consumer.id', parent: 'project.root', title: 'Consumer', definition: 'Consumer summary' },
      ],
      relationships: [{ source: 'consumer.id', kind: 'invokes', target: 'old.id' }],
    });
  });

  afterEach(async () => fs.rm(root, { recursive: true, force: true }));

  it('owns the Change title used by Show and List', async () => {
    const titled = await writeChangeDelta(root, 'titled-change', {});
    await fs.mkdir(titled, { recursive: true });
    await fs.writeFile(path.join(titled, 'proposal.md'), '# Change: Compiler title\n\n## Why\nReason.\n');
    const canonical = await writeChangeDelta(root, 'canonical-change', {});
    await fs.mkdir(canonical, { recursive: true });
    await fs.writeFile(path.join(canonical, 'proposal.md'), '## Why\nReason.\n\n## What Changes\nNone.\n');

    expect((await compileChange(root, 'titled-change')).title).toBe('Compiler title');
    expect((await compileChange(root, 'canonical-change')).title).toBe('canonical-change');
  });

  it('compiles Declaration and Contract deltas from one immutable Formal snapshot', async () => {
    await writeChangeDelta(root, 'change-a', {
      'elements/old.id.md': '---\noperation: MODIFIED\nentity: element-declaration\nidentity: old.id\nkind: capability\nparent: project.root\ntitle: Old\ndefinition: Changed summary\n---\n\n'
        + '## MODIFIED Sections\n\n### Section: Old behavior\nThe system SHALL behave differently.\n\n#### Acceptance Case: Existing acceptanceCase\n- **WHEN** old\n- **THEN** changed result\n',
    });

    const result = await compileChange(root, 'change-a');

    expect(result.diagnostics).toEqual([]);
    expect(result.valid).toBe(true);
    const compiled = result.target!.elements.find(item => item.declaration.identity === 'old.id')!;
    expect(compiled.declaration.definition).toBe('Changed summary');
    expect(compiled.sections[0].body).toContain('behave differently');
    expect(result.diff.entries).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'element-declaration', identity: 'old.id', operation: 'MODIFIED', declaredOperation: 'MODIFIED' }),
      expect.objectContaining({ kind: 'section', identity: 'old.id#Old behavior', operation: 'MODIFIED' }),
    ]));
  });

  it.each([
    ['kind: "bad kind"', 'INVALID_ELEMENT_KIND'],
    ['parent: invalid/parent', 'INVALID_ELEMENT_PARENT'],
    ['typo: true', 'UNSUPPORTED_DELTA_FIELD'],
    ['title: 100', 'INVALID_ELEMENT_TITLE'],
  ])('isolates invalid Declaration %s independently of Section storage', async (field, code) => {
    const host = { identity: 'old.id', parent: 'project.root' };
    const declaration = elementUnit(host).replace(/^---/, '---\noperation: MODIFIED')
      .replace(new RegExp(`^${field.split(':')[0]}:.*$`, 'm'), '');
    const invalid = declaration.replace('operation: MODIFIED', `operation: MODIFIED\n${field}`);
    for (const normative of [true, false]) {
      const body = `## ADDED Sections\n\n### Section: New rule\n\nThe system ${normative ? 'MUST' : 'may'} keep the rule.\n`;
      for (const together of [false, true]) {
        const file = 'elements/declaration.md';
        const sectionFile = together ? file : 'elements/rule.md';
        const files = new Map([[file, invalid + (together ? body : '')]]);
        if (!together) files.set(sectionFile, elementUnit({ ...host, sections: body }));
        const result = await compileChange(root, 'mixed', { deltaFiles: files });
        expect.soft(result.valid).toBe(false);
        expect.soft(result.diff.entries.map(({ kind, identity, operation }) => [kind, identity, operation]))
          .toEqual([['section', 'old.id#New rule', 'ADDED']]);
        expect.soft(result.diagnostics.map(({ code, source, path, identity }) => [code, source, path, identity])).toEqual([
          [code, 'delta', file, host.identity],
          ...(normative ? [] : [['SECTION_NO_NORMATIVE_KEYWORD', 'delta', sectionFile, 'old.id#New rule']]),
        ]);
      }
    }
  });

  it.each([
    ['definition: ""', 'MISSING_ELEMENT_DEFINITION'], ['kind: [invalid]', 'INVALID_ELEMENT_KIND'],
  ])('does not let a Section-only header error (%s) veto another source’s Declaration operation', async (field, code) => {
    const host = { identity: 'old.id', parent: 'project.root' };
    const renamed = elementUnit({ ...host, title: 'Renamed', definition: 'Old summary' }).replace(/^---/, '---\noperation: MODIFIED');
    const sections = elementUnit({ ...host, sections: '## MODIFIED Sections\n\n### Section: Old behavior\n\nThe system MUST keep the update.' })
      .replace(new RegExp(`^${field.split(':')[0]}:.*$`, 'm'), field);
    for (const claim of [false, true]) {
      const result = await compileChange(root, 'split-operations', { deltaFiles: new Map([
        ['elements/rename.md', renamed], ['elements/sections.md', claim ? sections.replace(/^---/, '---\noperation: MODIFIED') : sections],
      ]) });
      expect(result.valid).toBe(false);
      expect(result.target).toBeNull();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code, identity: host.identity, path: 'elements/sections.md' }));
      expect(result.diff.entries.map(({ kind, identity }) => [kind, identity])).toEqual([
        ...(claim ? [] : [['element-declaration', host.identity]]), ['section', 'old.id#Old behavior'],
      ]);
    }
  });

  it('does not present an incomplete baseline as a complete target even without an addition', async () => {
    await fs.writeFile(path.join(root, '.xirang/model/views/opaque.md'), '---\nentity: element-declaration\ntitle: [\n---\n');
    const result = await compileChange(root, 'partial', { deltaFiles: new Map() });
    expect(result.valid).toBe(false);
    expect(result.target).toBeNull();
  });

  it('reports identity precondition failures against the Formal model', async () => {
    await writeChangeDelta(root, 'broken', {
      'elements/00-navigation.md': '---\nentity: element-declaration\nidentity: old.id\nkind: capability\nparent: project.root\ntitle: Old\ndefinition: Old summary\n---\n',
      'elements/old.id.md': '---\noperation: ADDED\nentity: element-declaration\nidentity: old.id\nkind: capability\nparent: project.root\ntitle: Old duplicate\ndefinition: Duplicate\n---\n',
      'elements/ghost.id.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: ghost.id\n---\n',
    });

    const result = await compileChange(root, 'broken');

    expect(result.valid).toBe(false);
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'ADDED_IDENTITY_EXISTS', path: 'elements/old.id.md' }),
      expect.objectContaining({ code: 'REMOVED_IDENTITY_MISSING' }),
    ]));
  });

  it('locates diagnostics at the actual storage unit, never a fixed partition prefix', async () => {
    await writeChangeDelta(root, 'orphan', {
      'elements/old.id.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: old.id\n---\n',
    });

    const result = await compileChange(root, 'orphan');

    expect(result.valid).toBe(false);
    const missingParent = result.diagnostics.find(item => item.code === 'MISSING_PARENT');
    expect(missingParent?.path).toBe('elements/old.child.md');
    expect(result.diagnostics.every(item => item.path !== 'architecture-delta.c4')).toBe(true);
  });

  it('keeps entity-precise already-applied suppression across same-identity entries', async () => {
    await fs.rm(path.join(root, '.xirang', 'model'), { recursive: true, force: true });
    await writeProjectModel(root, minimalModel({
      elementKinds: [{ identity: 'x' }],
      elements: [{ identity: 'x', kind: 'x', parent: 'root', title: 'X', definition: 'Element X base.' }],
    }));
    await writeChangeDelta(root, 'sup', {
      'elements/x.md': '---\noperation: ADDED\nentity: element-declaration\nidentity: x\nkind: x\nparent: root\ntitle: X\ndefinition: Element X changed.\n---\n',
      'metamodel/x.md': '---\noperation: MODIFIED\nentity: element-kind\nidentity: x\ncontract: optional\n---\n',
    });

    const result = await compileChange(root, 'sup', { allowAlreadyApplied: true });

    expect(result.valid).toBe(false);
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'ADDED_IDENTITY_EXISTS', identity: 'x' }),
    ]));
  });

  it('locates element diagnostics at the element unit when a kind shares the identity', async () => {
    await writeProjectModel(root, minimalModel({
      elementKinds: [{ identity: 'implementation' }],
      elements: [{ identity: 'implementation', kind: 'implementation', parent: 'root', title: 'Implementation', definition: 'Implementation axis' }],
    }));
    await writeChangeDelta(root, 'axis', {
      'metamodel/00-kind.md': '---\noperation: MODIFIED\nentity: element-kind\nidentity: implementation\ncontract: optional\n---\n',
      'elements/nested/axis.md': '---\noperation: MODIFIED\nentity: element-declaration\nidentity: implementation\nkind: implementation\nparent: null\ntitle: Implementation\ndefinition: Implementation axis\n---\n',
    });

    const result = await compileChange(root, 'axis');

    expect(result.valid).toBe(false);
    const missingParent = result.diagnostics.find(item => item.code === 'MISSING_PARENT');
    expect(missingParent?.identity).toBe('implementation');
    expect(missingParent?.path).toBe('elements/nested/axis.md');
  });

  it('validates the Expected Semantic Model, not just the delta', async () => {
    await writeProjectModel(root, minimalModel({
      elementKinds: [{ identity: 'contracted', contract: 'required', parents: ['project'] }],
      elements: [{ identity: 'old.id', kind: 'contracted', parent: 'root', sections: OLD_CONTRACT }],
    }));
    await writeChangeDelta(root, 'remove-contract', {
      'elements/remove-rule.md': elementUnit({ identity: 'old.id', kind: 'contracted', parent: 'root',
        sections: '## REMOVED Sections\n\n### Section: Old behavior\n' }),
    });

    const result = await compileChange(root, 'remove-contract');

    expect(result.valid).toBe(false);
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'MISSING_REQUIRED_CONTRACT', identity: 'old.id', source: 'delta', path: 'elements/remove-rule.md' }),
    ]));
  });

  it.each([false, true])('attributes a business Section issue to the source responsible for it (kind switch: %s)', async switchKind => {
    const model = path.join(root, '.xirang/model');
    await fs.rm(model, { recursive: true });
    const definition = 'The element under validation.';
    const target = { identity: 'old.id', kind: 'business', parent: 'root', definition, title: 'New title' };
    const sections = '## Specification\n\n### Section: Scope and Non-goals\n\n### Section: Business Logic\n\n'
      + 'The system SHALL keep the rule.\n\n### Section: Edge Cases and Exception Handling\n\nThe system SHALL fail safely.\n\n'
      + '### Section: Key Acceptance Cases\n\nThis SHALL verify the rule.\n\n#### Acceptance Case: Rule\n\nA result is observable.';
    await writeProjectModel(root, minimalModel({
      elements: [{ ...target, kind: switchKind ? 'capability' : target.kind, title: 'Old title', sections }],
    }));
    await fs.writeFile(path.join(model, 'metamodel/business.md'),
      '---\nentity: element-kind\nidentity: business\ncontract: required\ncontractFormat: business-specification\n---\n');
    const formal = 'elements/z-formal.md';
    await fs.rename(path.join(model, 'elements/old.id.md'), path.join(model, formal));
    const delta = 'elements/a-delta.md';
    await writeChangeDelta(root, 'business-origin', { [delta]: '---\noperation: MODIFIED\n' + elementUnit(target).slice(4) });
    const result = await compileChange(root, 'business-origin');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'EMPTY_BUSINESS_SECTION', identity: 'old.id#Scope and Non-goals',
      path: switchKind ? delta : formal, source: switchKind ? 'delta' : 'formal',
    }));
  });

  it('removes an Element together with its Contract in one Expected model', async () => {
    await writeChangeDelta(root, 'remove-obsolete', {
      'elements/old.child.md': '---\noperation: REMOVED\nentity: element-declaration\nidentity: old.child\n---\n',
    });

    const result = await compileChange(root, 'remove-obsolete');

    expect(result.valid).toBe(true);
    expect(result.diagnostics).toEqual([]);
    expect(result.target!.elements.map(item => item.declaration.identity))
      .toEqual(['consumer.id', 'old.id', 'project.root']);
  });

  it('derives property and AcceptanceCase entries from Formal versus Expected comparison', async () => {
    await writeChangeDelta(root, 'detail', {
      'elements/old.id.md': '---\noperation: MODIFIED\nentity: element-declaration\nidentity: old.id\nkind: capability\nparent: project.root\ntitle: Old\ndefinition: Changed summary\n---\n\n'
        + '## MODIFIED Sections\n\n### Section: Old behavior\nThe system SHALL behave differently.\n\n'
        + '#### Acceptance Case: Existing acceptanceCase\n- **WHEN** old\n- **THEN** changed result\n\n'
        + '#### Acceptance Case: New acceptanceCase\n- **WHEN** new\n- **THEN** result\n',
    });

    const result = await compileChange(root, 'detail');

    const element = result.diff.entries.find(entry => entry.kind === 'element-declaration' && entry.identity === 'old.id');
    expect(element?.children).toEqual([
      expect.objectContaining({ kind: 'property', identity: 'old.id.definition', operation: 'MODIFIED' }),
    ]);
    const section = result.diff.entries.find(entry => entry.kind === 'section' && entry.identity === 'old.id#Old behavior');
    expect(section?.children).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'acceptance-case', identity: 'old.id#Old behavior#Existing acceptanceCase', operation: 'MODIFIED' }),
      expect.objectContaining({ kind: 'acceptance-case', identity: 'old.id#Old behavior#New acceptanceCase', operation: 'ADDED' }),
    ]));
  });

  it('checks only complete materialized ADDED or MODIFIED Section bodies', async () => {
    const declaration = { identity: 'old.id', parent: 'project.root', title: 'Old', definition: 'Old summary' };
    const formal = '## Specification\n\n### Section: A\n\nRoot SHALL preserve A.\n\n### Section: B\n\nB has no keyword.';
    await fs.writeFile(path.join(root, '.xirang', 'model', 'elements', 'old.id.md'), elementUnit({ ...declaration, sections: formal }));
    const file = 'elements/nested/rules.md';
    const modifyA = '## MODIFIED Sections\n\n### Section: A\n\nRoot SHALL preserve A.\n\nUpdated detail.';
    const compile = async (sections: string) => {
      await writeChangeDelta(root, 'scoped-prose', { [file]: elementUnit({ ...declaration, sections }) });
      return compileChange(root, 'scoped-prose');
    };
    expect((await compile(modifyA)).diagnostics).toEqual([]);
    expect((await compile(`${modifyA}\n\n### Section: B\n\nB still has no keyword.`)).diagnostics).toEqual([
      expect.objectContaining({ level: 'ERROR', path: file, identity: 'old.id#B', message: expect.stringContaining('must contain SHALL or MUST') }),
    ]);
    expect((await compile(`${modifyA}\n\n## REMOVED Sections\n\n### Section: B`)).diagnostics).toEqual([]);
  });

  it.each([
    ['<!-- note --> <script>\nconst example = "MUST";\n</script>', true],
    ['<span title="<!--">Root MUST keep the record.</span>', true],
    ['[The rule SHALL be kept](/guide "title")', true],
    ['See the condition.[^condition]\n\n[^condition]: The system MUST keep the record.', true],
    ['See [the guide][MUST].\n\n[MUST]: /guide', false],
  ])('uses Markdown rather than HTML tag state to project prose (%j)', async (body, valid) => {
    const sections = `## ADDED Sections\n\n### Section: Markdown\n\n${body}`;
    await writeChangeDelta(root, 'markdown-prose', {
      'elements/old.id.md': elementUnit({ identity: 'old.id', parent: 'project.root', title: 'Old', definition: 'Old summary', sections }),
    });
    expect((await compileChange(root, 'markdown-prose')).valid).toBe(valid);
  });

  it.each(['\u2028', '\u2029'])('preserves Unicode separators inside Markdown titles without counting case prose (%j)', async separator => {
    const name = `Policy${separator}details`;
    const caseName = `Observable${separator}result`;
    const file = 'elements/rule.md';
    const sections = `## ADDED Sections\n\n### Section: ${name}\n\nNo keyword.\n\n#### Acceptance Case: ${caseName}\n\nThe result MUST be observable.`;
    const result = await compileChange(root, 'unicode', { deltaFiles: new Map([[file,
      elementUnit({ identity: 'old.id', parent: 'project.root', sections }),
    ]]) });
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'SECTION_NO_NORMATIVE_KEYWORD', identity: `old.id#${name}` })]);
    const element = result.target!.elements.find(item => item.declaration.identity === 'old.id')!;
    expect(element.sections.find(section => section.name === name)?.acceptanceCases.map(c => c.name)).toEqual([caseName]);
    expect(new Validator().validateElementContract(element, file).issues).toEqual([expect.objectContaining({ identity: `old.id#${name}`, level: 'ERROR' })]);
  });

  it('resolves reference links in the complete mapped Contract without checking the unchanged Section', async () => {
    const declaration = { identity: 'old.id', parent: 'project.root', title: 'Old', definition: 'Old summary' };
    const formal = '## Specification\n\n### Section: Legacy links\n\n[MUST]: /guide';
    await fs.writeFile(path.join(root, '.xirang', 'model', 'elements', 'old.id.md'), elementUnit({ ...declaration, sections: formal }));
    const sections = '## ADDED Sections\n\n### Section: Read\n\nRead [the guide][MUST].';
    await writeChangeDelta(root, 'reference-prose', { 'elements/old.id.md': elementUnit({ ...declaration, sections }) });
    const compiled = await compileChange(root, 'reference-prose');
    expect(compiled.diagnostics).toEqual([
      expect.objectContaining({ code: 'SECTION_NO_NORMATIVE_KEYWORD', identity: 'old.id#Read' }),
    ]);
  });

  it.each([['relationship-kind', 'project'], ['element-kind', 'invokes']])('attributes a cross-Kind collision to the added %s', async (entity, id) => {
    const file = 'metamodel/nested/conflict.md';
    const unit = `---\nentity: ${entity}\nidentity: ${id}\noperation: ADDED\n${entity === 'element-kind' ? 'contract: optional\n' : ''}---\n`;
    const result = await compileChange(root, 'kind-collision', { deltaFiles: new Map([[file, unit]]) });
    expect(result.diagnostics).toEqual([expect.objectContaining({ code: 'DUPLICATE_KIND_IDENTITY', identity: id, source: 'delta', path: file })]);
  });

  it.each([['Read [the guide](/guide "MUST").', false], ['Read [what MUST happen](/guide).', true]])('checks prose for an already-applied Section addition (%s)', async (body, valid) => {
    const declaration = { identity: 'old.id', parent: 'project.root', title: 'Old', definition: 'Old summary' };
    const section = `### Section: Read\n\n${body}`;
    await fs.writeFile(path.join(root, '.xirang/model/elements/old.id.md'), elementUnit({ ...declaration, sections: `## Specification\n\n${section}` }));
    const result = await compileChange(root, 'already-applied-prose', { allowAlreadyApplied: true, deltaFiles: new Map([
      ['elements/read.md', elementUnit({ ...declaration, sections: `## ADDED Sections\n\n${section}` })],
    ]) });
    expect(result.valid).toBe(valid);
    expect(result.diagnostics).toEqual(valid ? [] : [expect.objectContaining({ code: 'SECTION_NO_NORMATIVE_KEYWORD', path: 'elements/read.md', identity: 'old.id#Read' })]);
  });

  it('treats an already-synced change as applied when allowAlreadyApplied is set', async () => {
    await writeChangeDelta(root, 'applied', {
      'elements/old.id.md': '---\noperation: ADDED\nentity: element-declaration\nidentity: old.id\nkind: capability\nparent: project.root\ntitle: Old\ndefinition: Old summary\n---\n',
    });

    expect((await compileChange(root, 'applied')).diagnostics.map(item => item.code))
      .toContain('ADDED_IDENTITY_EXISTS');
    expect((await compileChange(root, 'applied', { allowAlreadyApplied: true })).valid).toBe(true);
  });
});
