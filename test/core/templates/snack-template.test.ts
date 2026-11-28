import { phaseReferenceMentions, withCommonGuidance, withPhaseGuidance, workflowReference } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';

import {
  ARCHITECTURE_GENERATE_DELTA,
} from '../../../src/core/templates/fragments/xirang-fragments.js';
import { getSnackSkillTemplate } from '../../../src/core/templates/skill-templates.js';

describe('snack template code-change evidence collection', () => {
  const template = withCommonGuidance(withPhaseGuidance(getSnackSkillTemplate(), 'snack/reconcile'));
  const instructions = template.instructions;

  it('defers the Snack reconciliation reference until impact is established', () => {
    expect(phaseReferenceMentions(getSnackSkillTemplate(), 'snack/reconcile')).toEqual([{
      source: 'stage skill',
      clause: expect.stringMatching(/^(?:After determining the impact scope|Once you (?:determine|establish) the impact scope|(?:After|Once) the impact scope is (?:established|determined)), read `\.xirang\/references\/snack\/reconcile\.md`\.$/i),
    }]);
  });

  it('identifies Snack continuation as a skill invocation, not a shell command', () => {
    const continuation = workflowReference(getSnackSkillTemplate(), 'snack/reconcile').split('\n')
      .find(line => line.includes('**Continue development**'));
    expect(continuation).toMatch(/(?:invoke|load|call|use).*xirang-snack.*skill/i);
    expect(continuation).not.toMatch(/\brun `xirang-snack`/i);
  });

  it('includes the Xirang philosophy and shared Contract semantics', () => {
    expect(instructions).toContain('**Xirang Philosophy**');
    expect(instructions).toContain('**Element Contract Semantics**');
  });

  it('treats conversation context as a first-class evidence source', () => {
    expect(instructions).toContain('conversation context');
  });

  it('collects working-tree and staged diffs', () => {
    expect(instructions).toContain('git diff --cached');
    expect(instructions).toContain('git diff HEAD');
  });

  it('supports natural-language commit/range evidence selectors', () => {
    expect(instructions).toMatch(/commit[/-]?range|commit range|commit or range/i);
    expect(instructions).toMatch(/natural language|natural-language/i);
  });

  it('explicitly states git diff is not the only evidence source', () => {
    expect(instructions).toMatch(/MUST NOT be treated as the only|one evidence source among several|not the only/i);
  });
});

describe('snack template artifact reconciliation', () => {
  const template = withCommonGuidance(withPhaseGuidance(getSnackSkillTemplate(), 'snack/reconcile'));
  const instructions = template.instructions;

  it('creates a new change by default and updates only on explicit request', () => {
    expect(instructions).toContain('Default to creating a new change');
    expect(instructions).toContain('explicitly asks to update the current or an existing change');
    expect(instructions).toContain('derive a new kebab-case change ID');
    expect(instructions).toContain('ask the user for a change ID instead of guessing');
    expect(instructions).toContain('Supplying an existing change ID does not by itself select update mode');
    expect(instructions).toContain('ask for a different ID');
    expect(instructions).not.toContain('If omitted, run `xirang list --json` and reuse');
  });

  it('defers definition-first ordering to each artifact instruction projection', () => {
    expect(instructions).toContain('Guidance');
    expect(instructions).toContain('Definition');
    expect(instructions).not.toContain('use `content.includes` and `content.excludes` to decide');
  });

  it('does not read an Xirang code-map', () => {
    expect(instructions).not.toContain('project.xirang.code-map.yaml');
    expect(instructions).toContain('CodeGraph');
    expect(instructions).toContain('ACE');
    expect(instructions).toContain('`rg`');
    expect(instructions).toContain('`read`');
  });

  it('frames snack as artifact reconciliation rather than unconditional generation', () => {
    expect(instructions).toMatch(/reconcil/i);
  });

  it('covers both the no-change and stale-change acceptanceCases', () => {
    expect(instructions).toMatch(/no matching change|does not exist|no change/i);
    expect(instructions).toMatch(/stale|existing change|already exist/i);
  });

  it('describes the missing/stale/inconsistent/current conditional artifact states', () => {
    expect(instructions).toContain('missing');
    expect(instructions).toContain('stale');
    expect(instructions).toContain('inconsistent');
    expect(instructions).toContain('current');
  });

  it('lists the reconciled artifacts explicitly', () => {
    expect(instructions).toContain('proposal.md');
    expect(instructions).toContain('design.md');
    expect(instructions).toContain('{metamodel,elements,relationships,views}/');
    expect(instructions).not.toContain('specs/*/spec.md');
    expect(instructions).not.toContain('architecture-delta');
  });

  it('preserves unrelated human-authored content during reconciliation', () => {
    expect(instructions).toMatch(/preserve|human-authored|unrelated/i);
  });

  it('keeps the no-tasks.md boundary', () => {
    expect(instructions).toMatch(/do not.*tasks\.md|tasks\.md.*not.*generat|not.*generate.*tasks\.md/i);
  });

  it('loads selected candidate Contracts with one batch query', () => {
    expect(instructions).toContain('`xirang arch query <selected-identities...> --contract --json`');
    expect(instructions).not.toContain('`xirang arch query <identity> --contract --json` for each candidate');
  });

  it('determines Contract and structural scopes as one Semantic Delta', () => {
    for (const token of [
      'Determine Element Contract impact',
      'Determine structural impact',
      'Modified Specs',
      'New Specs',
      'Element Declarations',
      'refinement',
      'Relationships',
      'Kinds',
      'Views',
      'Semantic Delta',
    ]) {
      expect(instructions).toContain(token);
    }
  });

  it('stops before writing Delta units when structural impact is unresolved', () => {
    expect(instructions).toContain('stop and ask one focused question');
    expect(instructions).toContain('do not write structural Delta units or claim reconciliation complete');
    expect(instructions).toContain('only after structural impact is resolved');
  });

  it('does not turn missing optional contract coverage into a new Contract', () => {
    expect(instructions).toContain('An optional-contract Element without a Contract does not by itself require a new one');
    expect(instructions).toContain('[REVIEW NEEDED]');
    expect(instructions).not.toContain('If no existing spec covers it → mark as **New Capability**');
  });

  it('anchors Element Contract deltas on identity without path semantics', () => {
    expect(instructions).toContain('elements/<identity>.md');
    expect(instructions).toContain('a file name expresses nothing, so deviating from the default changes no model semantics');
    expect(instructions).not.toContain('spec-id');
    expect(instructions).not.toContain('elementId');
    expect(instructions).not.toContain('specs/<capability>/spec.md');
    expect(instructions).not.toContain('proposal capability name');
  });

  it('reconciles Definitions only from sufficient conceptual evidence', () => {
    expect(instructions).toContain('**Element Definition Semantics**');
    expect(instructions).toContain('Do not infer a Definition from file names, symbols, imports, or call relationships');
    expect(instructions).toContain('stop and ask one focused question instead of guessing');
  });

  it('does not promote mechanical code evidence to model changes', () => {
    expect(instructions).toContain('implementation evidence, not as proof that the Xirang Semantic Model must change');
    expect(instructions).toContain('Implementation-only movement, symbol renaming, helper extraction');
    expect(instructions).toContain('mechanical call/import changes do not by themselves change the structure');
  });

  it('uses decomposition only for authorized durable hierarchy reconciliation', () => {
    expect(instructions).toContain('**Model evolution and hierarchy formation**');
    expect(instructions).toContain('# Semantic Refinement');
    expect(instructions).toContain('xirang config project --select decomposition --json');
    expect(instructions).not.toContain('xirang-decomposition-use.md');
    expect(instructions).toContain('authorized evidence requires a new or reorganized durable hierarchy');
    expect(instructions).toContain('file moves, symbol renames, imports, or calls');
    expect(instructions).toContain('do not invoke decomposition guidance');
    expect(instructions).toContain('exceeds user intent or authoritative evidence');
    expect(instructions).toContain('do not write the suggested structure');
    expect(instructions).toContain('unavailable or insufficient');
    expect(instructions).toContain('stop structural reconciliation');
  });

  it('reconciles proposal Source Impact from separate decisions', () => {
    expect(instructions).toContain('`## Source Impact`');
    expect(instructions).toContain('Behavior Source');
    expect(instructions).toContain('Architecture Source');
    expect(instructions).toContain('Reuse the confirmed Contract scope as the Element Contract delta input');
    expect(instructions).toContain('`## Why`');
    expect(instructions).toContain('`## What Changes`');
    expect(instructions).toContain('`## Impact`');
    expect(instructions).not.toContain('`## Capabilities`');
  });
});

