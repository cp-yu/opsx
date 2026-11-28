import { describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import { parseChangeArtifactsDefinition } from '../../../src/core/artifact-graph/definition.js';

const artifact = { id: 'proposal', generates: 'proposal.md', requires: [], guidance: 'references/artifacts/proposal.md' };
const parse = (...artifacts: unknown[]) => parseChangeArtifactsDefinition(stringify({ artifacts }));

describe('Change artifacts definition', () => {
  it.each(['generates', 'guidance'] as const)('identifies the artifact missing %s', field => {
    expect(() => parse({ ...artifact, [field]: undefined })).toThrow(`artifact 'proposal'.${field}`);
  });
  it('rejects an unknown dependency', () => {
    expect(() => parse({ ...artifact, requires: ['not-defined'] })).toThrow(/proposal.*not-defined/);
  });
  it('rejects a dependency cycle and identifies the cycle members', () => {
    expect(() => parse({ ...artifact, requires: ['design'] }, { ...artifact, id: 'design', requires: ['proposal'] }))
      .toThrow(/Cyclic dependency.*proposal.*design.*proposal/);
  });
  it('rejects duplicate IDs', () => {
    expect(() => parse(artifact, artifact)).toThrow(/Duplicate artifact ID: proposal/);
  });
});
