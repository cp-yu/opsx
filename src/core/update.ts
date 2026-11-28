import { diagnostic } from '../utils/output.js';
/**
 * Update Command
 *
 * Refreshes Xirang skills for configured tools.
 * Supports stale-config cleanup, default reconciliation, and smart update detection.
 */

import path from 'path';
import chalk from 'chalk';
import fs from 'node:fs';
import { createRequire } from 'module';
import { FileSystemUtils } from '../utils/file-system.js';
import { AI_TOOLS, XIRANG_DIR_NAME } from './config.js';
import { getGlobalConfig, getGlobalConfigPath, saveGlobalConfig } from './global-config.js';
import { getAvailableTools } from './available-tools.js';
import {
  getConfiguredToolsForProfileSync,
  getToolsNeedingProfileSync,
} from './profile-sync-drift.js';
import {
  createWorkflowArtifactPlan,
} from './workflow-installation.js';
import { ALL_WORKFLOWS, WORKFLOW_TO_SKILL_DIR } from './workflow-surface.js';
import { migrateProjectConfigDefaults } from './project-config.js';
import { ArtifactSyncEngine } from './templates/sync-engine.js';
import { hasRetiredArtifactOwnership, hasRealArtifactParents } from './shared/artifact-ownership.js';
import { WorkflowManifestRegistry } from './templates/manifest/index.js';

const require = createRequire(import.meta.url);
const { version: XIRANG_VERSION } = require('../../package.json');

/**
 * Options for the update command.
 */
export interface UpdateCommandOptions {
  /** Force update even when tools are up to date */
  force?: boolean;
}

/**
 * Scans installed workflow artifacts (skills and managed commands) across all configured tools.
 * Returns the union of detected workflow IDs that match ALL_WORKFLOWS.
 *
 */
export function scanInstalledWorkflows(projectPath: string, toolIds: string[]): string[] {
  const installed = new Set<string>();
  for (const toolId of toolIds) {
    const tool = AI_TOOLS.find((candidate) => candidate.value === toolId);
    if (!tool?.skillsDir) continue;
    const skillsRoot = path.join(projectPath, tool.skillsDir, 'skills');
    for (const workflowId of ALL_WORKFLOWS) {
      const skillFile = path.join(skillsRoot, WORKFLOW_TO_SKILL_DIR[workflowId], 'SKILL.md');
      if (fs.existsSync(skillFile)) installed.add(workflowId);
    }
  }
  return ALL_WORKFLOWS.filter((workflowId) => installed.has(workflowId));
}

export class UpdateCommand {
  private readonly force: boolean;

  constructor(options: UpdateCommandOptions = {}) {
    this.force = options.force ?? false;
  }

  async execute(projectPath: string): Promise<void> {
    const resolvedProjectPath = path.resolve(projectPath);
    const xirangPath = path.join(resolvedProjectPath, XIRANG_DIR_NAME);

    // 1. Check xirang directory exists
    if (!await FileSystemUtils.directoryExists(xirangPath)) {
      throw new Error("未找到 Xirang 项目。运行 'xirang setup' 进行设置。");
    }

    // 2. Resolve the fixed workflow set without writing project state.
    const allWorkflowIds = WorkflowManifestRegistry.getAllWorkflowIds();
    const plan = createWorkflowArtifactPlan(allWorkflowIds, resolvedProjectPath);
    const desiredWorkflows = [...plan.workflows];

    const configuredTools = getConfiguredToolsForProfileSync(resolvedProjectPath);
    const references = ArtifactSyncEngine.planProjectReferences(desiredWorkflows, configuredTools);
    const referencesWritten = await ArtifactSyncEngine.syncProjectReferences(resolvedProjectPath, references);
    if (referencesWritten) diagnostic(`Updated ${referencesWritten} shared reference file(s).`, 'REFERENCES_UPDATED');
    const configMigration = migrateProjectConfigDefaults(resolvedProjectPath);
    if (configMigration.status === 'skipped') {
      diagnostic(
        chalk.yellow(
          `Project config migration skipped for ${path.relative(resolvedProjectPath, configMigration.path)} (${configMigration.reason})`
        )
      );
    }

    if (configMigration.status === 'updated') {
      diagnostic(`Project config updated: ${(configMigration.changes ?? []).join(', ')}`, 'CONFIG_MIGRATED');
    }

    // Clean obsolete settings independently of tool discovery.
    this.cleanupObsoleteConfigFields();

    if (configuredTools.length === 0) {
      await ArtifactSyncEngine.retireProjectReferences(resolvedProjectPath);
      diagnostic('No configured tools found. Run "xirang setup" to set up tools.', 'NO_CONFIGURED_TOOLS');
      return;
    }

    // Generated content already includes the version. Do not let an unrelated user
    // object at the first skill's path override the ownership-aware drift check.
    const toolsToUpdate = this.force ? configuredTools : getToolsNeedingProfileSync(
      resolvedProjectPath, desiredWorkflows, XIRANG_VERSION, configuredTools,
    );

    const refresh = new Set(toolsToUpdate);
    const syncRequests = configuredTools.map((toolId) => ({
      toolId,
      projectPath: resolvedProjectPath,
      workflows: desiredWorkflows,
      version: XIRANG_VERSION,
    }));

    const summary = await ArtifactSyncEngine.syncAll(syncRequests, request => refresh.has(request.toolId));

    const failedTools = summary.results.flatMap(result => result.error ? [`${result.toolName} (${result.error.message})`] : []);
    if (failedTools.length) throw new Error(`Failed: ${failedTools.join(', ')}`);

    this.cleanupExpandedWorkflowRemnants(resolvedProjectPath, configuredTools);
    await ArtifactSyncEngine.retireProjectReferences(resolvedProjectPath);
    this.detectNewTools(resolvedProjectPath, configuredTools);
    this.displayExtraWorkflowsNote(resolvedProjectPath, configuredTools, desiredWorkflows);
    if (summary.totalSkillsWritten || summary.totalAgentsWritten) {
      diagnostic('Restart your IDE or current session for refreshed skills to take effect.', 'RESTART_REQUIRED');
    }
  }


