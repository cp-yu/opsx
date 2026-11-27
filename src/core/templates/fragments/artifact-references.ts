import YAML from 'yaml';
import { loadChangeArtifactsDefinition, type ArtifactDefinition } from '../../artifact-graph/definition.js';
import { FileDefinitionSchema } from '../../artifact-graph/types.js';
import { assembleGuidance, readGuidanceSource } from '../guidance-source.js';
import { guidancePlaceholders } from '../guidance-templates.js';

export function loadArtifactReference(artifact: ArtifactDefinition, root?: string) {
  try {
    const source = readGuidanceSource(artifact.guidance, root);
    const definition = FileDefinitionSchema.safeParse(source.frontmatter);
    if (!definition.success) {
      const issues = definition.error.issues.map(i => `${i.path.join('.')}: ${i.message}`);
      throw new Error(`Invalid frontmatter in '${source.sourcePath}': ${issues.join(', ')}`);
    }
    return {
      path: `references/artifact-${artifact.id}.md`,
      content: `# ${artifact.id}\n\n## Definition\n\n\`\`\`yaml\n${YAML.stringify(definition.data)}\`\`\`\n\n## Guidance\n\n${assembleGuidance(source, guidancePlaceholders)}`,
    };
  } catch (error) {
    throw new Error(`Cannot load guidance for artifact '${artifact.id}': ${error instanceof Error ? error.message : String(error)}`, { cause: error });
  }
}

export function artifactReferences() {
  return loadChangeArtifactsDefinition().artifacts.map(artifact => loadArtifactReference(artifact));
}
