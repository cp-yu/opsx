import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { loadChangeArtifactsDefinition } from '../../../src/core/artifact-graph/definition.js';
import { ArtifactGraph } from '../../../src/core/artifact-graph/graph.js';
import { detectCompleted } from '../../../src/core/artifact-graph/state.js';
import type { BlockedArtifacts } from '../../../src/core/artifact-graph/types.js';

/**
 * Normalize BlockedArtifacts for comparison by sorting dependency arrays.
 * The order of unmet dependencies is not guaranteed, so we sort for stable assertions.
 */
function normalizeBlocked(blocked: BlockedArtifacts): BlockedArtifacts {
  const normalized: BlockedArtifacts = {};
  for (const [key, deps] of Object.entries(blocked)) {
    normalized[key] = [...deps].sort();
  }
  return normalized;
}

describe('artifact-graph workflow integration', () => {
  let tempDir: string;

  beforeEach(() => {
    // Use a unique temp directory for each test
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xirang-workflow-test-'));
  });

  afterEach(() => {
    // Clean up temp directory after each test
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  describe('semantic-model workflow', () => {
    it('should progress through complete workflow', () => {
      // 1. Resolve the real built-in schema
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      // Verify schema structure

      expect(graph.getAllArtifacts()).toHaveLength(4);

      // 2. Initial state - nothing complete, only proposal is ready
      let completed = detectCompleted(graph, tempDir);
      expect(completed.size).toBe(0);
      expect(graph.getNextArtifacts(completed)).toEqual(['proposal']);
      expect(graph.isComplete(completed)).toBe(false);
      expect(normalizeBlocked(graph.getBlocked(completed))).toEqual({
        'semantic-delta': ['proposal'],
        design: ['proposal'],
        tasks: ['design', 'semantic-delta'],
      });

      // 3. Create proposal.md - now specs and design become ready
      fs.writeFileSync(path.join(tempDir, 'proposal.md'), '# Proposal\n\nInitial proposal content.');
      completed = detectCompleted(graph, tempDir);
      expect(completed).toEqual(new Set(['proposal']));
      expect(graph.getNextArtifacts(completed).sort()).toEqual(['design', 'semantic-delta']);
      expect(normalizeBlocked(graph.getBlocked(completed))).toEqual({
        tasks: ['design', 'semantic-delta'],
      });

      // 4. Create design.md - specs still needed for tasks
      fs.writeFileSync(path.join(tempDir, 'design.md'), '# Design\n\nTechnical design content.');
      completed = detectCompleted(graph, tempDir);
      expect(completed).toEqual(new Set(['proposal', 'design']));
      expect(graph.getNextArtifacts(completed)).toEqual(['semantic-delta']);
      expect(graph.getBlocked(completed)).toEqual({
        tasks: ['semantic-delta'],
      });

      // 5. Create an Element Delta unit - tasks becomes ready
      const elementsDir = path.join(tempDir, 'elements');
      fs.mkdirSync(elementsDir, { recursive: true });
      fs.writeFileSync(path.join(elementsDir, 'feature.auth.md'), '# Auth Delta');
      completed = detectCompleted(graph, tempDir);
      expect(completed).toEqual(new Set(['proposal', 'design', 'semantic-delta']));
      expect(graph.getNextArtifacts(completed)).toEqual(['tasks']);
      expect(graph.getBlocked(completed)).toEqual({});

      // 6. Create tasks.md - workflow complete
      fs.writeFileSync(path.join(tempDir, 'tasks.md'), '# Tasks\n\n- [ ] Implement feature');
      completed = detectCompleted(graph, tempDir);
      expect(completed).toEqual(new Set(['proposal', 'design', 'semantic-delta', 'tasks']));
      expect(graph.getNextArtifacts(completed)).toEqual([]);
      expect(graph.isComplete(completed)).toBe(true);
      expect(graph.getBlocked(completed)).toEqual({});
    });

    it('should handle out-of-order file creation', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      // Create files in wrong order - design before proposal
      fs.writeFileSync(path.join(tempDir, 'design.md'), '# Design');

      let completed = detectCompleted(graph, tempDir);
      // design file exists but it's still marked complete (filesystem-based)
      expect(completed).toEqual(new Set(['design']));
      // proposal is still the only "ready" artifact since it has no deps
      expect(graph.getNextArtifacts(completed)).toEqual(['proposal']);

      // Now create proposal
      fs.writeFileSync(path.join(tempDir, 'proposal.md'), '# Proposal');
      completed = detectCompleted(graph, tempDir);
      expect(completed).toEqual(new Set(['proposal', 'design']));
      // specs is the only thing ready now (design already done)
      expect(graph.getNextArtifacts(completed)).toEqual(['semantic-delta']);
    });

    it('marks specs done for a relationships-only Semantic Delta', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);
      fs.writeFileSync(path.join(tempDir, 'proposal.md'), '# Proposal');
      const relationshipsDir = path.join(tempDir, 'relationships');
      fs.mkdirSync(relationshipsDir, { recursive: true });
      fs.writeFileSync(path.join(relationshipsDir, 'invokes.yaml'), 'relationships: []');

      const completed = detectCompleted(graph, tempDir);
      expect(completed.has('semantic-delta')).toBe(true);
    });

    it('marks specs done and tasks ready for a no-Delta completion marker', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);
      fs.writeFileSync(path.join(tempDir, 'proposal.md'), '# Proposal');
      fs.writeFileSync(path.join(tempDir, 'design.md'), '# Design');
      fs.writeFileSync(path.join(tempDir, '.delta-noop'), '');

      const completed = detectCompleted(graph, tempDir);
      expect(completed.has('semantic-delta')).toBe(true);
      expect(graph.getNextArtifacts(completed)).toContain('tasks');
      expect(graph.getBlocked(completed)).not.toHaveProperty('tasks');
    });
  });

  describe('build order consistency', () => {
    it('should return consistent build order across multiple calls', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      const order1 = graph.getBuildOrder();
      const order2 = graph.getBuildOrder();
      const order3 = graph.getBuildOrder();

      expect(order1).toEqual(order2);
      expect(order2).toEqual(order3);
    });
  });

  describe('empty and edge cases', () => {
    it('should handle empty change directory gracefully', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      // Directory exists but is empty
      const completed = detectCompleted(graph, tempDir);
      expect(completed.size).toBe(0);
      expect(graph.getNextArtifacts(completed)).toEqual(['proposal']);
    });

    it('should handle non-existent change directory', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      const nonExistentDir = path.join(tempDir, 'does-not-exist');
      const completed = detectCompleted(graph, nonExistentDir);
      expect(completed.size).toBe(0);
    });

    it('should not count non-matching files in glob directories', () => {
      const schema = loadChangeArtifactsDefinition();
      const graph = new ArtifactGraph(schema);

      // Create specs directory with wrong file types
      const specsDir = path.join(tempDir, 'semantic-delta');
      fs.mkdirSync(specsDir, { recursive: true });
      fs.writeFileSync(path.join(specsDir, 'notes.txt'), 'not a markdown file');
      fs.writeFileSync(path.join(specsDir, 'data.json'), '{}');

      const completed = detectCompleted(graph, tempDir);
      expect(completed.has('semantic-delta')).toBe(false);
    });
  });
});
