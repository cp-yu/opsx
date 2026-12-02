import { describe, it, expect } from 'vitest';
import { normalizeWorkflowIds } from '../../src/core/workflow-surface.js';

describe('workflow-surface', () => {
  describe('normalizeWorkflowIds', () => {
    it('无参数返回空数组', () => {
      expect(normalizeWorkflowIds()).toEqual([]);
    });

    it('过滤无效 ID 并按 ALL_WORKFLOWS 顺序保留有效项', () => {
      const normalized = normalizeWorkflowIds(['archive', 'propose', 'invalid']);
      expect(normalized).toEqual(['propose', 'archive']);
    });
  });
});
