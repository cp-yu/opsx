import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { compileChange } from '../../src/core/change-compiler.js';
import { minimalModel, writeProjectModel } from '../helpers/model-fixture.js';
import { Validator } from '../../src/core/validation/validator.js';
import {
  AcceptanceCaseSchema,
  SectionSchema,
} from '../../src/core/schemas/index.js';

describe('Validation Schemas', () => {
  describe('AcceptanceCaseSchema', () => {
    it('should validate a valid acceptanceCase', () => {
      const acceptanceCase = {
        rawText: 'Given a user is logged in\nWhen they click logout\nThen they are redirected to login page',
      };
      
      const result = AcceptanceCaseSchema.safeParse(acceptanceCase);
      expect(result.success).toBe(true);
    });

    it('should reject acceptanceCase with empty text', () => {
      const acceptanceCase = {
        rawText: '',
      };
      
      const result = AcceptanceCaseSchema.safeParse(acceptanceCase);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Acceptance Case text cannot be empty');
      }
    });
  });

  describe('SectionSchema', () => {
    it('should validate a valid section', () => {
      const section = {
        text: 'The system SHALL provide user authentication',
        acceptanceCases: [
          {
            rawText: 'Given a user with valid credentials\nWhen they submit the login form\nThen they are authenticated',
          },
        ],
      };
      
      const result = SectionSchema.safeParse(section);
      expect(result.success).toBe(true);
    });

    it('should reject section without SHALL or MUST', () => {
      const section = {
        text: 'The system provides user authentication',
        acceptanceCases: [
          {
            rawText: 'Given a user\nWhen they login\nThen authenticated',
          },
        ],
      };
      
      const result = SectionSchema.safeParse(section);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues[0].message).toBe('Section must contain SHALL or MUST keyword');
      }
    });

    it('should accept section without acceptanceCases', () => {
      const section = {
        text: 'The system SHALL provide user authentication',
        acceptanceCases: [],
      };
      
      const result = SectionSchema.safeParse(section);
      expect(result.success).toBe(true);
    });
  });

});

/** Section deltas live in the change's `elements/` partition. */
async function writeDeltaUnit(changeDir: string, body: string, identity = 'test-spec'): Promise<void> {
  const elements = path.join(changeDir, 'elements');
  await fs.mkdir(elements, { recursive: true });
  await fs.writeFile(
    path.join(elements, `${identity}.md`),
    `---\noperation: MODIFIED\nentity: element-declaration\nidentity: ${identity}\nkind: capability\nparent: root\ntitle: T\ndefinition: S\n---\n\n${body}`,
  );
}

