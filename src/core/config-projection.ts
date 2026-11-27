import {
  PROJECT_CONFIG_FUNCTIONAL_DEFAULTS,
  resolveDecompositionPath,
  type ProjectConfig,
} from './project-config.js';

export interface NormalizedProjectConfig {
  configVersion?: number;
  schema?: string;
  proseLanguage?: string;
  context?: string;
  decomposition?: string;
  architecture: {
    outline: {
      definitionDepth: number;
    };
  };
  apply?: {
    defaultIsolation: 'ask' | 'branch' | 'worktree' | 'none';
  };
  git: {
    commitMessage?: {
      boundary?: string;
      archive?: string;
      merge?: string;
    };
    merge: {
      strategy: 'no-ff' | 'ff-only' | 'squash';
    };
    branch: {
      deleteAfterArchive: boolean;
    };
  };
  stageRules?: ProjectConfig['stageRules'];
  rules: Record<string, string[]>;
}

function normalizeString(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function normalizeProjectConfig(config: ProjectConfig | null): NormalizedProjectConfig {
  const architecture = {
    outline: {
      definitionDepth:
        config?.architecture?.outline?.definitionDepth
        ?? PROJECT_CONFIG_FUNCTIONAL_DEFAULTS.architecture.outline.definitionDepth,
    },
  };

  const apply = {
    defaultIsolation: config?.apply?.defaultIsolation ?? PROJECT_CONFIG_FUNCTIONAL_DEFAULTS.apply.defaultIsolation,
  };

  const defaults = PROJECT_CONFIG_FUNCTIONAL_DEFAULTS.git;
  const git = {
    ...(config?.git?.commitMessage ? { commitMessage: config.git.commitMessage } : {}),
    merge: { strategy: config?.git?.merge?.strategy ?? defaults.merge.strategy },
    branch: { deleteAfterArchive: config?.git?.branch?.deleteAfterArchive ?? defaults.branch.deleteAfterArchive },
  };

  if (!config) {
    return { schema: 'semantic-model', architecture, apply, git, rules: {} };
  }

  const rules = Object.fromEntries(
    Object.entries(config.rules ?? {})
      .map(([artifactId, items]) => {
        const normalizedItems = items
          .filter((item) => item.trim().length > 0);
        return [artifactId.trim(), normalizedItems] as const;
      })
      .filter(([artifactId, items]) => artifactId.length > 0 && items.length > 0)
  );

  return {
    configVersion: config.configVersion,
    schema: normalizeString(config.schema) ?? 'semantic-model',
    proseLanguage: normalizeString(config.proseLanguage),
    context: config.context,
    decomposition: config.decomposition ? resolveDecompositionPath(config.decomposition) : undefined,
    architecture,
    apply,
    git,
    ...(config.stageRules !== undefined ? { stageRules: config.stageRules } : {}),
    rules,
  };
}
