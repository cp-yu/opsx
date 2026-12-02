import { describe, it, expect } from 'vitest';
import { WorkflowManifestRegistry } from '../../../src/core/templates/manifest/index.js';

const installedSkills = {
  propose: 'xirang-propose',
  explore: 'xirang-explore',
  apply: 'xirang-apply-change',
  archive: 'xirang-archive-change',
  build: 'xirang-build',
  snack: 'xirang-snack',
};

describe('workflow manifest', () => {
  it('registers exactly the supported stages with their actual skill names', () => {
    expect(WorkflowManifestRegistry.getAllWorkflowIds()).toEqual(Object.keys(installedSkills));
    expect(WorkflowManifestRegistry.getSkillDirMap()).toEqual(installedSkills);
    for (const entry of WorkflowManifestRegistry.entries) {
      expect(entry.getSkillTemplate().name).toBe(entry.skillDirName);
    }
  });

  it('selects skill entries by registered stage ID in manifest order', () => {
    const entries = WorkflowManifestRegistry.filterByWorkflowIds(['archive', 'xirang-apply-change', 'explore']);
    expect(entries.map(entry => entry.skillDirName)).toEqual(['xirang-explore', 'xirang-archive-change']);
  });
});