  /**
   * Detects new tool directories that aren't currently configured and displays a hint.
   */
  private detectNewTools(projectPath: string, configuredTools: string[]): void {
    const availableTools = getAvailableTools(projectPath);
    const configuredSet = new Set(configuredTools);

    const newTools = availableTools.filter((t) => !configuredSet.has(t.value));

    if (newTools.length > 0) {
      const newToolNames = newTools.map((tool) => tool.name);
      const isSingleTool = newToolNames.length === 1;
      const toolNoun = isSingleTool ? 'tool' : 'tools';
      const pronoun = isSingleTool ? 'it' : 'them';
      diagnostic(
        chalk.yellow(
          `Detected new ${toolNoun}: ${newToolNames.join(', ')}. Run 'xirang setup' to add ${pronoun}.`
        )
      );
    }
  }

  /**
   * Displays a note about extra workflows installed outside the fixed workflow set.
   */
  private displayExtraWorkflowsNote(
    projectPath: string,
    configuredTools: string[],
    profileWorkflows: readonly string[]
  ): void {
    const installedWorkflows = scanInstalledWorkflows(projectPath, configuredTools);
    const profileSet = new Set(profileWorkflows);
    const extraWorkflows = installedWorkflows.filter((w) => !profileSet.has(w));

    if (extraWorkflows.length > 0) {
      diagnostic(chalk.dim(`Note: ${extraWorkflows.length} extra workflows installed outside the standard set. Run 'xirang update' to sync.`));
    }
  }

  /**
   * Clean up obsolete profile/workflows/delivery fields from global config.
   * Re-saves the config without those fields (getGlobalConfig already strips them).
   */
  private cleanupObsoleteConfigFields(): void {
    const configPath = getGlobalConfigPath();
    try {
      if (!fs.existsSync(configPath)) return;
      const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
      if (raw.profile === undefined && raw.workflows === undefined && raw.delivery === undefined && raw.optimization === undefined) return;
      diagnostic(chalk.yellow(`Obsolete config fields detected (${['profile', 'workflows', 'delivery', 'optimization'].filter(key => raw[key] !== undefined).join('/')}); cleaning ignored settings...`));
      const config = getGlobalConfig();
      saveGlobalConfig(config);

    } catch {
      // Silently ignore config cleanup failures
    }
  }

  /**
   * Remove expanded workflow remnants: skill dirs and command files for
   * the 7 workflows that were removed from the registry.
   */
  private cleanupExpandedWorkflowRemnants(projectPath: string, configuredTools: readonly string[]): void {
    const removedSkillDirNames = [
      'opsx-new-change',
      'opsx-continue-change',
      'opsx-ff-change',
      'opsx-verify-change',
      'opsx-sync-specs',
      'opsx-bulk-archive-change',
      'opsx-onboard',
    ];

    const removedCommandSlugs = ['new', 'continue', 'ff', 'verify', 'sync', 'bulk-archive', 'onboard'];

    const toolDirs = [
      ['claude', '.claude', 'commands/xirang'],
      ['cursor', '.cursor', 'commands'],
      ['windsurf', '.windsurf', 'workflows'],
      ['codex', '.codex', ''],
      ['gemini', '.gemini', 'commands/xirang'],
      ['continue', '.continue', 'prompts'],
      ['cline', '.clinerules', 'workflows'],
    ] as const;
    const configured = new Set(configuredTools);
    let cleaned = 0;
    const remove = (file: string): boolean => {
      try {
        if (!hasRealArtifactParents(projectPath, file) || !fs.lstatSync(file).isFile() ||
          !hasRetiredArtifactOwnership(fs.readFileSync(file, 'utf8'))) return false;
        fs.unlinkSync(file);
        cleaned++;
        return true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
        throw new Error(`Cannot remove retired artifact ${file}: ${(error as Error).message}`, { cause: error });
      }
    };
    try {
      for (const [toolId, legacyDir, commands] of toolDirs) {
        if (!configured.has(toolId)) continue;
        const base = path.join(projectPath, legacyDir);
        for (const name of removedSkillDirNames) {
          const dir = path.join(base, 'skills', name);
          if (!remove(path.join(dir, 'SKILL.md'))) continue;
          try { fs.rmdirSync(dir); } catch (error) {
            if (!['ENOENT', 'ENOTEMPTY', 'EEXIST'].includes((error as NodeJS.ErrnoException).code ?? '')) {
              throw new Error(`Cannot remove retired skill directory ${dir}: ${(error as Error).message}`, { cause: error });
            }
          }
        }
        if (!commands) continue;
        for (const slug of removedCommandSlugs) {
          const dir = path.join(base, commands);
          for (const ext of ['.md', '.toml', '.prompt', '.prompt.md']) {
            remove(path.join(dir, `xirang-${slug}${ext}`));
          }
          remove(path.join(dir, `${slug}.md`));
        }
      }
    } finally {
      if (cleaned) diagnostic(`Removed ${cleaned} retired workflow artifact(s).`, 'TOOL_ARTIFACTS_RETIRED');
    }
  }
}
