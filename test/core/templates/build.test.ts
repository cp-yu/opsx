import { guidanceSurfaces, projectReferenceRoutes, stageCoverageMentions, withCommonGuidance, withPhaseGuidance, workflowReference } from '../../helpers/common-guidance.js';
import { describe, expect, it } from 'vitest';
import { getBuildSkillTemplate } from '../../../src/core/templates/workflows/build.js';
import { getCommonSkillTemplate } from '../../../src/core/templates/workflows/common.js';

describe('xirang-build workflow', () => {
  it('keeps all Build phase reads paired with their triggers', () => {
    const build = getBuildSkillTemplate();
    const confirmed = /\b(?:after|once|following)\b[^.!?]*\buser\b[^.!?]*confirm/i;
    for (const [content, expected] of [
      [build.instructions, [
        ['authoring', /^(?:After (?:successful )?preparation|(?:Once|When) preparation (?:is complete|passes|succeeds)), read\b/i],
        ['review', /^If resuming validation and review, read `\.xirang\/references\/build\/review\.md`\.$/i],
        ['promotion', confirmed],
      ]],
      [workflowReference(build, 'build/authoring'), [
        ['review', /(?:when|once|after).*five layers/i],
      ]],
      [workflowReference(build, 'build/review'), [
        ['authoring', /(?:if|when).*any.*changing Candidate semantics.*return to authoring/i],
        ['promotion', confirmed],
      ]],
      [workflowReference(build, 'build/promotion'), [
        ['review', /(?:missing|unreadable|different).*source.*blocks promotion/i],
        ['review', /digest differs|candidate edit is known/i],
      ]],
    ] as const) {
      const actual = content.split(/(?<=\.)\s+|\n(?=\s*[-*#]|\s*\d+[.)])|\n{2,}/)
        .flatMap(clause => projectReferenceRoutes(clause).filter(route => route.startsWith('.xirang/references/build/'))
          .map(route => [route, clause] as const));
      expect(actual).toHaveLength(expected.length);
      for (const [phase, trigger] of expected) {
        expect(actual.filter(([route, clause]) => route === `.xirang/references/build/${phase}.md` && trigger.test(clause)))
          .toHaveLength(1);
      }
    }
  });

  it('keeps the shared Build prerequisites free of phase-specific routes', () => {
    const common = getCommonSkillTemplate();
    const build = getBuildSkillTemplate();
    const isSharedReference = (file: { path: string }) => !file.path.startsWith('references/build/');
    for (const text of [common.instructions, ...(common.referenceFiles ?? []).map(file => file.content),
      ...(build.referenceFiles ?? []).filter(isSharedReference).map(file => file.content)]) {
      expect(text).not.toMatch(/\bbuild\/(?:authoring|review|promotion)\.md\b/i);
    }
  });

  it('requires phase selection on resume and has no alternative to confirmed promotion', () => {
    const build = getBuildSkillTemplate();
    const review = workflowReference(build, 'build/review');
    const entry = build.instructions.split(/\n\s*\n/).find(paragraph => projectReferenceRoutes(paragraph).some(route => route.endsWith('/build/promotion.md')));
    expect(entry).toMatch(/^On resume, determine the current phase first\. Continue preparation here if needed; otherwise load only the applicable reference\./);
    const rules = [entry!, review].map(text => text.split(/(?<=\.)\s+/)
      .find(sentence => projectReferenceRoutes(sentence).includes('.xirang/references/build/promotion.md'))?.trim());
    // Whole sentences: a positive match alone would allow a second authorization in the same instruction.
    expect(rules[0]).toMatch(/^(?:For promotion after user confirmation|Following the user's confirmation to promote), read `\.xirang\/references\/build\/promotion\.md`\.$/);
    expect(rules[1]).toMatch(/^Read `\.xirang\/references\/build\/promotion\.md` (?:only after the user confirms|once the user has confirmed) promotion\.$/);
  });

  it('gates coverage reading on an applicable active Record, not on the review phase alone', () => {
    const build = getBuildSkillTemplate();
    const review = workflowReference(build, 'build/review');
    const coverage = stageCoverageMentions(build);
    expect(coverage).toEqual([{
      source: 'references/build/review.md',
      clause: expect.stringMatching(/^(?:Read|Load) `\.xirang\/references\/records\/coverage\.md` and apply its \*\*Coverage gate\*\* to the complete latest record and Candidate, then run `xirang record coverage <filename> --candidate --from <file> --json`\.$/i),
    }]);
    const coverageLine = review.split('\n').find(line => line.includes(coverage[0].clause));
    const prefix = coverageLine?.slice(0, coverageLine.indexOf(coverage[0].clause)).trim();
    expect(prefix?.split(/(?<=\.)\s+/)).toEqual([
      expect.stringMatching(/^- (?:When|If) an applicable active Build record (?:exists|is available), (?:reload|re-read) it under \*\*Inputs and authority\*\* and (?:reconcile|resolve) conflicts\.$/i),
      expect.stringMatching(/^Classify nature, decision, and applicability; (?:resolve|address) target-affecting pending issues and justify non-applicability or no effect\.$/i),
      expect.stringMatching(/^(?:Excluded and informative material belongs in|Keep excluded and informative material in) `build\.md` or provenance, not (?:invented|new) Contract obligations\.$/i),
    ]);
    expect(review).toMatch(/(?:with no|without a) record.*skip coverage.*(?:not|retain|still).*validation.*review/i);
  });

  it('records atomic coverage and copies the Build source before final validation, independent review, and exact-digest promotion', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const coverage = instructions.indexOf('apply its **Coverage gate** to the complete latest record');
    const copy = instructions.indexOf('copy the exact active record bytes');
    expect(instructions).not.toContain('xirang record consume');
    expect(coverage).toBeGreaterThan(-1);
    expect(copy).toBeGreaterThan(coverage);
    expect(instructions).toContain('required pre-copy path check on both fresh and resumed Candidates');
    const finalValidation = instructions.indexOf('xirang candidate validate --details --json', copy);
    const review = instructions.indexOf('generic read-only subagent with a clean context');
    expect(finalValidation).toBeGreaterThan(copy);
    expect(finalValidation).toBeLessThan(review);
    expect(instructions).toContain('actual Formal comparison and diff, or the explicit unavailable reason');
    expect(instructions.indexOf('generic read-only subagent with a clean context')).toBeGreaterThan(copy);
    expect(instructions.indexOf('xirang candidate promote --digest')).toBeGreaterThan(copy);
    expect(instructions).toContain('Do not reuse a pre-copy digest');
    expect(instructions).toContain('record-source.md');
    expect(instructions).toContain('record-coverage.json');
    expect(instructions).toContain('records/compile.md');
    expect(instructions).not.toMatch(/framing/i);
  });

  it('compares the active source before requesting confirmation and again before invoking promotion', () => {
    const build = getBuildSkillTemplate();
    const review = workflowReference(build, 'build/review');
    const handoff = review.slice(review.indexOf('13. '), review.indexOf('## Output and handoff'));
    expect(handoff).toMatch(/^    - Before requesting digest confirmation, if the Candidate has Record provenance, read the filename from `record-coverage\.json`, resolve that active `\.xirang\/records\/<filename>` by exact name, and compare its exact bytes with Candidate `record-source\.md`\./m);
    const beforeConfirmation = handoff.indexOf('compare its exact bytes with Candidate `record-source.md`');
    expect(handoff).toMatch(/A missing, unreadable, or different source invalidates the review and any prior digest confirmation\. Do not request confirmation for that version\./);
    const receipt = handoff.indexOf('from `record-coverage.json`');
    expect(receipt).toBeGreaterThanOrEqual(0);
    expect(beforeConfirmation).toBeGreaterThan(receipt);
    expect(handoff.indexOf('Do not request confirmation for that version')).toBeGreaterThan(beforeConfirmation);
    expect(handoff.indexOf('restart at Step 11')).toBeGreaterThan(beforeConfirmation);
    const confirm = handoff.split('\n').filter(line => /ask the user to confirm/i.test(line));
    expect(confirm).toEqual([expect.stringMatching(/^    - Only after validation and the applicable source check pass, present [^.]+, and ask the user to confirm that exact digest\.$/)]);
    expect(handoff.indexOf(confirm[0])).toBeGreaterThan(beforeConfirmation);

    const promotion = workflowReference(build, 'build/promotion');
    const step = promotion.slice(promotion.indexOf('14. '), promotion.indexOf('15. '));
    expect(step).toMatch(/^    - If the Candidate has Record provenance, immediately before promotion .*?(?:read|take) the filename from (?:the Candidate's )?`record-coverage\.json`.*?active `\.xirang\/records\/<filename>`.*?(?:compare|check) (?:its|the) exact bytes (?:with|against) (?:the )?Candidate(?:'s)? `record-source\.md`\./m);
    expect(step).toMatch(/A missing, unreadable, or different source blocks promotion: the prior confirmation is no longer usable;/);
    const confirmed = step.indexOf('After the user confirms');
    const recheck = step.indexOf('If the Candidate has Record provenance, immediately before promotion');
    expect(confirmed).toBeGreaterThanOrEqual(0);
    expect(recheck).toBeGreaterThan(confirmed);
    expect(step.indexOf('prior confirmation is no longer usable')).toBeGreaterThan(recheck);
    const invoke = step.split('\n').filter(line => /`xirang candidate promote\b/i.test(line));
    expect(invoke).toEqual([expect.stringMatching(/^    - Only after validation and the applicable source check pass, run `xirang candidate promote --digest <reviewDigest>` with the exact confirmed digest\.$/)]);
    expect(step.indexOf(invoke[0])).toBeGreaterThan(recheck);
    expect(step.indexOf('xirang candidate promote --digest')).toBeGreaterThan(recheck);
  });

  it('requires fresh deterministic validation before digest confirmation and again before promotion', () => {
    const build = getBuildSkillTemplate();
    const review = workflowReference(build, 'build/review');
    const promotion = workflowReference(build, 'build/promotion');
    const handoff = review.slice(review.indexOf('13. '), review.indexOf('## Output and handoff'));
    const step = promotion.slice(promotion.indexOf('14. '), promotion.indexOf('15. '));
    for (const [text, start, action] of [
      [handoff, /^13\. After independent review passes, /, /ask the user to confirm that exact digest/],
      [step, /^14\. After the user confirms the exact independently reviewed digest, /, /xirang candidate promote --digest/],
    ] as const) {
      const fresh = text.match(/^(?:13|14)\. [^\n]+, (?:re-run|rerun|run again) `xirang candidate validate --json`\./i)?.[0];
      expect(fresh).toMatch(start);
      const drift = text.match(/^    - (?:When|If) the digest differs from the reviewed version or a Candidate edit is known, or when validation fails, .+$/m)?.[0];
      expect(drift).toMatch(/(?:fresh reviewer|fresh independent review).*(?:asking for confirmation|requesting confirmation)/i);
      expect(text.indexOf(drift!)).toBeGreaterThan(text.indexOf(fresh!));
      const actionAt = text.search(action);
      expect(actionAt).toBeGreaterThan(text.indexOf(drift!));
    }
    expect(handoff).toMatch(/Apply this gate even without a Record/i);
  });

  it('offers exactly one digest-confirmation action and one invocation across Build and shared guidance', () => {
    const surfaces = [...guidanceSurfaces(getBuildSkillTemplate()).values()];
    const clauses = surfaces.flatMap(surface => surface.split(/\n|(?<=\.)\s+/).map(clause => clause.trim()));
    const confirmationRequest = /\b(?:ask|request|seek|obtain|solicit|prompt|get)(?:s|ing)?\b[^.!?]*(?:\b(?:confirm\w*|approv\w*|authoriz\w*)\b[^.!?]*\bdigest\b|\bdigest\b[^.!?]*\b(?:confirm\w*|approv\w*|authoriz\w*)\b)/i;
    // A recovery or prohibition is not an alternative authorization.
    const requests = clauses.filter(clause => confirmationRequest.test(clause) &&
      !/^Do not request .+/.test(clause) && !/^[- ]*before requesting digest confirmation, if the Candidate has Record provenance/i.test(clause));
    expect(requests).toEqual([expect.stringMatching(/^- Only after validation and the applicable source check pass, .*ask the user to confirm that exact digest\.$/)]);
    const commands = surfaces.flatMap(surface => [...surface.matchAll(/\b(?:xirang\s+)?candidate\s+promote\b[^\n]*/gi)].map(match => match[0]));
    expect(commands).toEqual(['xirang candidate promote --digest <reviewDigest>` with the exact confirmed digest.']);
  });

  it('covers reviewer findings and Record drift with the same pre-edit authoring gate', () => {
    const build = getBuildSkillTemplate();
    const review = workflowReference(build, 'build/review');
    const gate = review.split('\n').find(line => line.startsWith('**Semantic correction gate.**'));
    expect(gate).toMatch(/If any review or recovery step requires changing Candidate semantics, return to authoring and read `\.xirang\/references\/build\/authoring\.md` before editing the Candidate\./);
    expect(gate).toMatch(/repeat the Modeling Decision Gate if needed/i);
    expect(review.indexOf(gate!)).toBeLessThan(review.indexOf('11. '));
    const reviewSteps = review.split(/(?=^1[123]\. )/m);
    expect(reviewSteps[1]).toMatch(/resolving a conflict or coverage rejection.*follow the Semantic correction gate/i);
    expect(reviewSteps[2]).toMatch(/review finding.*follow the Semantic correction gate/i);
    expect(reviewSteps[3]).toMatch(/restart at Step 11 under the Semantic correction gate/i);
    const promotion = workflowReference(build, 'build/promotion');
    expect(promotion).toMatch(/different source blocks promotion:.*return to `\.xirang\/references\/build\/review\.md` at Step 11 under its Semantic correction gate/i);
  });

  it('keeps scope and starting-point decisions with the user', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.name).toBe('xirang-build');
    expect(skill.instructions).toContain('exploration scope');
    expect(skill.instructions).toContain('xirang candidate init');
    expect(skill.instructions).toContain('source of truth');
    expect(skill.instructions).toContain('ask the user');
    expect(skill.instructions).not.toContain('evidence.yaml');
    expect(skill.instructions).not.toContain('domain-map');
    expect(skill.instructions).not.toContain('scan → map');
  });

  it('authors and reviews one four-partition Candidate', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).toContain('.xirang/candidate/{metamodel,elements,relationships,views}/');
    expect(skill.instructions).toContain('one Element has at most one Contract');
    expect(skill.instructions).toContain('`contract` field of its Element Kind');
    expect(skill.instructions).toContain('a unit absent from the Candidate is not retained');
    expect(skill.instructions).toContain('xirang candidate validate --json');
    expect(skill.instructions).toContain('reviewDigest');
    expect(skill.instructions).toContain('xirang candidate promote --digest');
    expect(skill.instructions).toContain('**Element Contract Semantics**');
    for (const retired of [
      'multiple Specs',
      'Spec ownership',
      '.xirang/architecture',
      '.xirang/specs',
      'LikeC4 tokens',
    ]) {
      expect(skill.instructions).not.toContain(retired);
    }
  });

  it('initializes the selected baseline before writing build provenance', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const initIndex = instructions.indexOf('xirang candidate init');
    const buildIndex = instructions.indexOf('write `.xirang/candidate/build.md`');

    expect(instructions).toContain('xirang candidate status --json');
    expect(initIndex).toBeGreaterThanOrEqual(0);
    expect(buildIndex).toBeGreaterThan(initIndex);
  });

  it('requires an explicit decision for an active Candidate', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;

    expect(instructions).toContain('current baseline and status');
    expect(instructions).toContain('continue the active Candidate');
    expect(instructions).toContain('authorize discarding it and initialize a replacement');
    expect(instructions).toContain('If the user chooses to continue, preserve the active Candidate and skip Candidate initialization');
    expect(instructions).toContain('Only initialize when no Candidate is active or the user explicitly authorizes replacement');
    expect(instructions).toContain('MUST NOT silently continue, discard, or replace');
  });

  it('runs the conditional Modeling Decision Gate before Candidate authoring', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const exploreIndex = instructions.indexOf('Explore the authorized scope');
    const gateIndex = instructions.indexOf('Modeling Decision Gate');
    const authorIndex = instructions.indexOf('Author the Candidate breadth-first');

    expect(exploreIndex).toBeGreaterThanOrEqual(0);
    expect(gateIndex).toBeGreaterThan(exploreIndex);
    expect(authorIndex).toBeGreaterThan(gateIndex);
    expect(instructions).toContain('authority conflicts → Element identity and boundaries → hierarchy → Metamodel → Contracts → Relationships → Authored Views');
    expect(instructions).toContain('one decision at a time');
    expect(instructions).toContain('exception provenance');
    expect(instructions).toContain('decision, evidence, and affected scope');
    expect(instructions).toContain('do not create a Section provenance matrix');
  });

  it('authors and independently reviews complete Definitions before Contracts', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const definitionIndex = instructions.indexOf('Element Definitions');
    const contractIndex = instructions.indexOf('Element Contracts', definitionIndex);

    expect(instructions).toContain('**Element Definition Semantics**');
    expect(definitionIndex).toBeGreaterThanOrEqual(0);
    expect(contractIndex).toBeGreaterThan(definitionIndex);
    expect(instructions).toContain('review each Definition independently before authoring its Contract');
    expect(instructions).toContain('concept boundary conflicts with its parent, children, or siblings');
  });

  it('authors the Candidate in breadth-first semantic layers', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;

    expect(instructions).toContain('Metamodel → Element Declarations, hierarchy, and Element Definitions → Element Contracts → Relationships → Authored Views');
    expect(instructions).toContain('Do not require full `candidate validate` for an intentionally incomplete intermediate layer');
    expect(instructions).toContain('recheck every dependent later layer');
  });

  it('requires a fresh clean-context semantic review after deterministic validation', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const validateIndex = instructions.indexOf('xirang candidate validate --json');
    const reviewIndex = instructions.indexOf('generic read-only subagent with a clean context');
    const presentIndex = instructions.indexOf('present the Project Root');

    expect(reviewIndex).toBeGreaterThan(validateIndex);
    expect(presentIndex).toBeGreaterThan(reviewIndex);
    expect(instructions).toContain('build.md, all four Candidate partitions');
    expect(instructions).toContain('Main-Agent completion claims are not evidence');
    expect(instructions).toContain('Only `BLOCKER` and `HIGH` findings fail');
    for (const field of [
      '"result": "PASS | FAIL"',
      '"findings": [',
      '"severity": "BLOCKER | HIGH"',
      '"identity": "element-or-entry-identity"',
      '"issue": "problem"',
      '"authorityEvidence": ["path:line"]',
      '"correction": "required correction"',
      '"coverage": {',
      '"metamodel": true',
      '"elements": true',
      '"relationships": true',
      '"views": true',
      '"build": true',
      '"authority": true',
    ]) {
      expect(instructions).toContain(field);
    }
    expect(instructions).toContain('Any Candidate modification invalidates the review');
    expect(instructions).toContain('another new clean-context subagent');
    expect(instructions).toContain('fail closed');
    expect(instructions).toContain('Do not substitute author self-review or use `xirang-reviewer`');
  });

  it('applies configured decomposition at authoring and semantic review gates', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;

    expect(instructions).toContain('xirang config project --select decomposition --json');
    expect(instructions).toContain('read the normalized `decomposition` path from its output');
    expect(instructions).toContain('Stop structural work if it is unavailable; do not substitute another method.');
    expect(instructions).toContain('Modeling Decision Gate');
    expect(instructions).toContain('before the first Candidate hierarchy write');
    expect(instructions).toContain('same sibling set');
  });

  it('checks all post-promotion conditions without retrying promotion', () => {
    const instructions = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion')).instructions;
    const promoteIndex = instructions.indexOf('xirang candidate promote --digest');
    const inactiveIndex = instructions.indexOf('`active === false`', promoteIndex);
    const partitionsIndex = instructions.indexOf('real directories', inactiveIndex);
    const validateIndex = instructions.indexOf('xirang arch validate --json', partitionsIndex);

    expect(inactiveIndex).toBeGreaterThan(promoteIndex);
    expect(partitionsIndex).toBeGreaterThan(inactiveIndex);
    expect(validateIndex).toBeGreaterThan(partitionsIndex);
    expect(instructions).toContain('Report warnings without failing');
    expect(instructions).toContain('MUST NOT retry promotion automatically');
    expect(instructions).not.toContain('preserve Git status');
  });
});

