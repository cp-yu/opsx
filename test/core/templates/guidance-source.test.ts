import { readdirSync } from 'node:fs';
import path from 'node:path';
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

  it('identifies both the artifact and path when a guidance file is missing', () => {
    const [artifact] = loadChangeArtifactsDefinition().artifacts;
    expect(() => loadArtifactReference({ ...artifact, guidance: path.join('references', 'not-packaged.md') }))
      .toThrow(/artifact 'proposal'.*not-packaged\.md/);
  });
});
