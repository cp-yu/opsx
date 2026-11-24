import { getCommonSkillTemplate } from '../../../src/core/templates/workflows/common.js';
import { markdownDecision } from '../../helpers/markdown-script.js';
import { withCommonGuidance } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import {
  ELEMENT_CONTRACT_SEMANTICS,
  ELEMENT_DEFINITION_SEMANTICS,
  XIRANG_PHILOSOPHY,
  XIRANG_SHARED_CONTEXT,
} from '../../../src/core/templates/fragments/xirang-fragments.js';
import {
  getXirangProposeSkillTemplate,
} from '../../../src/core/templates/workflows/propose.js';

function getProposeBodies(): string[] {
  return [
    withCommonGuidance(getXirangProposeSkillTemplate()).instructions,
  ];
}

describe('propose template post-validation flow', () => {
  it('保持重大决策的确认门禁与规范写入权限边界', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('ask one focused question and wait before writing the choice as settled');
    expect(body).toContain('Forbidden');
    expect(body).not.toContain('Propose MUST NOT create, update, rename, or discard records');
  });

  it('checks mechanism counterexamples without requiring the retired final disclosure recap', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;

    expect(body).toContain('try relevant boundary or competing-event sequences');
    expect(body).not.toContain('State explicitly when no supplements or new decisions were needed');
    expect(body).toContain('Artifact completion and CLI success do not establish semantic readiness');
  });

  it('requires coverage reasons and distinguishes evidence while reviewing the draft, before the final report', () => {
    const body = getXirangProposeSkillTemplate().instructions;
    const review = body.slice(body.indexOf('## Drafting and user review'), body.indexOf('## Flow'));
    expect(review).toMatch(/explain why each coverage exception/i);
    expect(review).toMatch(/distinguish observed CLI results, Agent semantic judgments and still-missing evidence/i);
  });

  it('checks authored decisions, executable dependencies and the basis of completion claims', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;

    expect(body).toContain('Then read the current proposal, Delta, design and tasks back to their authority');
    expect(body).toContain('For each target behavior needing implementation');
    expect(body).toContain('initial state, event order and expected outcome');
    expect(body).toContain('Separate observed CLI results, Agent semantic findings and remaining evidence gaps');
    expect(body).toContain('Formatting repairs may only restate existing commitments');
    expect(body).toContain('must not invent restrictions to satisfy a validator');
  });

  it('leaves deterministic task structure checks to combined validation', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;

    expect(instructions).not.toContain('equivalent to `validateTaskStructure`');
    expect(instructions).toContain('Validate that tasks use only the goal-level format');
  });

  it('authors and validates four-partition Semantic Delta units', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain('.xirang/changes/<name>/elements/<identity>.md');
    expect(instructions).toContain('relationships/<relationship kind identity>.yaml');
    expect(instructions).toContain('metamodel/<kind identity>.md');
    expect(instructions).toContain('views/<view identity>.md');
    expect(instructions).toContain('`relationships/` has no `MODIFIED`');
    expect(instructions).toContain('xirang arch validate --change "<name>" --json');
    for (const retired of [
      'architecture-delta',
      '-[invokes]->',
      'arch validate --delta',
      '.xirang/specs',
      'spec-id',
      'elementId',
      'list --specs',
    ]) {
      expect(instructions).not.toContain(retired);
    }
  });

  it('includes the Xirang philosophy and shared Contract semantics in the skill surface', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain(XIRANG_PHILOSOPHY);
    expect(instructions).toContain(ELEMENT_CONTRACT_SEMANTICS);
  });

  it('writes complete target Definitions while gating only material boundary choices', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain(ELEMENT_DEFINITION_SEMANTICS);
    expect(instructions).toContain('complete target Definition');
    expect(instructions).toContain('not a summary of what changed');
    expect(instructions).toContain('multiple compliant organizations alone are not blockers');
    expect(instructions).toContain('would change Element identity, scope, confirmed commitments, or a substantive trade-off');
    expect(instructions).toContain('Otherwise choose a supported organization and present structural changes, reasons, and semantic impact in draft review');
    expect(instructions).not.toContain('hierarchy boundary remains unresolved, stop and ask one focused question');
  });

  it('resolves new and existing change identity without rename semantics', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain('explicitly requests a new change');
    expect(instructions).toContain('ask for a different ID');
    expect(instructions).toContain('explicitly requests an existing change');
    expect(instructions).toContain('update that change in place');
    expect(instructions).toContain('ask whether to update the existing change or create an independent new change');
    expect(instructions).toContain('in non-interactive mode, fail and request an explicit choice');
    expect(instructions).not.toContain('use a new name');
    expect(instructions).not.toContain('xirang rename');
  });

  it('navigates the formal Semantic Model before authoring', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain('.xirang/model/{metamodel,elements,relationships,views}/');
    expect(instructions).toContain('xirang arch search <query> --limit <n>');
    expect(instructions).toContain('xirang arch impact <identity> --depth <n> --json');
    expect(instructions).toContain('xirang arch query <identity> --json');
    expect(instructions).toContain('--contract');
    expect(instructions).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
    expect(instructions).not.toContain('.xirang/architecture/');
    expect(instructions).not.toContain('.xirang/project.xirang.yaml');
  });

  it('uses progressive model navigation before selected semantic expansion', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    for (const token of [
      'xirang arch outline --format markdown',
      'xirang arch impact <identity> --depth <n> --json',
      'xirang arch query <identity> --json',
      'xirang arch snapshot --format json',
    ]) expect(instructions).toContain(token);
    expect(instructions).toContain(XIRANG_SHARED_CONTEXT);

    const outline = instructions.indexOf('xirang arch outline --format markdown');
    const impact = instructions.indexOf('xirang arch impact <identity> --depth <n> --json', outline);
    const query = instructions.indexOf('xirang arch query <identity> --json', impact);
    expect(outline).toBeGreaterThan(-1);
    expect(impact).toBeGreaterThan(outline);
    expect(query).toBeGreaterThan(impact);
  });

  it('defers definition-first ordering to the artifact instruction projection', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(instructions).toContain('Guidance');
    expect(instructions).toContain('Definition');
    expect(instructions).not.toContain('Use `content.includes` and `content.excludes` to decide');
  });

  it('uses one blocking combined validation with a single repair pass', () => {
    for (const body of getProposeBodies()) {
      expect(body.match(/xirang validate --change "<name>" --preview --json/g)).toHaveLength(1);
      expect(body).toContain('Errors from deterministic validation or the scaffolding checks block ready-for-apply');
      expect(body).toContain('WARNING does not by itself block');
      expect(body).toContain('Fix at most one round and recheck once');
      expect(body).toContain('Do NOT archive the Change or write the formal model');
      expect(body).not.toContain('--artifacts specs');
      expect(body).not.toContain('--artifacts opsx-delta');
      expect(body).not.toContain('Validator.validateChangeDeltaSpecs()');
      expect(body).not.toContain('Validator.validateXirangDelta()');
      expect(body).not.toContain('applyXirangDelta()');
    }
  });

  it('authors Contract deltas from formal section titles without check-delta', () => {
    const template = withCommonGuidance(getXirangProposeSkillTemplate());
    expect(template.instructions).toMatch(/read the exact Section titles from the formal Element Contract/i);
    expect(template.instructions).toContain('combined change validation');
    expect(template.instructions).not.toContain('xirang check-delta');
    expect(template.referenceFiles?.map(file => file.path)).toContain('references/artifact-semantic-delta.md');
  });

  it('uses current schema templates for lightweight proposal/design/tasks checks', () => {
    for (const body of getProposeBodies()) {
      expect(body).toContain('proposal and design references already loaded');
      expect(body).toContain('proposal and design references already loaded');
      expect(body).toContain('.xirang/references/xirang-artifact-tasks.md');
      expect(body).toContain('## Goals');
      expect(body).toContain('G<n>');
      expect(body).toContain('Contract Section reference');
      expect(body).toContain('verification direction');
      expect(body).toContain('Do not include implementation files, test actions, test layers, commands, or nested Checks');
      expect(body).not.toContain('Actions and coarse');
      expect(body).not.toContain('Files, Sections, Checks, Covers:');
    }
  });

  it('forms tasks around independently implementable and verifiable TDD loops', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;

    expect(body).toContain('each goal has a stable');
    expect(body).toContain('Contract Section reference');
    expect(body).toContain('verification direction');
    expect(body).toContain('Merge implementation surfaces that jointly deliver one target');
    expect(body).toContain('Encode ordering only when explicitly confirmed by the user');
    expect(body).not.toContain('Files, Sections, and Checks as independently implementable');
    expect(body).not.toContain('Test action: reuse');
  });

  it('uses Design Summary or semantic readiness without mechanical scoring', () => {
    for (const body of getProposeBodies()) {
      expect(body).toContain('`Design Summary`');
      expect(body).toContain('architecture decisions to proposal Architecture Source, `design.md`, and the Declaration, Relationship, Metamodel, and View Delta units');
      expect(body).toContain('testing strategy to `design.md`');
      expect(body).toContain('goal-level verification directions to `tasks.md`');
      expect(body).toContain('risk and trade-off decisions to `design.md`');
      expect(body).toContain('problem');
      expect(body).toContain('impact scope');
      expect(body).toContain('approach');
      expect(body).toContain('verification method');
      expect(body).toContain('Semantic Delta decisions across Definition, Contract');
      expect(body).toContain('explicitly overrides the readiness recommendation');
      expect(body).toContain('does not authorize guessing source decisions');
      expect(body).toMatch(/ask one focused question at a time/i);
      expect(body).not.toContain('propose.smartRouting');
      expect(body).not.toContain('propose.requireExplore');
      expect(body).not.toContain('input length');
      expect(body).not.toContain('detail score');
      expect(body).not.toContain('score the user');
    }
  });

  it('checks readiness before creating a new change', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body.indexOf('Assess semantic readiness')).toBeGreaterThanOrEqual(0);
    expect(body.indexOf('xirang new change "<name>"')).toBeGreaterThan(body.indexOf('Assess semantic readiness'));
    expect(body).toContain('existing artifacts, current input, the confirmed Design Summary, formal source, and implementation evidence');
  });

  it('keeps readiness and override state out of artifacts', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('Keep readiness, missing-item, and override state in the conversation only');
    expect(body).not.toContain('proposal HTML comment');
    expect(body).not.toContain('<!--');
  });

  it('treats an Element Contract as the body of one Element unit', () => {
    for (const body of getProposeBodies()) {
      expect(body).toContain('one Element has at most one Contract');
      expect(body).toContain('xirang arch query <identity> --json');
      expect(body).toContain('--contract');
      expect(body).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
      expect(body).toContain('An optional-contract Element without a Contract does not by itself require a new one');
      expect(body).not.toContain('`capabilities` string array');
      expect(body).not.toContain('xirang spec list');
      expect(body).not.toContain('singular owner binding');
    }
  });

  it('determines Contract and structural scopes as one Semantic Delta', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    for (const token of [
      'Contract and structural scopes of one Semantic Delta',
      'Behavior Source',
      'Architecture Source',
      'New Specs',
      'Modified Specs',
      'Both sections address the same identity space',
      'Use `None` only when that scope truly does not change',
    ]) {
      expect(body).toContain(token);
    }
  });

  it('uses proposal Behavior Source as the Element Contract delta input', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('for exactly the identities declared under proposal `Behavior Source`');
    expect(body).toMatch(/read the exact Section titles from the formal Element Contract/i);
    expect(body).not.toContain('xirang check-delta');
  });

  it('reconciles Architecture Source after Specs and Design', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    const designIndex = body.indexOf('After Specs and Design are complete');
    const deltaIndex = body.indexOf('relationships/<relationship kind identity>.yaml', designIndex);
    expect(designIndex).toBeGreaterThanOrEqual(0);
    expect(deltaIndex).toBeGreaterThan(designIndex);
    expect(body).toContain('update only proposal `Architecture Source`');
    expect(body).toContain('formal Xirang Semantic Model');
    expect(body).toContain('do not invent structural changes from Contract changes alone');
  });

  it('does not duplicate the resolved Specs content boundary', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('Follow the static Semantic Delta authoring contract');
    expect(body).not.toContain('route non-behavior content to design/tasks/proposal/opsx-delta');
  });

  it('uses decomposition only when Propose must form an unconfirmed hierarchy', () => {
    const instructions = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;

    expect(instructions).toContain('xirang config project --select decomposition --json');
    expect(instructions).toContain('unconfirmed structure');
    expect(instructions).toContain('new or reorganized hierarchy');
    expect(instructions).toContain('form and check a complete sibling set breadth-first');
    expect(instructions).toContain('do not require approval of each sibling set solely because it is being formed');
    expect(instructions).toContain('Architecture Source is `None`');
    expect(instructions).toContain('do not invoke decomposition guidance');
    expect(instructions).toContain('Stop structural work if it is unavailable; do not substitute another method.');
  });

  it('binds at Change identity selection and routes coverage after validation without an acceptance gate', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('xirang record list --json');
    expect(body).toContain('.xirang/references/xirang-design-record-compilation.md');
    const binding = body.indexOf('Bind the selected records');
    const validate = body.indexOf('xirang validate --change "<name>" --preview --json');
    const coverage = body.indexOf('After combined validation succeeds, keep each bound record');
    expect(binding).toBeGreaterThan(-1);
    expect(validate).toBeGreaterThan(binding);
    expect(coverage).toBeGreaterThan(validate);
    expect(body).not.toMatch(/record consume|accept the final Change|framing|Change Structural Definition/i);
  });

  it('binds the first Record created after target selection and rechecks discovery at closing', () => {
    const body = getXirangProposeSkillTemplate().instructions;
    expect(body).toContain('including the first Record created during drafting or review');
    expect(body).toContain('bind the newly applicable Record to the selected Change before continuing');
    const closing = body.slice(body.indexOf('10. Run the closing'), body.indexOf('12. Finish'));
    expect(closing).toContain('rerun `xirang record list --json`');
    expect(closing).toContain('Do not reuse an entry-time no-Record decision if a Record now applies');
    expect(closing.indexOf('rerun `xirang record list --json`')).toBeLessThan(closing.indexOf('After combined validation succeeds'));
  });

  it('pauses for feedback between interactive groups without waiving the complete Change gate', () => {
    const body = getXirangProposeSkillTemplate().instructions;
    expect(body).toContain('wait for feedback before drafting the next group');
    expect(body).toContain('An interim group is not a completed Change');
    expect(body).toContain('In both modes, complete Steps 8–11 for the whole Change before reporting readiness');
  });

  it('presents cross-mechanism warnings with the draft before asking for feedback in both modes', () => {
    const body = getXirangProposeSkillTemplate().instructions;
    const nodes = unified().use(remarkParse).parse(body).children;
    const steps = nodes.filter(node => node.type === 'list').find(node => node.ordered && node.children.length >= 12);
    const reviewStep = steps?.children[6]?.children.find(node => node.type === 'paragraph');
    const riskCheck = '#draft-review-risk-check';
    const links = reviewStep?.children.filter(node => node.type === 'link').map(node => node.url);
    expect(links).toEqual([riskCheck, riskCheck]);
    expect(nodes.some(node => node.type === 'heading' && node.children.some(child =>
      child.type === 'text' && `#${child.value.toLowerCase().replace(/\s+/g, '-')}` === riskCheck))).toBe(true);

    const handoff = markdownDecision(body, 'draft-review-handoff').runInNewContext();
    for (const draft of [{ goals: ['transfer'], scope: 'mechanism' }, { goals: ['transfer', 'archive'], scope: 'complete' }]) {
      const warnings = [{ guarantee: 'Archive preserves Record bytes', mechanisms: ['Git index', 'working tree', 'merge'] }];
      const events: unknown[] = [];
      handoff(draft, warnings, (shown: unknown) => events.push(shown), () => events.push('feedback requested'));
      expect(events).toEqual([{ draft, warnings }, 'feedback requested']);
    }
  });

  it('reports readiness after validation without writing a presentation artifact', () => {
    for (const body of getProposeBodies()) {
      const validationIndex = body.indexOf('xirang validate --change "<name>" --preview --json');
      const finishIndex = body.indexOf('Finish with `xirang status --change "<name>"`');
      expect(validationIndex).toBeGreaterThanOrEqual(0);
      expect(finishIndex).toBeGreaterThan(validationIndex);
      expect(body).not.toContain('xirang diff --change "<name>" --write');
      expect(body).not.toContain('.xirang/changes/<name>/effective-change.md');
      expect(body).not.toContain('effective-change report');
      expect(body).not.toContain('xirang acceptanceCase-labels');
      expect(body).not.toContain('#### Acceptance Case: [ADDED] <title>');
      expect(body).not.toContain('#### Acceptance Case: [MODIFIED] <title>');
      expect(body).not.toContain('#### Acceptance Case: [REMOVED] <title>');
    }
  });

  it('limits workflow status output to readiness, blockers, and final summary', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('Report status only at readiness, blocker, and final-summary points');
    expect(body).not.toContain('announce each artifact');
  });

  it('delivers one shared configuration-use protocol to artifact authors', () => {
    const template = withCommonGuidance(getXirangProposeSkillTemplate());
    const guidance = getCommonSkillTemplate().instructions;
    expect(guidance).toContain('xirang config project --select context --json');
    expect(template.referenceFiles?.some(file => file.path === 'references/configuration-use.md')).toBe(false);
    expect(guidance).toMatch(/proseLanguage[^\n]*context[^\n]*all applicable artifacts/);
    expect(guidance).toMatch(/rules\[artifactId\][^\n]*only[^\n]*matching artifact/);
    expect(guidance).toMatch(/additive[^\n]*built-in Definition, Guidance and Template[^\n]*never as replacements/);
    expect(guidance).toContain('MODIFIED Section must use its exact existing title');
    expect(guidance).toContain('Preserve canonical tokens:');
    expect(guidance).toContain('With no language override, retain default writing behavior.');
  });

  it.each([
    ['role permissions', /read-only role[^.]*read-only/i],
    ['lasting authorization', /explicit lasting preference[^.]*authorizes persistence[^.]*without another save confirmation/i],
    ['temporary scope', /temporary request[^.]*only[^.]*current operation/i],
    ['ambiguous scope', /clarify[^.]*ambiguous scope[^.]*never[^.]*permanent/i],
    ['Agent recommendation confirmation', /Agent.s own recommendation[^.]*user confirmation[^.]*before persistence/i],
    ['effective lookup', /xirang config project/],
    ['supported-field lookup', /`xirang config`[^.]*supported fields/i],
    ['unsupported-key stop', /no supported field[^.]*do not add[^.]*ineffective key/i],
    ['version protection', /preference edits do not increment `configVersion`/i],
    ['post-edit reload', /reload[^.]*effective values after editing[^.]*validate/i],
    ['cache invalidation', /read the new values[^.]*cached/i],
  ])('preserves the configuration edit gate: %s', (_gate, pattern) => {
    const common = getCommonSkillTemplate();
    const edit = common.referenceFiles?.find(file => file.path === 'references/configuration-edit.md');
    expect(edit).toBeDefined();
    expect(edit!.content).toMatch(pattern);
    expect(common.instructions).toMatch(/User requests a project configuration edit[^\n]*xirang-configuration-edit\.md/);
    expect(common.instructions).not.toContain(edit!.content);
  });

  it('does not require per-artifact language self-checks', () => {
    for (const body of getProposeBodies()) {
      expect(body).not.toContain('non-canonical English prose scan');
      expect(body).not.toContain('ordinary English prose scan');
      expect(body).not.toContain('per-artifact self-check');
    }
  });

  it('routes Test Maintenance across design and tasks', () => {
    const body = withCommonGuidance(getXirangProposeSkillTemplate()).instructions;
    expect(body).toContain('obsolete-test rationale from **Test Maintenance** to `design.md`');
    expect(body).toContain('goal-level behavior/verification directions to `tasks.md`');
  });

  it('routes one-time verification items to evidence-only checks without test files', () => {
    for (const body of getProposeBodies()) {
      expect(body).toContain('**One-time Verification**');
      expect(body).toContain('no persistent test file');
      expect(body).toContain('goal verification directions as evidence-only checks');
    }
  });
});
