import { phaseReferenceMentions, projectReferenceRoutes } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';

import { getApplyChangeSkillTemplate } from '../../../src/core/templates/workflows/apply-change.js';
import { getArchiveChangeSkillTemplate } from '../../../src/core/templates/workflows/archive-change.js';

function archiveGuidance() {
  const template = getArchiveChangeSkillTemplate();
  return template.instructions.replace(/^(?:2|5–6)\. \*\*[^\n]+\*\*\n[^\n]*$/gm, branch => {
    const routes = projectReferenceRoutes(branch);
    expect(routes).toHaveLength(1);
    const reference = template.referenceFiles?.find(file => `.xirang/${file.path}` === routes[0]);
    expect(reference, `unresolved Archive route: ${routes[0]}`).toBeDefined();
    return reference!.content;
  });
}

describe('archive change workflow template', () => {
  it('includes the Xirang philosophy in the skill surface', () => {
    expect(getArchiveChangeSkillTemplate().instructions).toContain('xirang-common');
  });

  it('uses current Xirang workflow branding', () => {
    const template = getArchiveChangeSkillTemplate();
    expect(template.description).toContain('Xirang change workflow');
    expect(template.instructions).toContain('Xirang change workflow');
    expect(template.description).not.toContain('experimental workflow');
    expect(template.instructions).not.toContain('experimental workflow');
  });

  it('keeps definition-first discipline for workflow-managed writes', () => {
    const instructions = archiveGuidance();
    expect(instructions).toContain('resolved file definition');
    expect(instructions).toContain('MUST NOT copy definitions');
  });

  it('shows only the current mutually exclusive archive commands', () => {
    const instructions = archiveGuidance();
    for (const command of ['`xirang archive "<change-name>" --json`', '`xirang archive "<change-name>" --quick --json`', '`xirang archive "<change-name>" --abandon --json`']) {
      expect(instructions).toContain(command);
    }
    for (const retired of ['`xirang sync', '--no-sync', '--no-validate', '--no-verify']) expect(instructions).not.toContain(retired);
  });

  function archiveStages() {
    const instructions = archiveGuidance();
    return [...instructions.matchAll(/^(\d+)\. \*\*([^\n]+)\*\*\n([\s\S]*?)(?=^\d+\. \*\*|^\*\*Output|(?![\s\S]))/gm)]
      .map(([, step, label, body]) => ({ step, label, body }));
  }

  it('dispatches abandonment before delivery preparation and ends that branch without Git', () => {
    expect(phaseReferenceMentions(getArchiveChangeSkillTemplate(), 'archive/abandon')).toEqual([{
      source: 'stage skill',
      clause: expect.stringMatching(/^Only (?:when|if) the user explicitly (?:requests abandonment|asks to abandon(?: the Change)?), read `\.xirang\/references\/archive\/abandon\.md`\.$/i),
    }]);
    const [select, abandon, prepare] = archiveStages();
    expect(abandon.label).toBe('Abandon without delivery');
    expect(prepare.label).toBe('Prepare delivery');
    expect(select.body).toContain(`Dispatch abandon to step ${abandon.step} before any delivery checks.`);
    expect(abandon.body).toMatch(/Report the actual result and stop\..*MUST NOT apply the Delta, modify implementation, or run post-delivery Git commits, merge or cleanup\./);
    expect(abandon.body).not.toMatch(/\.apply-isolation\.json|`xirang status\b|`xirang config project --select git\b/);
  });

  it('stops Git handoff for an inactive name or a historical receipt, including after active preflight', () => {
    expect(phaseReferenceMentions(getArchiveChangeSkillTemplate(), 'archive/git-handoff')).toEqual([{
      source: 'stage skill',
      clause: expect.stringMatching(/^(?:After|Once) the CLI (?:successfully )?completes a new delivery in a Git repository, read `\.xirang\/references\/archive\/git-handoff\.md`\.$/i),
    }]);
    const [select, , , run, git] = archiveStages();
    expect(select.body).toMatch(/If the explicitly named Change is no longer active, .*existing archive location and stop; do not resume Git handoff\./);
    expect(run.label).toBe('Run archive CLI');
    expect(run.body).toMatch(/If the CLI did not complete a new delivery, including cancellation, failure, or `alreadyArchived`, report the result and stop before Git handoff\./);
    expect(git.label).toBe('Git handoff');
  });

  it('uses Quality-independent CLI selection for unnamed abandonment', () => {
    const instructions = archiveGuidance();
    const input = instructions.slice(instructions.indexOf('**Input**:'), instructions.indexOf('**Steps**'));
    expect(input).toContain('Change name (optional)');
    expect(input).not.toMatch(/ask|require/i);
    const abandon = instructions.slice(instructions.indexOf('2. **Abandon without delivery**'), instructions.indexOf('3. **Prepare delivery**'));
    expect(abandon).toMatch(/use `xirang archive --abandon --json` for interactive selection, or ask for the exact name if there is no interactive terminal/);
    expect(abandon).toMatch(/do not run `xirang list --json`.*Quality/i);
  });

  it('uses the CLI as the single Seal gate without rechecking Review or Opt', () => {
    const instructions = archiveGuidance();
    expect(instructions).toMatch(/delivery name cannot be inferred.*do not run `xirang list --json`/i);
    expect(instructions.match(/`xirang status[^`]*`/g)).toEqual(['`xirang status --change "<name>" --no-quality --no-records --json`']);
    expect(getArchiveChangeSkillTemplate().instructions).toMatch(/not a Git repository.*report the result and stop before Git handoff/i);
    expect(instructions).toMatch(/CLI is the only Quality gate.*Seal commit must exist in Git/);
    expect(instructions).toMatch(/If the CLI rejects the Seal.*return to Apply/);
    expect(instructions).not.toMatch(/`xirang quality (?:status|review|opt|seal)\b/);
    expect(instructions).not.toMatch(/require a recorded passing|require.*Opt disposition/i);
  });

  it('does not project Apply-only Quality references into Archive', () => {
    const applyOnly = getApplyChangeSkillTemplate().referenceFiles!.filter(({ path }) => /^references\/quality\//.test(path));
    expect(applyOnly.length).toBeGreaterThan(0);
    const archive = getArchiveChangeSkillTemplate();
    for (const { path, content } of archive.referenceFiles ?? []) {
      expect(applyOnly.map(file => file.path)).not.toContain(path);
      expect(applyOnly.map(file => file.content)).not.toContain(content);
    }
  });

  it('includes the exact reported active Record deletions in the archive commit, not the boundary commit', () => {
    const [, abandon, , , handoff, git] = archiveStages();
    expect(handoff.body).toContain('Use the CLI result’s `movedRecords` filenames');
    expect(git.body).toContain('stage the reported tracked `.xirang/records/<filename>` deletions in that same archive commit');
    expect(git.body).toContain('Do not include other active Records');
    expect(abandon.body).not.toContain('movedRecords');
  });

  it('collects obsolete tracked paths before delivery', () => {
    const [, abandon, prepare, run, , git] = archiveStages();
    expect(prepare.body).toContain('identify already deleted tracked active Record paths');
    expect(prepare.body).toContain('routing header binds it to this Change');
    expect(run.body).not.toContain('git add');
    expect(git.body).toContain('confirmed earlier deletions');
    expect(git.body).toContain('stop before committing or merging');
    expect(abandon.body).not.toContain('.gitattributes');
  });

  it('keeps pre-staged Record deletions out of the implementation and empty boundary commits', () => {
    const [, , , , , git] = archiveStages();
    expect(git.body).toContain('`git commit --only -F - -- <implementation-paths>`');
    expect(git.body).toContain('`git commit --only --allow-empty -F -`');
    expect(git.body).toContain('do not consume the existing index for the boundary');
    expect(git.body).toContain('stop if the index includes any non-archive changes');
  });

  it('retains apply isolation metadata before CLI move and owns safe cleanup', () => {
    const instructions = archiveGuidance();
    const readIndex = instructions.indexOf('read `.apply-isolation.json` before running the archive CLI');
    const cliIndex = instructions.indexOf('Run `xirang archive "<change-name>" --json`');

    expect(readIndex).toBeGreaterThan(-1);
    expect(cliIndex).toBeGreaterThan(readIndex);
    expect(instructions).toContain('`git -C <sourceRoot>`');
    expect(instructions).toContain('verify that `sourceRoot` is on `originalBranch`');
    expect(instructions).toContain('git worktree remove <worktreePath>');
    expect(instructions).toContain('MUST NOT reset, clean, stash, or commit unrelated source-workspace changes');
  });
});
