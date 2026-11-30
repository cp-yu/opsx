import { phaseReferenceMentions, projectReferenceRoutes, workflowReference } from '../../helpers/common-guidance.js';
import { chmodSync, lstatSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { partialReviewFixture } from '../../helpers/partial-review-inputs.js';
import { markdownDecision } from '../../helpers/markdown-script.js';
import { runCLI } from '../../helpers/run-cli.js';
import { getCommonSkillTemplate } from '../../../src/core/templates/workflows/common.js';
import { describe, expect, it } from 'vitest';

import { getApplyChangeSkillTemplate } from '../../../src/core/templates/workflows/apply-change.js';
import { getXirangProposeSkillTemplate } from '../../../src/core/templates/workflows/propose.js';
import { getReviewerSubagentTemplate } from '../../../src/core/templates/workflows/reviewer.js';
import { assembleGuidance } from '../../../src/core/templates/guidance-source.js';
import { guidancePlaceholders } from '../../../src/core/templates/guidance-templates.js';
import { runTransforms } from '../../../src/core/templates/transforms/index.js';

const applyReference = (path: string) => {
  const reference = getApplyChangeSkillTemplate().referenceFiles?.find((file) => file.path === path);
  expect(reference).toBeDefined();
  return reference?.content ?? '';
};

describe('apply change workflow template', () => {
  it('routes pending Opt and Seal-only resumption to different references', () => {
    const skill = getApplyChangeSkillTemplate().instructions;
    const sentences = skill.split(/(?<=\.)\s+/);
    const opt = sentences.find(sentence => /Opt disposition.*(?:pending|remains)/i.test(sentence) && sentence.includes('Step 4'));
    expect(opt).toMatch(/^(?:If|When) (?:either )?Opt disposition or cumulative verification (?:remains pending|is (?:still )?pending), read `\.xirang\/references\/quality\/optimization\.md` for Step 4\.$/i);
    const seal = sentences.find(sentence => /(?:only Seal remains|Seal is the only)/i.test(sentence));
    expect(seal).toContain('.xirang/references/quality/seal.md');
    expect(seal).not.toContain('quality/optimization.md');
  });

  it('keeps the Seal-only path independent of Review and Opt guidance', () => {
    const seal = workflowReference(getApplyChangeSkillTemplate(), 'quality/seal');
    const routes = seal.split('\n').flatMap(line => projectReferenceRoutes(line).map(route => [route, line]));
    expect(routes.map(([route]) => route)).toEqual([
      '.xirang/references/quality/review-findings.md', '.xirang/references/quality/wording-clarification.md',
    ]);
    expect(routes[0][1]).toMatch(/^(?:If|When) .*\bfindings or rulings\b.*\b(?:not established|remain unknown)\b.*\bQUESTION remains unresolved\b.*\bQUESTION gate\b/i);
    expect(routes[0][1]).toMatch(/\b(?:findings and rulings are established|findings and rulings are known)\b.*\bnone remains unresolved\b.*\bwithout (?:loading|reading) that reference\b/i);
    expect(routes[1][1]).toMatch(/^(?:When|If) sealing a wording clarification with no retained Opt changes, /);
    expect(seal).not.toMatch(/\bquality\/(?:review|optimization)\.md\b/i);
  });

  it('routes valid partial QUESTION opinions to the findings gate even when PASS', () => {
    const partial = workflowReference(getApplyChangeSkillTemplate(), 'apply/partial-review');
    const route = partial.split('\n').find(line => line.includes('.xirang/references/quality/review-findings.md'));
    expect(route).toMatch(/\bQUESTION\b.*\bPASS\b/);
  });

  it('does not project retired scope instructions into Apply or Reviewer', () => {
    const apply = getApplyChangeSkillTemplate();
    const surfaces = [apply.instructions, ...apply.referenceFiles!.map(file => file.content), getReviewerSubagentTemplate().prompt];

    for (const surface of surfaces) {
      expect(surface).not.toContain('Exclude only cases the Contract or the user excludes');
      expect(surface).not.toContain('the evidence or exclusion reason for each case');
      expect(surface).not.toContain('its evidence or exclusions have been shown');
      expect(surface).not.toContain('named design decision or named Sections');
    }
  });

  it('keeps the generated apply reference set complete', () => {
    const references = getApplyChangeSkillTemplate().referenceFiles ?? [];
    expect(references).toHaveLength(14);
    for (const reference of references) {
      expect(reference.content.length).toBeGreaterThan(0);
    }
  });

  it('fails closed before implementation on missing authorization, incomplete Change or stale coverage', () => {
    const preparation = getApplyChangeSkillTemplate().instructions;
    expect(preparation).toContain('require an explicit request to start or resume implementation');
    expect(preparation).toContain('Stop when the status is `blocked`');
    expect(preparation).toContain('If a decision affecting the target remains unresolved, stop before implementation');
    expect(preparation).toContain('Do not start or resume only the ready part of the Change');
    expect(preparation).toContain('On every entry, including resumption');
    expect(preparation).toContain('Missing or stale coverage: stop before implementation and return to Propose');
    expect(preparation).toContain('Relevant model drift: stop and resolve the design with the user first');
    expect(preparation).toContain('`.xirang/references/apply/design-revision.md`');
    expect(preparation).not.toContain('--no-records');
  });

  it('includes active bound Records in Worktree transfer even when Git does not list them', () => {
    const handoff = applyReference('references/apply/isolation-worktree.md');
    expect(handoff).toContain('include `.xirang/records/<filename>` for every bound Record');
    expect(handoff).toContain('even when tracked and unchanged or ignored');
    expect(handoff).toContain('compare the exact bound filenames and each coverage/drift result');
    const stopOnMismatch = 'Stop on any mismatch, missing/stale coverage, relevant drift, or validation failure, before source cleanup or implementation.';
    expect(handoff).toContain(stopOnMismatch);
    expect(handoff.indexOf(stopOnMismatch)).toBeGreaterThan(handoff.indexOf('compare the exact bound filenames'));
    expect(handoff.indexOf(stopOnMismatch)).toBeLessThan(handoff.indexOf('before any cleanup'));
    const checkpoint = 'commit the transferred Record path changes';
    expect(handoff).toContain(checkpoint);
    expect(handoff).toContain('include obsolete tracked paths as deletions');
    expect(handoff).toMatch(/from the source index \(`git show :<path>`\) when the index has the entry, otherwise from `baseCommit`/);
    expect(handoff).toContain('`git restore --source=<baseCommit> --staged --worktree -- <path>`');
    expect(handoff).toContain('For an index-only addition this removes both the staged entry and the working file');
    expect(handoff).toMatch(/classify it in the source working tree with `git check-ignore`/);
    expect(handoff).toContain('Leave source-ignored untracked Records out of the checkpoint even if the destination would let you stage them');
    expect(handoff.indexOf(checkpoint)).toBeGreaterThan(handoff.indexOf(stopOnMismatch));
    expect(handoff.indexOf(checkpoint)).toBeLessThan(handoff.indexOf('before any cleanup'));
    expect(handoff).toContain('Keep the original `baseCommit` unchanged');
    expect(handoff).toContain('verify the staged and committed Record blobs against the verified source bytes');
    expect(handoff).toContain('check the bytes a fresh checkout would materialize');
    expect(handoff).toContain('rerun the Worktree status check against the verified bound Record set');
  });

  it('checks tracked Record bytes even if Git reports no staged diff', () => {
    const handoff = applyReference('references/apply/isolation-worktree.md');
    expect(handoff).toContain('including a tracked Record with no staged diff');
    expect(handoff).toContain('use the actual checkpoint commit, or existing HEAD if no commit is needed');
    expect(handoff).toContain('use the intended staged tree (`git write-tree`)');
    expect(handoff).toContain('`git checkout-index -- <Record-paths>`');
    expect(handoff).toContain('Do not use live working-tree attributes or the real index');
    expect(handoff).toContain('The byte and status checks are required even when no commit is needed');
  });

  it('queries the Semantic Model by identity before implementation', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;
    expect(instructions).toContain('xirang arch impact <identity> --depth 2 --json');
    expect(instructions).toContain('xirang arch query <selected-identities...> --contract --json');
    expect(instructions).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
    expect(instructions).not.toContain('elementId');
    expect(instructions).not.toContain('owned Specs');
  });

  it('routes recovery through impact discovery before batch semantic reads', () => {
    const preparation = getApplyChangeSkillTemplate().instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;
    const impactIndex = preparation.indexOf('xirang arch impact <identity> --depth <n> --json');
    const queryIndex = preparation.indexOf('xirang arch query <identity> --json');

    expect(impactIndex).toBeGreaterThan(-1);
    expect(queryIndex).toBeGreaterThan(impactIndex);
  });

  it('keeps the Xirang philosophy in the skill surface', () => {
    expect(getApplyChangeSkillTemplate().instructions).toContain('xirang-common');
  });

  it('uses definition-first authoring without code-map navigation', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;
    const preparation = getApplyChangeSkillTemplate().instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;
    expect(instructions).toContain('reading Definition before Guidance and Template');
    expect(instructions).toContain('Do not copy guidance, configuration or reasoning');
    expect(preparation).toContain('xirang arch query');
    expect(preparation).toContain('.xirang/model/{metamodel,elements,relationships,views}/');
    expect(preparation).toContain('Xirang Semantic Model');
    expect(preparation).toContain('CodeGraph');
    expect(preparation).toContain('ACE');
    expect(preparation).not.toContain('project.xirang.code-map.yaml');
  });

  it('keeps one reference file per apply workflow step and one per isolation method', () => {
    const template = getApplyChangeSkillTemplate();

    expect(template.referenceFiles?.map((file) => file.path)).toEqual([
      'references/apply/isolation-branch.md',
      'references/apply/isolation-worktree.md',
      'references/apply/isolation-current-branch.md',
      'references/apply/design-revision.md',
      'references/apply/partial-review.md',
      'references/apply/output.md',
      'references/quality/review.md',
      'references/quality/review-findings.md',
      'references/quality/optimization.md',
      'references/quality/optimization-failure.md',
      'references/quality/wording-clarification.md',
      'references/quality/seal.md',
      'references/quality/cli.md',
      'references/quality/recovery.md',
    ]);

    for (const reference of template.referenceFiles?.filter((file) => !file.path.includes('apply-step-2-')) ?? []) {
      const sharedPath = `.xirang/${reference.path}`;

      expect([template.instructions, ...template.referenceFiles!.map(file => file.content)].join('\n')).toContain(sharedPath);
    }
  });

  it('delegates Review dimensions and records one consolidated v5 opinion', () => {
    const review = applyReference('references/quality/review.md');

    expect(review).toContain('run the required tests, then commit the implementation');
    expect(review).toContain('non-conflicting quality dimensions');
    expect(review).toContain('Do not pass reviewId, scope, changeDir or a target commit');
    expect(review).toContain('Pi Reviewers run in the background');
    expect(review).toContain('A mismatched opinion is invalid even if all opinions agree with each other.');
    expect(review).toContain('Do not combine opinions from different commits.');
    expect(review).toContain('Record PASS only if all dimensions passed; otherwise record FAIL.');
    expect(review).toContain('reviewKind: full-change');
    expect(review).toContain('incremental');
    expect(review).toContain('supplemental');
    expect(review).not.toContain('--begin');
    const recovery = applyReference('references/quality/recovery.md');
    expect(recovery).toContain('a new full-change Review');
    expect(recovery).toContain('quality/review.md');
  });

  it('routes wording recovery using one authoritative next-action table', () => {
    const reference = applyReference('references/quality/wording-clarification.md');
    const { children } = unified().use(remarkParse).use(remarkGfm).parse(reference);
    const start = children.findIndex(node => node.type === 'heading' &&
      node.children.some(inline => inline.type === 'inlineCode' && inline.value === 'wording-clarification'));
    const end = children.findIndex((node, index) => index > start && node.type === 'heading');
    expect(start).toBeGreaterThanOrEqual(0);
    const tables = children.slice(start + 1, end < 0 ? undefined : end).filter(node => node.type === 'table');
    expect(tables).toHaveLength(1);
    const [table] = tables;
    const [header, ...rows] = table.children.map(row => row.children.map(cell => cell.children.map(inline =>
      'value' in inline ? inline.value : '').join('').trim()));
    const inputs = ['stage', 'commitmentsChanged', 'verifiedForIntendedState', 'effectiveClarification', 'optRecorded'];
    expect(header).toHaveLength(inputs.length + 1);
    expect(header).toEqual(expect.arrayContaining(inputs));
    const columns = inputs.map(input => header.indexOf(input));
    const actionColumn = header.findIndex(column => !inputs.includes(column));

    const route = (stage: 'opt' | 'seal', changed: boolean, verified: boolean, recorded: boolean, opt: boolean) => {
      const facts = [stage, changed, verified, recorded, opt].map(String);
      const applicable = rows.filter(row => facts.every((fact, i) => row[columns[i]] === '*' || row[columns[i]] === fact));
      expect(applicable, JSON.stringify(facts)).toHaveLength(1);
      return applicable[0][actionColumn];
    };
    expect(route('opt', false, true, false, false)).toBe('record-clarification(A,B)');
    expect(route('opt', false, true, true, false)).toBe('opt(mode=inspection, baseCommit=B)');
    expect(route('opt', false, true, true, true)).toBe('resume-existing-opt');
    expect(route('seal', false, true, true, false)).toBe('return-to-step-4');
    expect(route('seal', false, true, true, true)).toBe('seal(B)');
    for (const stage of ['opt', 'seal'] as const) {
      expect(route(stage, false, false, false, false)).toBe('verify(B)');
      expect(route(stage, false, false, true, stage === 'seal')).toBe('verify(B)');
      expect(route(stage, true, true, true, stage === 'seal')).toBe('full-change-review(B)');
      expect(route(stage, false, true, false, true)).toBe('full-change-review(B)');
    }
  });

  it('requires independent discovery and cumulative post-Opt Review before Seal', () => {
    const opt = applyReference('references/quality/optimization.md');
    expect(opt).toContain('mode=inspection');
    expect(opt).toContain('Before Seal, obtain independent Review for all retained changes not yet reviewed');
    expect(opt).not.toContain('decides whether to run Opt');
    expect(opt).not.toContain('whether incremental independent Review is needed');
    const seal = applyReference('references/quality/seal.md');
    expect(seal).toContain('recordedRevision');
    expect(seal).toContain('Git descendant');
  });

  it('routes isolation without loading mutually exclusive method references', () => {
    const apply = getApplyChangeSkillTemplate();
    const instructions = apply.instructions;
    const preparation = instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;

    expect(instructions).toContain('Step 2: Isolation router');
    expect(preparation).toContain('At Step 2, read exactly one');
    const routes = instructions.split('\n').flatMap(line => {
      const paths = projectReferenceRoutes(line).filter(path => path.startsWith('.xirang/references/apply/isolation-'));
      return paths.map(path => [line.match(/^\s*-\s*([^:]+):/)?.[1], path]);
    });
    expect(routes).toEqual([
      ['branch', '.xirang/references/apply/isolation-branch.md'],
      ['worktree', '.xirang/references/apply/isolation-worktree.md'],
      ['none/current branch', '.xirang/references/apply/isolation-current-branch.md'],
    ]);
    for (const method of ['branch', 'worktree', 'current-branch']) {
      expect(phaseReferenceMentions(apply, `apply/isolation-${method}`)).toEqual([{
        source: 'stage skill', clause: expect.any(String),
      }]);
    }
    expect(preparation).toContain('MUST NOT read the other two');
    expect(preparation).toContain('Do not read the selected reference during Preparation');
  });

  it('projects shared guarantee guidance and coverage criteria to their consumers only', () => {
    const guaranteeCheck = assembleGuidance(guidancePlaceholders['contract-behavior-guidance'](), guidancePlaceholders);
    const criterion = guidancePlaceholders['open-ended-coverage']().body;
    expect(guaranteeCheck.trim()).not.toBe('');
    expect(criterion.trim()).not.toBe('');
    expect(guaranteeCheck).toContain(criterion);

    const apply = getApplyChangeSkillTemplate().instructions;
    const reviewer = getReviewerSubagentTemplate().prompt;
    const propose = getXirangProposeSkillTemplate().instructions;
    const common = getCommonSkillTemplate().instructions;
    expect(apply).toContain(guaranteeCheck);
    expect(reviewer).toContain(guaranteeCheck);
    expect(propose).not.toContain(guaranteeCheck);
    expect(common).not.toContain(guaranteeCheck);
    for (const surface of [apply, reviewer, propose]) {
      expect(surface.split(criterion)).toHaveLength(2);
    }
    expect(common).not.toContain(criterion);
  });

  it('omits the retired correction instruction from Apply and its references', () => {
    const apply = getApplyChangeSkillTemplate();
    const surfaces = [apply.instructions, ...apply.referenceFiles!.map(file => file.content)];
    for (const surface of surfaces) {
      expect(surface.toLowerCase()).not.toContain('identify other affected paths');
    }
  });

  it('keeps partial opinions advisory', () => {
    const review = applyReference('references/apply/partial-review.md');

    expect(review).toContain('reviewKind=partial');
    expect(review).toContain('Never record a partial opinion in Quality.');
  });

  it('does not allow matching omissions of required partial review inputs', () => {
    const review = applyReference('references/apply/partial-review.md');
    const { cwd, git, capture, decide, changeDir, initialize, cleanup } = partialReviewFixture(review);
    try {
      initialize();
      for (const name of ['.apply-isolation.json', 'proposal.md', 'design.md', 'tasks.md']) {
        const path = join(cwd, changeDir, name);
        rmSync(path);
        git('add', '-A');
        git('commit', '-qm', `without ${name}`);
        const commit = git('rev-parse', 'HEAD').toString().trim();
        expect(decide(commit, capture()), name).toBe('defer');
        if (name === 'tasks.md') expect(decide(commit, capture(false))).toBe('launch');
        writeFileSync(path, 'reviewed');
      }
    } finally {
      cleanup();
    }
  });

  it('defers when a required input is a committed symlink checked out as an ordinary file', () => {
    const review = applyReference('references/apply/partial-review.md');
    const { cwd, git, capture, decide, changeDir, initialize, cleanup } = partialReviewFixture(review, { materializeSymlinks: false });
    try {
      initialize();
      const design = `${changeDir}/design.md`;
      const linkTarget = 'proposal.md';
      writeFileSync(join(cwd, design), linkTarget);
      git('add', '.');
      git('commit', '-qm', 'required design is a normal file');
      const ordinary = git('rev-parse', 'HEAD').toString().trim();
      expect(decide(ordinary, capture())).toBe('launch');

      const blob = git('hash-object', '-w', '--', design).toString().trim();
      git('update-index', '--cacheinfo', `120000,${blob},${design}`);
      git('commit', '-qm', 'required design is a Git symlink');
      git('checkout-index', '--force', '--', design);
      const linked = git('rev-parse', 'HEAD').toString().trim();
      expect(git('ls-tree', linked, '--', design).toString()).toMatch(/^120000 blob /);
      expect(decide(linked, capture(), checkout => {
        const materialized = join(checkout, design);
        expect(lstatSync(materialized).isFile()).toBe(true);
        expect(readFileSync(materialized, 'utf8')).toBe(linkTarget);
      })).toBe('defer');
    } finally {
      cleanup();
    }
  });

  it('allows partial review only when the selected commit reproduces the group inputs', () => {
    const review = applyReference('references/apply/partial-review.md');
    const { cwd, git, capture, checkout, dispatch, decide, files, changeDir, evidencePaths, initialize, cleanup } = partialReviewFixture(review);
    try {
      initialize();
      git('add', '.');
      git('commit', '-qm', 'selected group');
      const selected = git('rev-parse', 'HEAD').toString().trim();
      const firstCheck = capture();
      expect(decide(selected, firstCheck)).toBe('launch');
      expect(decide(selected, undefined)).toBe('defer');
      for (const name of files) {
        writeFileSync(join(cwd, name), 'changed');
        expect(decide(selected, capture()), name).toBe('recheck-or-defer');
        if (name.endsWith('/tasks.md')) expect(decide(selected, capture(false))).toBe('launch');
        writeFileSync(join(cwd, name), 'reviewed');
      }
      const added = join(cwd, changeDir, 'elements', 'untracked.md');
      writeFileSync(added, 'new delta entry');
      expect(decide(selected, capture())).toBe('recheck-or-defer');
      rmSync(added);
      const design = `${changeDir}/design.md`;
      rmSync(join(cwd, design));
      expect(decide(selected, capture())).toBe('recheck-or-defer');
      writeFileSync(join(cwd, design), 'revised design');
      const revisedCheck = capture();
      git('add', '--', design);
      expect(git('show', `:${design}`).toString()).toBe('revised design');
      expect(decide(selected, revisedCheck), 'design staged after selection').toBe('recheck-or-defer');
      git('commit', '-qm', 'revised group');
      expect(decide(selected, revisedCheck), 'HEAD advanced after selection').toBe('recheck-or-defer');
      const revised = git('rev-parse', 'HEAD').toString().trim();
      expect(decide(revised, firstCheck), 'new content committed after the original check').toBe('recheck-or-defer');
      expect(decide(revised, revisedCheck)).toBe('launch');
      const staleCheckout = checkout(selected);
      const emptyHistory = (dir: string) => ({ cwd: dir, exitCode: 0, output: { record: { reviews: [] } } });
      expect(dispatch(revised, revisedCheck, staleCheckout, emptyHistory).action).toBe('defer');
      expect(dispatch('missing-commit', revisedCheck, staleCheckout, emptyHistory).action).toBe('defer');
      writeFileSync(join(staleCheckout, design), 'revised design');
      expect(dispatch(selected, revisedCheck, staleCheckout, emptyHistory).action).toBe('recheck-or-defer');
      if (process.platform !== 'win32') {
        chmodSync(join(cwd, evidencePaths[0]), 0o755);
        expect(decide(revised, capture()), 'checked executable, committed non-executable').toBe('recheck-or-defer');
      }
      if (process.platform !== 'win32') {
        const prepared = checkout(revised);
        git('config', 'core.filemode', 'false');
        chmodSync(join(prepared, evidencePaths[0]), 0o755);
        expect(git('-C', prepared, 'status', '--porcelain', '--', evidencePaths[0]).length).toBe(0);
        expect(git('ls-tree', revised, '--', evidencePaths[0]).toString()).toMatch(/^100644 /);
        expect(dispatch(revised, capture(), prepared, emptyHistory).action, 'matching executable modes hidden by core.filemode').toBe('recheck-or-defer');
        for (const dir of [cwd, prepared]) chmodSync(join(dir, evidencePaths[0]), 0o644);
        expect(dispatch(revised, capture(), prepared, emptyHistory).action).toBe('launch');
      }
      git('update-index', '--chmod=+x', '--', ...evidencePaths);
      git('commit', '-qm', 'change only the executable bit');
      const executableCommit = git('rev-parse', 'HEAD').toString().trim();
      expect(decide(executableCommit, revisedCheck)).toBe('recheck-or-defer');
      if (process.platform !== 'win32') chmodSync(join(cwd, evidencePaths[0]), 0o755);
      expect(decide(executableCommit, capture()), 'committed executable matches both snapshots').toBe('launch');
    } finally {
      cleanup();
    }
  }, 30_000);

  it('compares checked-out bytes, symlink targets and gitlink commits used by the group', async () => {
    const review = applyReference('references/apply/partial-review.md');
    const { cwd, git, capture, checkout, dispatch, decide, changeDir, evidencePaths, initialize, cleanup } = partialReviewFixture(review);
    try {
      initialize();
      const design = `${changeDir}/design.md`;
      writeFileSync(join(cwd, '.gitattributes'), 'design.md text eol=crlf\n');
      writeFileSync(join(cwd, design), 'checked\n');
      const submodule = 'dependency';
      const origin = join(dirname(cwd), 'dependency-source');
      const sub = (...args: string[]) => git('-C', origin, ...args);
      git('init', '-q', origin);
      sub('config', 'user.name', 'fixture');
      sub('config', 'user.email', 'fixture@example.invalid');
      sub('config', 'commit.gpgSign', 'false');
      writeFileSync(join(origin, 'entry.txt'), 'dependency input');
      sub('add', '.');
      sub('commit', '-qm', 'first dependency');
      git('-c', 'protocol.file.allow=always', 'submodule', 'add', '--quiet', origin, submodule);
      const initializeDependency = (checkout: string) => {
        git('-C', checkout, '-c', 'protocol.file.allow=always', 'submodule', 'update', '--init', '--', submodule);
        expect(readFileSync(join(checkout, submodule, 'entry.txt'), 'utf8')).toBe('dependency input');
      };
      if (process.platform !== 'win32') {
        for (const target of ['a', 'b']) writeFileSync(join(cwd, target), 'same bytes');
        symlinkSync('a', join(cwd, 'middle'));
        symlinkSync('a', join(cwd, 'extra'));
        symlinkSync('middle', join(cwd, 'entry'));
        evidencePaths.push('entry');
      }
      git('add', '.');
      git('commit', '-qm', 'review inputs');
      const selected = git('rev-parse', 'HEAD').toString().trim();
      expect(git('show', `${selected}:${design}`).toString()).toBe('checked\n');
      writeFileSync(join(cwd, '.gitattributes'), 'design.md -text\n');
      expect(decide(selected, capture()), 'LF group input, CRLF review checkout').toBe('recheck-or-defer');
      writeFileSync(join(cwd, design), 'checked\r\n');
      expect(decide(selected, capture()), 'matching checkout bytes').toBe('launch');
      if (process.platform !== 'win32') {
        writeFileSync(join(cwd, 'a'), 'local bytes');
        expect(readFileSync(join(cwd, 'entry'), 'utf8')).toBe('local bytes');
        expect(decide(selected, capture()), 'same link text, different bytes read through the link').toBe('recheck-or-defer');
        writeFileSync(join(cwd, 'a'), 'same bytes');
        expect(decide(selected, capture())).toBe('launch');
        rmSync(join(cwd, 'entry'));
        symlinkSync('b', join(cwd, 'entry'));
        expect(decide(selected, capture()), 'different link target with identical target bytes').toBe('recheck-or-defer');
        rmSync(join(cwd, 'entry'));
        symlinkSync('middle', join(cwd, 'entry'));
        rmSync(join(cwd, 'middle'));
        symlinkSync('extra', join(cwd, 'middle'));
        expect(readFileSync(join(cwd, 'entry'), 'utf8')).toBe('same bytes');
        expect(decide(selected, capture()), 'same entry and final file, different intermediate link').toBe('recheck-or-defer');
        rmSync(join(cwd, 'middle'));
        symlinkSync('a', join(cwd, 'middle'));
      }
      const empty = 'empty-input';
      mkdirSync(join(cwd, empty));
      evidencePaths.push(empty);
      expect(decide(selected, capture()), 'empty directory absent from review checkout').toBe('recheck-or-defer');
      evidencePaths.pop();
      expect(readFileSync(join(cwd, submodule, 'entry.txt'), 'utf8')).toBe('dependency input');
      evidencePaths.push(`${submodule}/entry.txt`);
      const checked = capture();
      const prepared = checkout(selected);
      const unprepared = checkout(selected);
      initializeDependency(prepared);
      const statusArgs = ['quality', 'status', 'example', '--history', '--json'];
      const histories = new Map();
      for (const dir of [cwd, prepared, unprepared]) {
        const result = await runCLI(statusArgs, { cwd: dir });
        expect(result.exitCode, result.stderr).toBe(0);
        histories.set(dir, { cwd: dir, exitCode: result.exitCode, output: JSON.parse(result.stdout) });
      }
      const actualHistory = (dir: string, args: string[]) => {
        expect(args).toEqual(statusArgs);
        return histories.get(dir);
      };
      expect(dispatch(selected, checked, unprepared, actualHistory)).toEqual({ action: 'recheck-or-defer', removeCheckout: unprepared });
      const launch = dispatch(selected, checked, prepared, actualHistory);
      expect(launch).toEqual({ action: 'launch', cwd: prepared, projectRoot: prepared });
      expect(readFileSync(join(launch.cwd, submodule, 'entry.txt'), 'utf8')).toBe('dependency input');
      const innerFile = `${submodule}/entry.txt`;
      for (const dir of [cwd, prepared]) writeFileSync(join(dir, innerFile), 'local setup');
      expect(git('-C', prepared, 'status', '--porcelain', '--', innerFile).length).toBe(0);
      expect(git('-C', join(prepared, submodule), 'show', 'HEAD:entry.txt').toString()).toBe('dependency input');
      expect(dispatch(selected, capture(), prepared, actualHistory).action, 'same uncommitted submodule bytes in both checkouts').toBe('recheck-or-defer');
      for (const dir of [cwd, prepared]) git('-C', join(dir, submodule), 'restore', '--', 'entry.txt');
      expect(dispatch(selected, capture(), prepared, actualHistory).action).toBe('launch');
      evidencePaths.pop();
      evidencePaths.push(submodule);
      expect(decide(selected, capture()), 'submodule directory without its checked contents').toBe('defer');
      expect(decide(selected, capture(), initializeDependency)).toBe('launch');
      sub('commit', '--allow-empty', '-qm', 'second dependency');
      git('-C', submodule, 'fetch', '--quiet', 'origin');
      git('-C', submodule, 'checkout', '--quiet', '--detach', 'FETCH_HEAD');
      expect(decide(selected, capture(), initializeDependency), 'gitlink advanced without changing its files').toBe('recheck-or-defer');
      git('-C', join(prepared, submodule), 'fetch', '--quiet', 'origin');
      git('-C', join(prepared, submodule), 'checkout', '--quiet', '--detach', 'FETCH_HEAD');
      evidencePaths.pop();
      evidencePaths.push(innerFile);
      expect(dispatch(selected, capture(), prepared, actualHistory).action, 'same file at the same unpinned submodule revision').toBe('recheck-or-defer');
      git('add', '--', submodule);
      git('commit', '-qm', 'review updated dependency');
      expect(decide(git('rev-parse', 'HEAD').toString().trim(), capture(), initializeDependency)).toBe('launch');
    } finally {
      cleanup();
    }
  }, 30_000);

  it('dispatches only while the checkout stays detached at the selected commit', () => {
    const { git, capture, checkout, dispatch, initialize, cleanup } = partialReviewFixture(applyReference('references/apply/partial-review.md'));
    try {
      initialize();
      git('add', '.');
      git('commit', '-qm', 'selected group');
      const selected = git('rev-parse', 'HEAD').toString().trim();
      const snapshot = capture();
      const path = checkout(selected);
      const history = (dir: string) => ({ cwd: dir, exitCode: 0, output: { record: { reviews: [] } } });
      expect(dispatch(selected, snapshot, path, history)).toEqual({ action: 'launch', cwd: path, projectRoot: path });
      const racy = checkout(selected);
      const deferRace = { action: 'recheck-or-defer', removeCheckout: racy };
      expect(dispatch(selected, snapshot, racy, history, () => {
        git('-C', racy, 'commit', '--allow-empty', '-qm', 'move HEAD during input read');
      })).toEqual(deferRace);
      expect(git('-C', racy, 'rev-parse', 'HEAD').toString().trim()).not.toBe(selected);
      expect(git('-C', racy, 'diff', '--name-only', selected, 'HEAD').length).toBe(0);
      git('-C', racy, 'switch', '--detach', selected);
      expect(dispatch(selected, snapshot, racy, history, () => {
        git('-C', racy, 'switch', '-c', 'attach-during-read');
      })).toEqual(deferRace);
      git('-C', path, 'switch', '-c', 'attached-review');
      expect(git('-C', path, 'rev-parse', 'HEAD').toString().trim()).toBe(selected);
      expect(dispatch(selected, snapshot, path, history).action).toBe('defer');
    } finally {
      cleanup();
    }
  });

  // The fixture requires a filesystem that accepts arbitrary POSIX filename bytes.
  it.skipIf(process.platform !== 'linux')('defers when a selected input name cannot be represented losslessly', () => {
    const { cwd, git, capture, decide, changeDir, initialize, cleanup } = partialReviewFixture(applyReference('references/apply/partial-review.md'));
    try {
      initialize();
      const file = Buffer.concat([Buffer.from(join(cwd, changeDir, 'elements', 'raw-')), Buffer.from([0xff])]);
      writeFileSync(file, 'committed');
      git('add', '.');
      git('commit', '-qm', 'byte filename');
      const selected = git('rev-parse', 'HEAD').toString().trim();
      writeFileSync(file, 'changed');
      expect(readFileSync(file, 'utf8')).toBe('changed');
      expect(() => capture()).toThrow('Cannot represent input name losslessly');
      expect(decide(selected, undefined)).toBe('defer');
    } finally {
      cleanup();
    }
  });

  it('materializes committed attributes independently of repository-local overrides', () => {
    const { cwd, git, capture, decide, evidencePaths, initialize, cleanup } = partialReviewFixture(applyReference('references/apply/partial-review.md'));
    try {
      initialize();
      const file = evidencePaths[0];
      writeFileSync(join(cwd, '.gitattributes'), `${file} text eol=lf\n`);
      writeFileSync(join(cwd, file), 'input\n');
      git('add', '.');
      git('commit', '-qm', 'LF input');
      const selected = git('rev-parse', 'HEAD').toString().trim();
      const override = join(cwd, '.git', 'info', 'attributes');
      mkdirSync(dirname(override), { recursive: true });
      writeFileSync(override, `${file} text eol=crlf\n`);
      const restore = () => {
        rmSync(join(cwd, file));
        git('restore', '--', file);
      };
      restore();
      expect(git('show', `${selected}:${file}`).toString()).toBe('input\n');
      expect(readFileSync(join(cwd, file), 'utf8')).toBe('input\r\n');
      expect(decide(selected, capture(), dir => expect(readFileSync(join(dir, file), 'utf8')).toBe('input\r\n'))).toBe('recheck-or-defer');
      rmSync(override);
      restore();
      expect(decide(selected, capture())).toBe('launch');
    } finally {
      cleanup();
    }
  });

  it('gates partial dispatch on matching formal opinions from both checkouts', () => {
    const review = applyReference('references/apply/partial-review.md');

    const decideDispatch = markdownDecision(review, 'partial-review-dispatch').runInNewContext();
    const implementationRoot = resolve('implementation');
    const detachedRoot = resolve('detached-review');
    const otherRoot = resolve('another-review');
    const read = (cwd: string, reviews: unknown[]) => ({ cwd, exitCode: 0, output: { record: { reviews } } });
    const implementation = read(implementationRoot, []);
    const detached = read(detachedRoot, []);
    const other = read(otherRoot, []);
    const launch = { action: 'launch', cwd: detachedRoot, projectRoot: detachedRoot };
    const defer = { action: 'defer', removeCheckout: detachedRoot };
    type ReadResult = { cwd: string; exitCode: number; output: unknown };
    const decide = (implementationRead: ReadResult, detachedRead: ReadResult, target = detachedRoot) => {
      const runXirang = (cwd: string, args: string[]) => {
        expect(args.filter(arg => !arg.startsWith('--'))).toEqual(['quality', 'status', 'example']);
        expect(args).toEqual(expect.arrayContaining(['--history', '--json']));
        if (cwd === implementationRoot) return implementationRead;
        if (cwd === target) return detachedRead;
        throw new Error(`Unexpected history checkout ${cwd}`);
      };
      const required = ['.apply-isolation.json', 'proposal.md', 'design.md'];
      const inputs = new Map(required.map(file => [file, { mode: '100644', content: 'reviewed' }]));
      return decideDispatch(implementationRoot, target, 'selected', { paths: required, required, inputs }, 'example', runXirang,
        (_dir: string, ...args: string[]) => args.includes('--verify') ? 'selected' : args.includes('--abbrev-ref') ? 'HEAD' : '',
        () => new Map(inputs), () => new Map(inputs), isDeepStrictEqual);
    };
    expect(decide(implementation, detached)).toEqual(launch);
    expect(decide(implementation, implementation)).toEqual(defer);
    expect(decide(detached, detached)).toEqual(defer);
    expect(decide(detached, implementation)).toEqual(defer);
    expect(decide(other, detached)).toEqual(defer);
    expect(decide(implementation, other)).toEqual(defer);
    expect(decide(implementation, implementation, implementationRoot)).toEqual({ action: 'defer', removeCheckout: null });

    const a = { commit: 'a', findings: ['first'] };
    const b = { commit: 'b', findings: ['second'] };
    const withHistories = (left: unknown[], right: unknown[]) => decide(read(implementationRoot, left), read(detachedRoot, right));
    expect(withHistories([a, b], structuredClone([a, b]))).toEqual(launch);
    expect(withHistories([], [a])).toEqual(defer);
    expect(withHistories([a], [])).toEqual(defer);
    expect(withHistories([a, b], [b, a])).toEqual(defer);
    expect(withHistories([a], [{ ...a, findings: [] }])).toEqual(defer);
    const failedImplementation = { ...implementation, exitCode: 1 };
    const failedDetached = { ...detached, exitCode: 1 };
    expect(decide(failedImplementation, detached)).toEqual(defer);
    expect(decide(implementation, failedDetached)).toEqual(defer);
    expect(decide(failedImplementation, failedDetached)).toEqual(defer);
    expect(decide({ ...implementation, output: null }, { ...detached, output: {} })).toEqual(defer);
  });

  it('routes Apply to the shared test quality reference', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;

    expect(instructions).toContain('testing/test-quality.md');
    expect(instructions).not.toContain('公共方法数量少于 5');
    expect(instructions).not.toContain('每个方法参数少于 4');
  });

  it('carries no Pre-flight step in the apply workflow', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;

    expect(instructions).not.toMatch(/Pre-flight|preflight/);
    expect(instructions).toContain('Step 1: Preparation');
    expect(instructions).toContain('Step 2: Isolation router');
    expect(instructions).toContain('Step 3: Review');
    expect(instructions).toContain('read `.xirang/references/quality/review.md`');
    expect(instructions).toContain('Step 4: Optimization');
    expect(instructions).toContain('Step 5: Seal');
    expect(instructions).toContain('Step 6: Output');
  });

  it('loads the Apply output reference only at the output step, after Seal', () => {
    const apply = getApplyChangeSkillTemplate();
    const output = expect.stringMatching(/^(?:\d+\. )?Step 6: Output\s*(?:—|–|-)\s*(?:read|load) `\.xirang\/references\/apply\/output\.md`\.$/i);
    expect(phaseReferenceMentions(apply, 'apply/output')).toEqual([{ source: 'stage skill', clause: output }]);
    const outline = apply.instructions.match(/^## Flow Outline\n([\s\S]*?)(?=^## )/m)?.[1]?.trim().split('\n') ?? [];
    const seal = outline.findIndex(line => /^\d+\. Step 5: Seal\b/.test(line));
    expect(seal).toBeGreaterThanOrEqual(0);
    expect(outline.slice(seal + 1)).toEqual([output]);
  });

  it('keeps Pi Reviewer scheduling in the Apply Review reference', () => {
    const review = applyReference('references/quality/review.md');

    expect(review).toContain('Pi Reviewers run in the background so environment extensions are available');
  });

  it('keeps flow details in step references instead of the skill outline', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;
    const preparation = getApplyChangeSkillTemplate().instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;

    expect(instructions).toContain('## Flow Outline');
    expect(instructions).toContain('Step 1: Preparation');
    expect(instructions).not.toContain('capabilities: []');
    expect(preparation).toContain('xirang arch impact <identity> --depth <n> --json');
    expect(preparation).toContain('xirang arch query <identity> --json');
    expect(preparation).toContain('--contract');
    expect(preparation).not.toMatch(/arch query[^\n]*(--relations|--depth)/);
    expect(preparation).toContain('one Element has at most one Contract');
  });

  it('does not carry obsolete generated subagent artifact warnings', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;

    expect(instructions).not.toContain('## Skill Delegation Protocol');
    expect(instructions).not.toContain('**Internal Subagents**');
    expect(instructions).not.toContain('generated `xirang-impact-sweeper`');
    expect(instructions).not.toContain('generated `xirang-reviewer`');
    expect(instructions).not.toContain('generated `xirang-optimizer`');
    expect(instructions).not.toContain('.claude/skills/xirang-reviewer/SKILL.md');
    expect(instructions).not.toContain('/skills/xirang-optimizer/SKILL.md');
  });

  it('keeps implementation discipline directly in the apply skill', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;
    const discipline = instructions
      .split('## Implementation Discipline\n\n')[1]
      .split('\n\nWhen the seal passes')[0];

    expect(instructions).toContain('## Implementation Discipline');
    expect(discipline).toContain('unfinished `## Required Corrections` `[code_fix]` and `[artifact_fix]` items before pending goals');
    expect(discipline).toContain('A goal is complete only after implementation and credible evidence for its verification direction');
    expect(discipline).toContain('Do not manufacture RED');
    expect(discipline).toContain('Non-runtime artifact changes require final-state evidence');
    expect(discipline).toContain('Update goal and Required Corrections checkboxes');
    expect(discipline).not.toContain('two consecutive identical normalized errors');
    expect(discipline).not.toContain('three failed fixes in one goal');
    expect(instructions).not.toContain('Ponytail');
    expect(instructions).not.toContain('Superpowers');
    expect(instructions).not.toContain('Pocock');
  });

  it('defines native git isolation and keeps dirty-state routing out of method references', () => {
    const preparation = getApplyChangeSkillTemplate().instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;
    const branch = applyReference('references/apply/isolation-branch.md');
    const worktree = applyReference('references/apply/isolation-worktree.md');
    const current = applyReference('references/apply/isolation-current-branch.md');

    expect(preparation).toContain('worktree isolation');
    expect(preparation).toContain('include in baseline');
    expect(preparation).toContain('or stop.');

    const branchCaptureIndex = branch.indexOf('Record the current branch as `originalBranch` and resolve the current `HEAD` SHA as `baseCommit` before switching');
    const branchDetectionIndex = branch.indexOf('git show-ref --verify --quiet');

    expect(branchCaptureIndex).toBeGreaterThan(-1);
    expect(branchDetectionIndex).toBeGreaterThan(branchCaptureIndex);
    expect(branch).toContain('explicit confirmation before `git switch <change-name>`');
    expect(branch).toContain('git switch -c');
    expect(branch).toContain('verify `git branch --show-current` equals `branchName`');
    expect(branch).toContain('dirty-state gate is resolved');
    expect(branch).not.toContain('worktree isolation');
    expect(branch).not.toContain('git worktree add');

    expect(worktree).toContain('git worktree add');
    expect(worktree).toContain('current `HEAD`');
    expect(worktree).toContain('changed file set');
    expect(worktree).not.toContain('task `Files`');
    expect(worktree).toContain('actual Git diff/status scope');
    expect(worktree).toContain('user-confirmed paths');
    expect(worktree).toContain('SHA-256');
    expect(worktree).toContain('`sourceState: "deleted"` and `sourceHash: null`');
    expect(worktree).toContain('For a path present in the source base or index, restore both the source index and working copy');
    expect(worktree).toContain('remove only the transferred untracked working file with matching bytes');
    expect(worktree).toContain('entire file');
    expect(worktree).toContain('split it manually');
    expect(worktree).not.toContain('using-git-worktrees');
    expect(worktree).not.toContain('git stash');

    expect(current).toContain('dirty-state gate is resolved');
    expect(current).not.toContain('worktree isolation');
    expect(current).not.toContain('git switch -c');
    expect(current).not.toContain('git worktree add');
  });

  it('validates and reuses isolation metadata before selecting a first-run method', () => {
    const preparation = getApplyChangeSkillTemplate().instructions + '\n' + getCommonSkillTemplate().referenceFiles!.find(file => file.path === 'references/model/context.md')!.content;
    const resumeIndex = preparation.indexOf('If `changeDir/.apply-isolation.json` exists');
    const initializeIndex = preparation.indexOf('Only when isolation metadata is absent');

    expect(resumeIndex).toBeGreaterThan(-1);
    expect(initializeIndex).toBeGreaterThan(resumeIndex);
    expect(preparation).toContain('Git resolves `baseCommit` to a commit');
    expect(preparation).toContain('current branch matches `branchName`');
    expect(preparation).toContain('current repository root matches `worktreePath`');
    expect(preparation).toContain('Reuse the entire record unchanged');
    expect(preparation).toContain('`optimizationBaselineCommit`');
    expect(preparation).toContain('skip Step 2');
    expect(preparation).toContain('Stop on invalid metadata or workspace mismatch');
    expect(preparation).toContain('do not replace it from current HEAD, branch, config, or a newly requested isolation method');
    expect(getApplyChangeSkillTemplate().instructions).toContain('skip this step when Preparation validated existing isolation');
    for (const method of ['branch', 'worktree', 'current-branch']) {
      expect(applyReference(`references/apply/isolation-${method}.md`)).toContain('isolation metadata is absent');
    }
  });

  it('persists separate navigation and immutable evidence baselines', () => {
    const isolationReferences = [
      applyReference('references/apply/isolation-branch.md'),
      applyReference('references/apply/isolation-worktree.md'),
      applyReference('references/apply/isolation-current-branch.md'),
    ].join('\n');

    expect(isolationReferences).toContain('originalBranch');
    expect(isolationReferences).toContain('baseCommit');
    expect(isolationReferences).toContain('immutable evidence baseline');
    expect(isolationReferences).toContain('git status --short');
  });

  it('uses canonical archive source reference for archive-ready handoff', () => {
    const instructions = getApplyChangeSkillTemplate().instructions;

    expect(instructions).toContain('Archive ready. Request Archive in natural language or run /xirang:archive <change-name> to complete the workflow.');
    expect(instructions).not.toContain('Archive ready. Run /xirang-archive');
  });

  it('allows archive-ready handoff to be adapted per tool', () => {
    const source = 'Archive ready. Request Archive in natural language or run /xirang:archive <change-name> to complete the workflow.';

    expect(runTransforms(source, { toolId: 'codex', workflowId: 'apply', artifactType: 'skill' })).toBe(
      'Archive ready. Request Archive in natural language or run $xirang-archive-change <change-name> to complete the workflow.'
    );
    expect(runTransforms(source, { toolId: 'claude', workflowId: 'apply', artifactType: 'skill' })).toBe(
      'Archive ready. Request Archive in natural language or run /xirang-archive-change <change-name> to complete the workflow.'
    );
    expect(runTransforms(source, { toolId: 'pi', workflowId: 'apply', artifactType: 'skill' })).toBe(
      'Archive ready. Request Archive in natural language or run /skill:xirang-archive-change <change-name> to complete the workflow.'
    );
    expect(runTransforms(source, { toolId: 'opencode', workflowId: 'apply', artifactType: 'skill' })).toBe(
      'Archive ready. Request Archive in natural language or run /xirang-archive <change-name> to complete the workflow.'
    );
  });
});
