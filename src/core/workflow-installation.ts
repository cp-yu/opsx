import path from 'path';
import { getAITool, XIRANG_DIR_NAME } from './config.js';
import {
  ALL_WORKFLOWS,
  getCommandSlug,
  normalizeWorkflowIds,
  type WorkflowId,
} from './workflow-surface.js';
import {
  getInstallableSkillTemplates,
  getManagedSkillDirNames,
  type SkillTemplateEntry,
} from './shared/skill-generation.js';
import { collectSharedReferenceFiles } from './templates/sync-engine.js';
import { getInternalSubagentTemplates } from './shared/subagent-generation.js';

export { MANAGED_STALE_INTERNAL_SKILL_DIR_NAMES } from './shared/skill-generation.js';

export interface WorkflowArtifactPlan {
  workflows: readonly WorkflowId[];
  managedWorkflows: readonly WorkflowId[];
  shouldGenerateSkills: boolean;
  skillTemplates: SkillTemplateEntry[];
  expectedSkillDirNames: string[];
  managedSkillDirNames: string[];
}

export function resolveEffectiveWorkflows(
  _projectPath: string,
  workflows: readonly string[]
): readonly WorkflowId[] {
  return normalizeWorkflowIds(workflows);
}

export function createWorkflowArtifactPlan(
  workflows: readonly string[],
  projectPath?: string
): WorkflowArtifactPlan {
  const normalizedWorkflows = projectPath
    ? resolveEffectiveWorkflows(projectPath, workflows)
    : normalizeWorkflowIds(workflows);
  const skillTemplates = getInstallableSkillTemplates(normalizedWorkflows);

  return {
    workflows: normalizedWorkflows,
    managedWorkflows: ALL_WORKFLOWS,
    shouldGenerateSkills: true,
    skillTemplates,
    expectedSkillDirNames: skillTemplates.map((entry) => entry.dirName),
    managedSkillDirNames: getManagedSkillDirNames(),
  };
}

export interface PlannedToolArtifacts {
  skillFiles: string[];
  agentFiles: string[];
  commandFiles: string[];
}

export function getPlannedToolArtifacts(
  projectPath: string,
  toolId: string,
  plan: WorkflowArtifactPlan
): PlannedToolArtifacts {
  const tool = getAITool(toolId);
  if (!tool?.skillsDir) {
    return { skillFiles: [], agentFiles: [], commandFiles: [] };
  }

  const skillsDir = path.join(projectPath, tool.skillsDir, 'skills');
  const subagentTemplates = tool.agentsDir && tool.agentFormat ? getInternalSubagentTemplates() : [];
  const referenceFiles = collectSharedReferenceFiles([
    ...plan.skillTemplates,
    ...subagentTemplates.map((template) => ({ template, workflowId: template.name })),
  ]).map((referenceFile) =>
    path.join(projectPath, XIRANG_DIR_NAME, 'references', referenceFile.fileName)
  );
  const skillFiles = plan.skillTemplates.map((entry) =>
    path.join(skillsDir, entry.dirName, 'SKILL.md')
  );
  skillFiles.push(...referenceFiles);

  const agentFiles = tool.agentsDir && tool.agentFormat
    ? subagentTemplates.map((template) =>
        path.join(
          projectPath,
          tool.agentsDir!,
          'agents',
          `${template.name}.${tool.agentFormat === 'toml' ? 'toml' : 'md'}`
        )
      )
    : [];

  return { skillFiles, agentFiles, commandFiles: [] };
}
