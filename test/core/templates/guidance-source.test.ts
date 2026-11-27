import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { describe, expect, it } from 'vitest';
import { loadChangeArtifactsDefinition } from '../../../src/core/artifact-graph/definition.js';
import { loadArtifactReference } from '../../../src/core/templates/fragments/artifact-references.js';
import { assembleGuidance, GUIDANCE_DIR, readGuidanceSource } from '../../../src/core/templates/guidance-source.js';
import { guidancePlaceholders } from '../../../src/core/templates/guidance-templates.js';

describe('packaged guidance', () => {
  it('expands named fragments, retaining indentation and non-placeholder text', () => {
    const source = { sourcePath: 'sample.md', body: 'first\n   {{sample}}\nInline {{sample}} stays text.' };
    expect(assembleGuidance(source, { sample: () => 'one\ntwo' }))
      .toBe('first\n   one\ntwo\nInline {{sample}} stays text.');
  });

  it('reports the unknown name with its source path', () => {
    expect(() => assembleGuidance({ sourcePath: 'sample.md', body: '{{missing}}' }, {}))
      .toThrow(/missing.*sample\.md/);
  });

  it('has no unresolved or unused placeholder manifest entries', () => {
    const used = new Set<string>();
    for (const directory of ['skills', 'agents', 'references']) {
      for (const name of readdirSync(path.join(GUIDANCE_DIR, directory))) {
        assembleGuidance(readGuidanceSource(path.join(directory, name)), guidancePlaceholders, used);
      }
    }
    expect([...used].sort()).toEqual(Object.keys(guidancePlaceholders).sort());
  });

  it('publishes readable guidance for each built-in artifact', () => {
    const { artifacts } = loadChangeArtifactsDefinition();
    for (const artifact of artifacts) {
      const { content } = loadArtifactReference(artifact);
      expect(content).toMatch(/^## Definition\n\n```yaml\n[\s\S]+?\n```$/m);
      expect(content).toMatch(/^## Guidance\n\n\S/m);
      expect(content).toMatch(/^## Template\n\n\S/m);
    }
  });

  it('resolves slots inside shared fragments and reports their source on failure', () => {
    const skill = { body: '{{fragment}}', sourcePath: 'skill.md' };
    const fragment = () => ({ body: '{{inner}}', sourcePath: 'fragments.md' });
    expect(() => assembleGuidance(skill, { fragment })).toThrow(/inner.*fragments\.md/);
    expect(assembleGuidance(skill, { fragment, inner: () => 'resolved' })).toBe('resolved');
    expect(() => assembleGuidance(skill, { fragment, inner: () => ({ ...skill }) })).toThrow(/cyclic.*fragment/i);
  });

  it.each([
    ['writePolicy: agent-authored\n', /writePolicy/],
    ['content:\n  includes: [one]\n  excludes: [two]\n', /content/],
    ['  includes: [one]\n', /content\.includes/],
    ['  excludes: [two]\n', /content\.excludes/],
    ['## Template\n\nExample\n', /Template/],
    ['Example\n', /Template/],
  ] as const)('rejects incomplete artifact guidance without %j', (omitted, expected) => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'xirang-guidance-source-'));
    try {
      const guidance = 'proposal.md';
      const source = '---\npurpose: Purpose\ncompilationRole: Role\ncontent:\n  includes: [one]\n  excludes: [two]\nwritePolicy: agent-authored\nvalidation: [read only]\n---\nWrite a proposal.\n\n## Template\n\nExample\n';
      writeFileSync(path.join(root, guidance), source.replace(omitted, ''));
      const [artifact] = loadChangeArtifactsDefinition().artifacts;
      const load = () => loadArtifactReference({ ...artifact, guidance }, root);
      expect(load).toThrow(/artifact 'proposal'.*proposal\.md/);
      expect(load).toThrow(expected);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('identifies both the artifact and path when a guidance file is missing', () => {
    const [artifact] = loadChangeArtifactsDefinition().artifacts;
    expect(() => loadArtifactReference({ ...artifact, guidance: path.join('references', 'not-packaged.md') }))
      .toThrow(/artifact 'proposal'.*not-packaged\.md/);
  });
});
