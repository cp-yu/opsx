---
{}
---
## common-prerequisite
Before doing stage work, load the xirang-common skill from this tool's discovered skills or from ../xirang-common/SKILL.md relative to this skill file, unless its required guidance is already available and current in this Agent's project context. Keep the selected stage while loading it; do not route back or load this stage again. Follow common's on-demand guidance and reuse rules.

## decomposition-entry
Before forming or reorganizing a hierarchy, run `xirang config project --select decomposition --json`, read the normalized `decomposition` path from its output, and read that complete guidance file. Stop structural work if it is unavailable; do not substitute another method. Contract-only work does not trigger this step.

## internal-common-prerequisite
In your own context, load the xirang-common skill from this tool's discovered skills, or from ../skills/xirang-common/SKILL.md relative to this generated agent file. The main Agent's load does not satisfy your context. Keep your delegated role and scope; do not select or enter a user workflow. Reuse guidance only while available and current.

## model-context-entry
Before navigating or interpreting the Semantic Model, read project-root file `.xirang/references/model/context.md`.

## semantic-authoring-entry
Before exploring or writing an Element Declaration or Contract, read project-root file `.xirang/references/model/authoring.md`.

## test-quality-entry
When designing verification, changing tests or reviewing test evidence, read project-root file `.xirang/references/testing/test-quality.md`.

## business-specification-standard-root
A business-specification Contract defines the target project's functional behavior, constraints and observable acceptance outcomes. Before exploring or authoring an Element Contract, assess whether it serves this purpose. If so, or if its Kind already declares `contractFormat: business-specification`, read project-root file `.xirang/references/model/business-specification.md`.

## contract-behavior-guidance
Judge each Contract guarantee by its observable outcome from the user's starting point, including where the Contract requires different outcomes. Enumerate how the implementation can reach or break it within what the Contract, design decisions and the project's declared supported environments cover: every entry point that relies on it, every source and form of input it accepts, every state that an interrupted, partial, or repeated operation can leave, and every supported environment. A case outside that coverage is not required.

{{open-ended-coverage}}

Raise open-ended coverage as a scope question for the user with a bounded reading, and judge by that bounded reading until the user rules. When the wording admits several reasonable readings, judge by the one it clearly commits to and raise the wider reading as a scope question for the user. Every included case needs evidence that would fail if that case were broken.

## open-ended-coverage
A guarantee's coverage is open-ended when covering it would require enumerating combinations of an external format's or natural language's features rather than a finite set of entry points, input forms, states and environments. Open-ended coverage cannot be handled completely: bound it instead of enumerating cases.

## artifact-doc-language-contract
Before authoring, follow common’s effective configuration and document-language rules.
