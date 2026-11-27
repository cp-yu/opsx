export const ARCHITECTURE_GENERATE_DELTA = `
**Write the Semantic Delta**:

Every Markdown unit declares its own \`entity\` in frontmatter. The partition does not determine the type.

| entity | frontmatter fields |
|---|---|
| \`element-declaration\` | \`identity\`, \`kind\`, \`parent\`, \`title\`, \`definition\` |
| \`element-kind\` | \`identity\`, \`contract\`; optional \`contractFormat\`, \`root\`, \`parents\`, \`children\` |
| \`relationship-kind\` | \`identity\`; optional \`sourceKinds\`, \`targetKinds\` |
| \`authored-view\` | \`identity\`, \`include\`; optional \`exclude\`, \`of\`, \`title\`, \`autoLayout\` |

- \`identity\` uses \`[A-Za-z0-9._-]+\`, contains no path separator, and does not encode parent hierarchy
- Before writing, follow the matching artifact reference Guidance after reading its Definition; query status and selected configuration only when needed
- Read proposal \`Source Impact\` as compatible scaffolding for one Semantic Delta; use it to locate affected elements, refinement, Element Contracts, and relationships
- Read \`design.md\` for architecture decisions and the formal Xirang Semantic Model as current semantic state
- Treat proposal entries as scope declarations, not authoritative Semantic Delta records; derive exact target-state Declarations, Sections, Relationships, Kinds, and Views
- Write Delta units under \`.xirang/changes/<name>/{metamodel,elements,relationships,views}/\` using the same field structure as the model plus an \`operation\` of \`ADDED\`, \`MODIFIED\`, or \`REMOVED\`; each Entry carries its complete target state, and \`REMOVED\` carries identity only
- In an \`elements/\` unit, the frontmatter is the Element Declaration Entry and the body carries zero or more Section Entries under \`## ADDED Sections\`, \`## MODIFIED Sections\`, or \`## REMOVED Sections\`; when only the Contract changes, the frontmatter declares no \`operation\` and only locates the host Element
- A \`relationships/\` entry is \`{operation, source, kind, target}\` and nothing else: it has no \`MODIFIED\` and no description, because its identity is its whole content
- Reference every semantic object by \`identity\`; a Delta unit carries no path, position, or derived-name reference
- Leave a partition empty when it does not change; do not invent Declaration, Relationship, Kind, or View changes from Contract changes alone
- Run \`xirang arch validate --change "<name>" --json\`
- Use current code only as implementation evidence; it MUST NOT override the Xirang Semantic Model
`.trim();
