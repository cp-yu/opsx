import { WorkflowManifestRegistry } from '../manifest/registry.js';
import { TransformRegistry } from './runner.js';

// Inline guidance references identify a stage, not an installed command.
// `skill` names an entry; `invoke` supplies the action and any arguments.
const WORKFLOW_REFERENCE = /\[\[(skill|invoke):([a-z0-9-]+)(?: ([^\]\r\n]+))?\]\]/g;
const invocationPrefixes: ReadonlyMap<string, string> = new Map([
  ['codex', '$'],
  ['claude', '/'],
  ['pi', '/skill:'],
]);

TransformRegistry.register({
  id: 'workflow-skill-references',
  scope: 'skill',
  phase: 'preAdapter',
  priority: 10,
  applies: () => true,
  transform(content, { toolId }) {
    const prefix = invocationPrefixes.get(toolId);
    return content.replace(WORKFLOW_REFERENCE, (source, action: string, workflowId: string, args?: string) => {
      const workflow = WorkflowManifestRegistry.get(workflowId);
      if (!workflow || (action === 'skill' && args !== undefined)) return source;
      const name = workflow.skillDirName;
      if (prefix !== undefined) {
        const invocation = prefix + name;
        return action === 'invoke' ? `run \`${invocation}${args ? ` ${args}` : ''}\`` : `\`${invocation}\``;
      }
      const skill = `the \`${name}\` skill`;
      return action === 'invoke' ? `invoke ${skill}${args ? ` with \`${args}\`` : ''}` : skill;
    });
  },
});
