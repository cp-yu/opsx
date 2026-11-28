import { phaseReferenceMentions, withCommonGuidance } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';

import { getExploreSkillTemplate } from '../../../src/core/templates/skill-templates.js';

describe('explore template integration', () => {
  const skill = withCommonGuidance(getExploreSkillTemplate());
  const template = skill.instructions;
  const reference = skill.referenceFiles!.find(file => file.path === 'references/explore/summary.md')!.content;

  it('loads the Explore Summary gate at Summary preparation, not at entry', () => {
    expect(phaseReferenceMentions(getExploreSkillTemplate(), 'explore/summary')).toEqual([{
      source: 'stage skill',
      clause: expect.stringMatching(/^(?:When preparing to present the Design Summary|While preparing the Design Summary for presentation), read `\.xirang\/references\/explore\/summary\.md`\.$/),
    }]);
  });

  it('starts one conversation-only todo checklist before project context when a todo tool is available', () => {
    const instructions = getExploreSkillTemplate().instructions;
    const checklist = instructions.split(/\n\s*\n/).filter(paragraph => /\bchecklist\b/i.test(paragraph));
    expect(checklist).toHaveLength(1);
    const [rule] = checklist;
    // Common itself queries context as soon as it is loaded. Cover that handoff,
    // as well as an accidental direct query earlier in Explore.
    const commonLoad = instructions.indexOf('../xirang-common/SKILL.md');
    expect(commonLoad).toBeGreaterThan(instructions.indexOf(rule));
    expect(instructions.slice(0, instructions.indexOf(rule))).not.toMatch(/xirang\s+config\s+project[^`\n]*--select(?:=|\s+)['"]?context\b/i);
    expect(template).toContain('`xirang config project --select context --json`');
    const [create, update, permission, ...extra] = rule.split(/(?<=\.)\s+/);
    expect(extra).toEqual([]);
    expect(create).toMatch(/^(?:If|When) a todo tool is available, (?:create|set up) (?:one|a single|exactly 1) (?:\w+ )?checklist (?:before|prior to) (?:\w+ )*project context: .*evidence.*visual.*one question.*options.*confirmation.*self-review.*summary.*handoff\.$/i);
    expect(create).toMatch(/applicable decisions \(visual aid (?:if needed|when useful), one question at a time, options\)/i);
    expect(update).toMatch(/^(?:Tick|Mark|Update) each applicable item (?:as it completes|when complete|on completion)\.$/i);
    expect(permission).toMatch(/^The checklist tracks the conversation and (?:grants no project write permission|does not permit writing project files)\.$/);
  });

  it('does not override common’s current-guidance reuse policy in Explore', () => {
    const template = getExploreSkillTemplate().instructions;
    expect(template).not.toMatch(/reuse the loaded protocol unless/i);
  });

  it('includes the shared model, decomposition and test protocols', () => {
    for (const fragment of ['**Xirang Philosophy**', '**Xirang Semantic Model Context**', '**Test Quality Guidance**']) {
      expect(template).toContain(fragment);
    }
    for (const command of [
      'xirang arch outline --format markdown',
      'xirang arch query <identity> --json',
      'xirang arch snapshot --format json',
      'xirang config project --select decomposition --json',
      'xirang record list --json',
    ]) expect(template).toContain(command);
    expect(template).not.toContain('xirang-decomposition-use.md');
    expect(template).toContain('read that complete guidance file');
    expect(template).toContain('--contract');
    expect(template).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
  });

  it('connects the workflow to its generated references and logical roles', () => {
    for (const name of ['explore/summary', 'records/use', 'records/write']) {
      expect(template).toContain(`.xirang/references/${name}.md`);
      expect(skill.referenceFiles).toContainEqual(expect.objectContaining({ path: `references/${name}.md`, content: expect.any(String) }));
    }
    expect(template).toContain('`xirang-experimenter`');
    expect(template).not.toContain('Once accepted');
    expect(reference).not.toContain('/xirang:propose');
    expect(reference).not.toContain('$xirang-propose');
  });

  it('hands a request for a complete Change to Propose by logical skill name', () => {
    expect(reference).toMatch(/(?:If|When) the user (?:asks|requests) to (?:form|create) a complete Change, (?:hand off|route it) to the `xirang-propose` skill\./i);
    expect(reference).toMatch(/Stop after presenting the Summary for user review/);
  });

  it('preserves the formal implementation and handoff prohibitions', () => {
    expect(template).toContain('Do not implement the formal Change, write the formal model or generated work surfaces, or author complete Change artifacts.');
    expect(reference).not.toContain('After the user accepts the Summary');
    expect(reference).toContain('User agreement is required to exclude or defer in-scope behavior.');
    expect(template).toMatch(/experimental success is evidence, not user adoption/i);
    expect(template).toContain('only the user permits accepted/excluded decisions and substantive revisions of confirmed content or structure');
  });

  it('preserves language and canonical-token boundaries', () => {
    expect(template).toContain("Output language: use the user's main language for prose and non-canonical section labels");
    expect(template).toContain('keep commands, paths, artifact names, schema keys, and Xirang tokens unchanged');
  });

  it('does not reintroduce retired delegation, direct-writing offers or model paths', () => {
    for (const retired of [
      'xirang-impact-sweeper', 'opsx-impact-sweeper', 'termMappings',
      'terminologyObservations', 'optionalChangeName', 'knownUserTerms',
      'final concept sweep', 'code-map refs', 'architecture-delta',
      '.xirang/architecture/', '.xirang/project.xirang.yaml',
    ]) expect(template + reference).not.toContain(retired);
    for (const retired of [
      'Want me to create a proposal', 'I can create a change proposal',
      'Updated design.md', 'write design doc', 'commit the design document', 'invoke writing-plans',
    ]) expect(reference).not.toContain(retired);
    expect(template).not.toContain('The main Explore agent remains read-only outside the Design Record exception');
    expect(template).not.toContain('MUST NOT create or update project or Change artifacts');
  });

  it('renders references without unresolved template variables', () => {
    for (const file of skill.referenceFiles!) {
      expect(file.content).not.toMatch(/\$\{[^}]+\}/);
    }
  });
});