describe('xirang-build 2026-08-03 rebuild lessons', () => {
  it('selects the most specific project-defined Kind without encoding hierarchy policy', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).toContain('prefer the most specific existing Kind that accurately expresses the Element');
    expect(skill.instructions).toContain('add or refine a Kind through the Metamodel');
    expect(skill.instructions).toContain('Do not default to a generic Kind merely because it validates');
    expect(skill.instructions).toContain('Any Kind may appear at any depth');
    expect(skill.instructions).toContain('abstraction→refinement only');
  });

  it('does not put project-specific perspective decomposition into the shared fragment', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).not.toContain('semantic-objects');
    expect(skill.instructions).not.toContain('realization-process');
    expect(skill.instructions).not.toContain('collaboration-structure');
    expect(skill.instructions).not.toContain('decomposition viewpoint');
  });

  it('detects subagent availability and asks which model to use in the initial question round', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).toContain('Detect whether subagents are available');
    expect(skill.instructions).toContain('which model the subagent should use');
    expect(skill.instructions).toContain('semantic choices that need agent support, not mechanical copying');
  });

  it('requires agent-selected placement and subagent editing for non-verbatim recovery', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).toContain('which Element, which hierarchy level, which Contract Section');
    expect(skill.instructions).toContain('semantic choice that requires model understanding');
    expect(skill.instructions).toContain('Copying content verbatim MAY be done directly');
    expect(skill.instructions).toContain('MUST go through a subagent');
    expect(skill.instructions).toContain('never resurrect retired behavior');
  });

  it('requires review to check recovered content against recorded exclusions', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));

    expect(skill.instructions).toContain('recovered legacy/formal content matches current behavior');
    expect(skill.instructions).toContain('does not resurrect retired vocabulary or recorded exclusions');
  });

  it('routes from resumed promotion back to review for both source and digest changes', () => {
    const promotion = workflowReference(getBuildSkillTemplate(), 'build/promotion');
    const sentences = promotion.split(/(?<=\.)\s+/);
    for (const trigger of [/different source.*blocks promotion/i, /digest differs|candidate edit is known/i]) {
      const route = sentences.find(sentence => trigger.test(sentence));
      expect(route).toContain('.xirang/references/build/review.md');
    }
  });

  it('requires independent review and exact digest confirmation for user and Agent revisions', () => {
    const skill = withCommonGuidance(withPhaseGuidance(getBuildSkillTemplate(), 'build/authoring', 'build/review', 'build/promotion'));
    const promoteIndex = skill.instructions.indexOf('xirang candidate promote --digest');

    expect(promoteIndex).toBeGreaterThanOrEqual(0);
    expect(skill.instructions).toContain('Any Candidate edit, by the user or the Agent, invalidates the prior independent review and digest confirmation');
    expect(skill.instructions).toContain('When the digest differs from the reviewed version or a Candidate edit is known');
    expect(skill.instructions).toContain('repeat Step 12 with a fresh reviewer before asking for confirmation');
    expect(skill.instructions).not.toMatch(/may be promoted directly/i);
    expect(skill.instructions).toContain('multiple review rounds and re-validation as the expected flow');
  });
});
