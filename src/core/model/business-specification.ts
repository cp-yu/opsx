import { DIAGNOSTIC_UNIT, type ModelDiagnostic, type ModelElement } from './types.js';

export const BUSINESS_SPECIFICATION_SECTIONS = [
  'Scope and Non-goals',
  'Business Logic',
  'Edge Cases and Exception Handling',
  'Key Acceptance Cases',
] as const;

const STRUCTURE_GUIDANCE = `Use the minimal Contract structure in .xirang/references/xirang-business-specification-standard.md:\n## Specification\n\n${BUSINESS_SPECIFICATION_SECTIONS
  .map(name => `### Section: ${name}\nThe system SHALL describe the applicable behavior.`).join('\n\n')}\n\n#### Acceptance Case: Observable result\nThe documented result is observed.`;

export function validateBusinessSpecification(element: ModelElement, mayOmitSection: (title: string) => boolean = () => false): ModelDiagnostic[] {
  const diagnostics: ModelDiagnostic[] = [];
  const add = (code: string, message: string, section: string): void => {
    diagnostics.push({
      level: 'ERROR', code, path: '', message,
      identity: element.declaration.identity, entity: 'element-declaration',
      [DIAGNOSTIC_UNIT]: { entity: 'section', identity: `${element.declaration.identity}#${section}` },
    });
  };
  const sections = new Map(element.sections.map(section => [section.name, section]));
  for (const name of BUSINESS_SPECIFICATION_SECTIONS) {
    const section = sections.get(name);
    if (!section) {
      if (mayOmitSection(name)) continue;
      add('MISSING_BUSINESS_SECTION', `Business Contract ${element.declaration.identity} requires Section "${name}". ${STRUCTURE_GUIDANCE}`, name);
    } else if (!section.body.trim()) {
      add('EMPTY_BUSINESS_SECTION', `Business Section "${name}" must have a non-empty body`, name);
    }
  }
  for (const section of element.sections) {
    if (section.name !== 'Key Acceptance Cases') {
      if (section.acceptanceCases.length) {
        add('MISPLACED_ACCEPTANCE_CASE', `Section "${section.name}" must place Acceptance Cases in "Key Acceptance Cases"`, section.name);
      }
      continue;
    }
    if (!section.acceptanceCases.length) {
      add('MISSING_KEY_ACCEPTANCE_CASE', 'Section "Key Acceptance Cases" requires at least one Acceptance Case', section.name);
    }
    for (const acceptanceCase of section.acceptanceCases) {
      if (!acceptanceCase.body.trim()) {
        add('EMPTY_KEY_ACCEPTANCE_CASE', `Acceptance Case "${acceptanceCase.name}" must have a non-empty body`, section.name);
      }
    }
  }
  return diagnostics;
}
