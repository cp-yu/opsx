import { getCommonSkillTemplate } from '../../../src/core/templates/workflows/common.js';
import { phaseReferenceMentions, stageCoverageMentions, workflowReference } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';
import { getBuildSkillTemplate, getExploreSkillTemplate, getXirangProposeSkillTemplate } from '../../../src/core/templates/skill-templates.js';
import { collectSharedReferenceFiles } from '../../../src/core/templates/sync-engine.js';

describe('Design Record reference projection', () => {
  const template = getExploreSkillTemplate();
  const references = getCommonSkillTemplate().referenceFiles;
  const reference = references?.find(file => file.path === 'references/records/use.md')?.content ?? '';
  const compilation = workflowReference(getCommonSkillTemplate(), 'records/compile');
  const write = workflowReference(getCommonSkillTemplate(), 'records/write');
  const coverage = workflowReference(getCommonSkillTemplate(), 'records/coverage');

  it('records on confirmation and reports only the change', () => {
    for (const phrase of [
      'A user\'s design confirmation authorizes recording that content',
      'Do not ask for a separate persistence confirmation',
      'do not show the complete proposed record before writing',
      'report only this write\'s content delta and decision-state changes',
      'Do not re-present unchanged content or announce mechanical counts',
      'separately flag every modification of already-confirmed content',
      'an empty record list is a starting state, not an exemption',
    ]) expect(reference + write).toContain(phrase);
    expect(reference + write).not.toContain('explicit persistence confirmation');
    expect(reference + write).not.toContain('complete proposed payload');
  });

  it('defines user-facing load, update, and error presentation without leaking mechanics', () => {
    for (const phrase of [
      '## User-facing record presentation',
      'On the first complete load in a new conversation',
      'all accepted and excluded design decisions and confirmed structure',
      'every pending question or assumption',
      'After a record write, report only the content added, changed, removed, or reclassified',
      'invalid data, relevant drift, or a context conflict',
      'what is inconsistent and what reconciliation is needed',
      'Do not emit mechanical CLI receipts',
    ]) expect(reference).toContain(phrase);

    for (const template of [getBuildSkillTemplate(), getExploreSkillTemplate(), getXirangProposeSkillTemplate()]) {
      expect(template.instructions).toContain('User-facing record presentation');
    }

    expect(reference).not.toContain('report only this write\'s changes and the record summary returned by the CLI');
    expect(reference).not.toContain('identify `explorationId` and the checked `sourceVersion`');
  });

  it('defines the entry writing standard and the structure part', () => {
    for (const phrase of [
      'Could a downstream author write the Contract and Acceptance Cases from this entry without the conversation?',
      'Record user examples verbatim',
      'Confirmed component structure goes into `structure`',
      'schemaVersion: 4',
      'decision: accepted',
      'decision: pending',
      'decision: excluded',
      '--entry A --entry C',
      'removed: true',
      '--diff',
      'withdraw',
    ]) expect(reference + write).toContain(phrase);
  });

  it('uses filenames, selective reads and CLI updates without version copying or routine triples', () => {
    expect(reference + write).toContain('xirang record show <filename> --entry A --entry C --json');
    expect(reference + write).toContain('first takeover, after context loss, and before Summary');
    expect(reference + write).toContain('Do not routinely run show/status/validate together');
    expect(reference + write).toContain('Agent writes MUST use `xirang record` structured operations');
    expect(reference + write).toContain('Successful updates are silent');
    expect(reference + write).not.toContain('--source-version');
    expect(reference + write).not.toContain('--slug');
  });

  it('keeps dependent consistency and the three-state record decision', () => {
    for (const phrase of [
      'invalidate affected design, Summary, and coverage conclusions',
      'confirm exactly one record decision before handoff',
      'do not offer exemption as the default',
      'a valid partial record does not prove capture is complete',
      'MUST NOT treat the latest statement as overriding earlier confirmation',
    ]) expect(reference + write).toContain(phrase);
  });

  it('routes record presentation to the read protocol in every stage that reads records', () => {
    for (const skill of [template, getXirangProposeSkillTemplate(), getBuildSkillTemplate()]) {
      const sentence = skill.instructions.split(/(?<=\.)\s+/).find(part => part.includes('**User-facing record presentation**'));
      expect(sentence, skill.name).toContain('.xirang/references/records/use.md');
      expect(sentence, skill.name).not.toContain('records/write.md');
    }
  });

  it('projects a separate compilation protocol for Propose and Build but not Explore', () => {
    for (const section of ['Writing rules', 'Output and handoff']) {
      expect(compilation).toContain(`## ${section}`);
      expect(reference).not.toContain(`## ${section}`);
    }
    expect(compilation).toContain('xirang record bind <filename> --change "<name>"');
    expect(coverage).toContain('xirang record coverage <filename>');
    expect(compilation).not.toContain('## Coverage gate');
    expect(compilation).not.toContain('xirang record consume');
  });

  it('loads compilation and record-writing instructions only for the relevant stage action', () => {
    const build = getBuildSkillTemplate();
    const propose = getXirangProposeSkillTemplate();
    const explore = getExploreSkillTemplate();
    function recordRoutes(skill: typeof build, phase: 'compile' | 'write', indexRow: RegExp) {
      return phaseReferenceMentions(skill, `records/${phase}`).filter(({ source, clause }) =>
        source !== 'common skill' || !indexRow.test(clause));
    }
    const compileIndex = /^\| Compile a design record into a Change or Candidate \| \.xirang\/references\/records\/compile\.md \|$/;
    expect(recordRoutes(build, 'compile', compileIndex)).toEqual([{
      source: 'references/build/authoring.md',
      clause: expect.stringMatching(/^(?:Before compiling a record into the Candidate|When preparing to compile a record into the Candidate), (?:read|load) `\.xirang\/references\/records\/compile\.md`\.$/i),
    }]);
    expect(recordRoutes(propose, 'compile', compileIndex)).toEqual([{
      source: 'stage skill',
      clause: expect.stringMatching(/^(?:When|Before) (?:selecting or binding|binding or selecting) an applicable Change-context record, (?:read|load) `\.xirang\/references\/records\/compile\.md`\.$/i),
    }]);
    expect(recordRoutes(explore, 'compile', compileIndex)).toEqual([]);
    expect(stageCoverageMentions(explore)).toEqual([]);

    const writeIndex = /^\| Write or revise a design record \| \.xirang\/references\/records\/write\.md \|$/;
    for (const skill of [explore, build, propose]) {
      expect(recordRoutes(skill, 'write', writeIndex), skill.name).toEqual([{
        source: 'stage skill',
        clause: expect.stringMatching(/^(?:Before writing or revising a record|When preparing to write or revise a record), (?:read|load) `\.xirang\/references\/records\/write\.md`\.$/i),
      }]);
    }
  });

  it('guards the Candidate snapshot before copying and never follows destination links', () => {
    const handoff = workflowReference(getBuildSkillTemplate(), 'build/review');
    expect(handoff).toContain('Before copying, use `lstat` on the Candidate ancestors and on `record-source.md`');
    expect(handoff).toContain('Reject symlinks (including dangling links) and non-regular files');
    expect(handoff).toContain('an exclusively created temporary file in the verified Candidate directory and rename it into place');
  });

  it('uses only the new vocabulary and stays tool-neutral', () => {
    expect(reference).not.toMatch(/framing|Definition Framing/i);
    expect(reference).not.toMatch(/\/xirang:|\$xirang-|\.pi\/skills|\.claude\/skills|\.codex\/skills/);
  });

  it('publishes the reference at the stable project-owned path', () => {
    const shared = collectSharedReferenceFiles([{ workflowId: 'common', template: getCommonSkillTemplate() }]);
    expect(shared).toContainEqual(expect.objectContaining({ fileName: 'records/use.md', sourcePath: 'references/records/use.md' }));
    expect(shared).toContainEqual(expect.objectContaining({ fileName: 'records/compile.md', sourcePath: 'references/records/compile.md' }));
    for (const entry of [template, getBuildSkillTemplate(), getXirangProposeSkillTemplate()]) {
      expect(entry.instructions).toContain('.xirang/references/records/use.md');
      expect(entry.instructions).not.toMatch(/framing/i);
    }
  });
});