describe('snack Semantic Delta input boundary', () => {
  it('uses proposal scope, Design, and the formal Semantic Model for reconciliation', () => {
    for (const token of [
      '`Source Impact`',
      'Semantic Delta',
      'affected elements, refinement, Element Contracts, and relationships',
      '`design.md` for architecture decisions',
      'formal Xirang Semantic Model as current semantic state',
      'scope declarations, not authoritative Semantic Delta records',
    ]) {
      expect(ARCHITECTURE_GENERATE_DELTA).toContain(token);
    }
  });
});

describe('snack template evidence/artifact terminology', () => {
  const template = withCommonGuidance(withPhaseGuidance(getSnackSkillTemplate(), 'snack/reconcile'));
  const instructions = template.instructions;

  it('distinguishes Section Entries in the body from the Declaration Entry in frontmatter', () => {
    expect(instructions).toContain('## ADDED Sections');
    expect(instructions).toContain('## MODIFIED Sections');
    expect(instructions).toContain('Distinguish Section Entries in an Element unit body from the Declaration Entry in its frontmatter');
  });
});

describe('snack template semantic diff gate', () => {
  const template = withCommonGuidance(withPhaseGuidance(getSnackSkillTemplate(), 'snack/reconcile'));
  const instructions = template.instructions;

  it('finishes reconciliation after validation without writing a presentation artifact', () => {
    const validationIndex = instructions.indexOf('Run `xirang validate --change "<name>" --preview --json`');
    expect(validationIndex).toBeGreaterThanOrEqual(0);
    expect(instructions).not.toContain('xirang diff --change "<name>" --write');
    expect(instructions).not.toContain('`.xirang/changes/<name>/effective-change.md`');
    expect(instructions).not.toContain('effective-change report');
    expect(instructions).not.toContain('xirang acceptanceCase-labels');
    expect(instructions).not.toContain('#### Acceptance Case: [ADDED] <title>');
    expect(instructions).not.toContain('#### Acceptance Case: [MODIFIED] <title>');
    expect(instructions).not.toContain('#### Acceptance Case: [REMOVED] <title>');
  });
});

describe('snack template output hints', () => {
  const template = withCommonGuidance(withPhaseGuidance(getSnackSkillTemplate(), 'snack/reconcile'));
  const instructions = template.instructions;

  it('offers one quick-archive path after Snack', () => {
    expect(instructions).toContain('`xirang archive "<change-name>" --quick`');
    expect(instructions).not.toContain('`xirang sync');
    expect(instructions).not.toContain('--no-verify');
    expect(instructions).toContain('2. **Continue development**');
  });
});

describe('snack template length boundary', () => {
  it('keeps generated instructions within the 200-line limit', () => {
    const lineCount = getSnackSkillTemplate().instructions.split('\n').length;
    expect(lineCount).toBeLessThanOrEqual(200);
  });
});