describe('Validator', () => {
  const testDir = path.join(process.cwd(), 'test-validation-tmp');
  
  beforeEach(async () => {
    await fs.mkdir(testDir, { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  describe('validateChangeDeltaSpecs with metadata', () => {
    it('should validate section with metadata before SHALL/MUST text', async () => {
      const changeDir = path.join(testDir, 'test-change');

      const deltaSpec = `## ADDED Sections

### Section: Circuit Breaker State Management SHALL be implemented
**ID**: REQ-CB-001
**Priority**: P1 (High)

The system MUST implement a circuit breaker with three states.

#### Acceptance Case: Normal operation
**Given** the circuit breaker is in CLOSED state
**When** a request is made
**Then** the request is executed normally`;

      await writeDeltaUnit(changeDir, deltaSpec);

      const validator = new Validator(true);
      const report = await validator.validateChangeDeltaSpecs(changeDir);

      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
    });

    it('should validate section with SHALL in text but not in header', async () => {
      const changeDir = path.join(testDir, 'test-change-2');

      const deltaSpec = `## ADDED Sections

### Section: Error Handling
**ID**: REQ-ERR-001
**Priority**: P2

The system SHALL handle all errors gracefully.

#### Acceptance Case: Error occurs
**Given** an error condition
**When** an error occurs
**Then** the error is logged and user is notified`;

      await writeDeltaUnit(changeDir, deltaSpec);

      const validator = new Validator(true);
      const report = await validator.validateChangeDeltaSpecs(changeDir);

      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
    });

    it('should handle sections without metadata fields', async () => {
      const changeDir = path.join(testDir, 'test-change-4');

      const deltaSpec = `## ADDED Sections

### Section: Simple Feature
The system SHALL implement this feature.

#### Acceptance Case: Basic usage
**Given** a condition
**When** an action occurs
**Then** a result happens`;

      await writeDeltaUnit(changeDir, deltaSpec);

      const validator = new Validator(true);
      const report = await validator.validateChangeDeltaSpecs(changeDir);

      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
    });

    it('should treat delta headers case-insensitively', async () => {
      const changeDir = path.join(testDir, 'test-change-mixed-case');

      const deltaSpec = `## Added Sections

### Section: Mixed Case Handling
The system MUST support mixed case delta headers.

#### Acceptance Case: Case insensitive parsing
**Given** a delta file with mixed case headers
**When** validation runs
**Then** the delta is detected`;

      await writeDeltaUnit(changeDir, deltaSpec);

      const validator = new Validator(true);
      const report = await validator.validateChangeDeltaSpecs(changeDir);

      expect(report.valid).toBe(true);
      expect(report.summary.errors).toBe(0);
      expect(report.summary.warnings).toBe(0);
      expect(report.summary.info).toBe(0);
    });

    it('should accept unlabeled MODIFIED acceptanceCases without writing labels', async () => {
      const projectRoot = path.join(testDir, 'unlabeled-project');
      const changeDir = path.join(projectRoot, '.xirang', 'changes', 'unlabeled-modified-acceptanceCase');
      const content = `## MODIFIED Sections

### Section: Label Validation
The system SHALL validate labels.

#### Acceptance Case: 场景
- **WHEN** action
- **THEN** result`;
      await writeDeltaUnit(changeDir, content);
      const unitPath = path.join(changeDir, 'elements', 'test-spec.md');
      const before = await fs.readFile(unitPath, 'utf-8');

      const report = await new Validator(false).validateChangeDeltaSpecs(changeDir);

      expect(report.valid).toBe(true);
      expect(report.issues.filter(i => i.level === 'ERROR')).toHaveLength(0);
      expect(await fs.readFile(unitPath, 'utf-8')).toBe(before);
    });
  });

  describe('section reader fidelity (fence, multi-line, metadata, whole-word)', () => {
    async function compileSectionDelta(name: string, delta: string) {
      await writeProjectModel(testDir, minimalModel({ elements: [{ identity: 'test-spec' }] }));
      await writeDeltaUnit(path.join(testDir, '.xirang', 'changes', name), delta);
      return compileChange(testDir, name);
    }

    it('multi-line: SHALL on a later body line is recognized', async () => {
      const report = await compileSectionDelta(
        'fidelity-multi-line',
        `## ADDED Sections

### Section: Wrapped keyword
The system performs the described behavior and it
continues onto a second line where SHALL appears in full.

#### Acceptance Case: Wrapped
- **WHEN** handled
- **THEN** accepted`,
      );

      expect(report.valid).toBe(true);
      expect(report.diagnostics).toEqual([]);
    });

    it('metadata-only body carrying MUST is accepted', async () => {
      const report = await compileSectionDelta(
        'fidelity-metadata-only',
        `## ADDED Sections

### Section: Constraint only
**Constraint**: The system MUST enforce the limit.

#### Acceptance Case: Enforced
- **WHEN** limit exceeded
- **THEN** rejected`,
      );

      expect(report.valid).toBe(true);
      expect(report.diagnostics).toEqual([]);
    });

    it('fence-after-body: prose after fenced block supplies keyword', async () => {
      const report = await compileSectionDelta(
        'fidelity-fence-after-body',
        `## ADDED Sections

### Section: Fence first
\`\`\`bash
# not the section text
echo hello
\`\`\`
The system SHALL handle fenced examples before the prose line.

#### Acceptance Case: Handled
- **WHEN** read
- **THEN** prose is used`,
      );

      expect(report.valid).toBe(true);
      expect(report.diagnostics).toEqual([]);
    });

    it('fence: section whose only Acceptance Case is fenced stays valid (no Acceptance Case required)', async () => {
      const report = await compileSectionDelta(
        'fidelity-fence-acceptanceCase',
        `## ADDED Sections

### Section: Fenced acceptanceCase only
The system SHALL do something real.

\`\`\`markdown
#### Acceptance Case: not a real acceptanceCase
- **WHEN** example
- **THEN** stays fenced
\`\`\``,
      );

      expect(report.valid).toBe(true);
      expect(report.diagnostics).toEqual([]);
    });

    it('surviving: unlabeled real acceptanceCase coexists with fenced example', async () => {
      const report = await compileSectionDelta(
        'fidelity-surviving-mixed',
        `## ADDED Sections

### Section: Mixed acceptanceCases
The system SHALL accept real acceptanceCases only.

#### Acceptance Case: Real one
- **WHEN** real
- **THEN** counts

\`\`\`markdown
#### Acceptance Case: example only
- **WHEN** fenced
- **THEN** ignored
\`\`\``,
      );

      expect(report.valid).toBe(true);
      expect(report.diagnostics).toEqual([]);
    });

    it('whole-word: SHALL substring inside MARSHALL is not a keyword', async () => {
      const report = await compileSectionDelta(
        'fidelity-whole-word',
        `## ADDED Sections

### Section: Marshalling
The MARSHALL coordinates parade logistics.

#### Acceptance Case: Coordinated
- **WHEN** parade begins
- **THEN** coordinated`,
      );

      expect(report.valid).toBe(false);
      expect(report.diagnostics.some(i => i.message.includes('must contain SHALL or MUST'))).toBe(true);
    });


    it('CRLF multi-line and fence behavior matches LF', async () => {
      const lf = `## ADDED Sections

### Section: CRLF parity
Line one of the body
continues with SHALL on line two.

\`\`\`markdown
#### Acceptance Case: fenced
- **WHEN** example
- **THEN** ignored
\`\`\`

#### Acceptance Case: Real
- **WHEN** real
- **THEN** counts`;
      const lfReport = await compileSectionDelta('fidelity-lf', lf);
      expect(lfReport.valid).toBe(true);
      for (const eol of ['\r\n', '\r']) {
        const report = await compileSectionDelta('fidelity-other-eol', lf.replace(/\n/g, eol));
        expect(report.valid).toBe(true);
        expect(report.target).toEqual(lfReport.target);
      }
    });
  });

});
