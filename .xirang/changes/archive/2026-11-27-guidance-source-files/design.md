## Context

内置的 `schemas/semantic-model/schema.yaml` 同时含有 CLI 计算用字段（制品、产出位置、依赖、`apply.requires`、`apply.tracks`）和 Agent 指导（`definition`、`instruction`、模板引用）。后者原本经 `xirang instructions` 转交，该命令在 `reduce-cli-context-output` 中退役后，四个制品 `instruction` 改由同步器投影到 `.xirang/references/xirang-artifact-<id>.md`，`apply.instruction` 则不再有任何读取方。

`src/core/templates/` 中约 21 万字符的 skill、内部 Agent 与 reference 正文写在 TS 模板字符串里，含 1522 处反引号转义，只有 57 处 `${…}` 插值：大多插入共享短句，少数插入程序生成内容（Quality 命令参数与输入形状、阶段表）。CLI 另有三条与 reference 重复承担静态指导的路径：`xirang help authoring`、Quality 子命令 `--help` 中的流程正文、已无生产调用的 `projectConfigForRuntime` 配置提示词拼装。

工作流选择相关入口（`--schema`、`.xirang.yaml`、`schema which/validate`、`schemas`、`templates`）只接受唯一值 `semantic-model`，无法产生不同结果。设计依据见已确认设计记录 `change-workflow-definition-source.md`。

## Goals / Non-Goals

**Goals:**

- 按读取者划分职责：CLI 读取制品定义并输出当前事实；Agent 读取 skill 与 reference；CLI 不复述静态指导。
- 静态指导正文以 Markdown 源文件维护，改一条指导只有一个位置；迁移不改变任何工具生成的工作面内容。
- 删除无法产生不同结果或已无消费方的 CLI 入口与代码。

**Non-Goals:**

- `.xirang/references/` 按动作分子目录与重命名、skill 与 reference 的内容重新划分、各 `instruction` 中仍有效规则（例如用户指定的目标顺序）的新落点：在本 Change 完成后另行 Explore 与 Propose。
- 自定义工作流或重新设计工作流选择；项目配置 `schema:` 保持现状。
- Feedback skill 与 `ARCHITECTURE_GENERATE_DELTA`：未交付到使用项目，保持原样。
- 精简 `status` 字段；把 4 个旧格式 Contract（`artifact-workflow-commands`、`artifact-graph`、`instruction-loader`、`quality-writeback`）改为 4+N。

## Decisions

### D1 制品定义只描述制品与依赖

`definitions/change-artifacts.yaml` 每个制品只保留 `id`、`generates`、可选 `completionMarker`、`requires` 与显式 `guidance` 路径。删除无消费方的制品 `description` 和 `files`/`ManagedFile` 机制（当前定义未使用，只有校验代码）。`definition`、`instruction` 与模板移入写作指导源文件。

`guidance` 用显式路径而非按 ID 推导位置，符合项目“显式查找、不做模式匹配”的约定，也便于校验每个制品都有写作指导。Zod 类型与相关函数改用描述 Change 制品定义的名称（如 `ChangeArtifactsDefinitionSchema`），`schema` 一词只用于格式校验。

替代方案：保留 YAML 文件名与目录、只删 `apply.instruction`——无法解决“程序字段与 Agent 正文混放”的根因，已否决。

### D2 Apply 门槛移入状态实现

“开始 Apply 需要 `tasks`；目标进度读取 `tasks.md` 的 Goals”只有一个合法用法：`tracks` 只是重复 `tasks.generates`，而解析器 `validateTaskStructure` 只认 Xirang 目标格式。将这两项作为常量放在 status 实现中，与解析器配合；`status` 的 `applyRequires` 仍返回 `["tasks"]`，其他输出不变。

替代方案：把它们改为 `tasks` 制品的属性——仍暗示可配置但只有一个合法值，已否决。

### D3 指导源文件格式与组装

源文件采用 Markdown + YAML frontmatter，随包发布在 `guidance/`：

```text
guidance/
├── fragments.md            # 多处复用的短片段，以 "## <name>" 标题区分
├── skills/<skill>.md       # common 与六个阶段 SKILL.md 的正文
├── agents/<agent>.md       # Reviewer、Optimizer、Experimenter
└── references/<name>.md    # 各 reference，含 artifact-<id>.md 写作指导
```

- 一份交付文件对应一份源文件；只用一次的常量（如 Philosophy、`buildAgentGitFlowStep()` 的正文）直接写入使用它的源文件。
- skill 源的 frontmatter 承载 `name`、`description`、`license`、`compatibility`、`metadata` 以及它拥有的 reference 列表；agent 源承载 `SubagentTemplate` 的结构化字段。工作流登记（`workflowId`、目录名、`commandSlug`、`promptMeta`）是程序数据，仍留在 TS 清单。
- 制品写作指导源 `references/artifact-<id>.md`：frontmatter 为原 `definition`，正文为原 `instruction` 与模板；四个独立模板文件并入。生成的 reference 仍按 `Definition`、`Guidance`、`Template` 结构输出，内容不变。
- 正文以单独成行的 `{{name}}` 引入片段或生成内容。TS 中一张显式清单把名称映射到 `fragments.md` 的片段或生成函数（Quality 帮助与 references、Reviewer 意见形状、阶段表）。占位行的前导空白保留，替换内容原样插入，与原 TS 插值输出相同。未知名称报错并指明源文件；清单中未被使用的条目由测试检出。现有正文没有 `{{`，模板与托管标记已占用 HTML 注释，因此不用注释或路径 include。

### D4 打包与跨平台读取

tsc 不复制非 TS 资源，源文件不放在 `src/`。`package.json` 的 `files` 以 `definitions`、`guidance` 取代 `schemas`；运行时沿用现有 `getPackageSchemasDir` 的方式，从编译后文件位置相对包根定位，统一使用 Node.js `path`。仓库 `.gitattributes` 已规定 `* text=auto eol=lf`，源文件在各平台检出均为 LF，生成内容不受平台换行影响。

### D5 CLI 清理

- **帮助**：删除 `src/commands/help.ts` 与根帮助末尾的 authoring 提示；顶层及各命令组关闭 Commander 自动注册的 `help` 子命令，只保留 `--help`；补全中的 `help` 位置参数类型一并移除。
- **Quality 帮助**：命令帮助只输出调用说明（用法、选项、输入 JSON 形状与最小合法示例、CLI 校验的条件、退出码与诊断 code）；工作指导（何时发起、如何处理冲突或恢复、协调者如何提交等）只进 reference。判断标准是“CLI 校验或返回的事实”对“告诉 Agent 怎么做”。此边界只约束 `--help`；实际失败时已有的诊断正文保留，包括已有 Opt 时拒绝澄清诊断中的恢复提示。Apply 的 Quality reference 继续使用完整内容，保证逐字节不变。
- **工作流选择**：删除 `--schema`、`schema` 命令组、`schemas`、`templates`；`createChange` 不再写 `.xirang.yaml`，也不加载制品定义。安装包内的定义损坏时，合法创建仍可成功；`status` 等实际加载定义的入口报告定义路径。status 不读取 Change 元数据，schemaName 取项目配置有效值或默认 `semantic-model`。已有 `.xirang.yaml` 留在原处，旧值 `bootstrap` 不再导致失败（设计记录已确认此边界）。
- **配置提示词**：删除 `projectConfigForRuntime`、其规则表与语言/规则/Git 片段、`getRuntimeFingerprintInput`、`isChineseProseLanguage`；保留 `normalizeProjectConfig`。

### D6 模型组织

- 删除 `authoring-help`、`schema-commands`、`schema-resolution`；`xirang arch plan-remove` 确认三者均无需要调和的 Relationship。`schema-resolution` 中“只从包内加载、项目或用户目录不参与”的承诺并入 `artifact-graph` 的“Change 制品定义加载”。
- `change-archive` 的 git 配置消费改为“经 `xirang config project` 的有效配置”，配置未声明策略时，查询补齐已有的 `no-ff` 和 `deleteAfterArchive: false` 默认值，显式有效配置优先；无需修改生成的 Archive skill。`quality-writeback` 删除依赖运行时投影的回写散文 Section。
- 新的源文件组装机制归 `agent-workbench-projection`；帮助入口统一归 `cli`。

## Test Maintenance

- 删除：`test/commands/schema.test.ts`、`test/commands/help.test.ts`；`test/core/project-config.test.ts` 中的运行时投影用例；`templates`、`schemas`、`--schema` 与 Change 元数据读写相关用例。
- 改写：直接导入 TS 常量断言内容的测试（如 `xirang-fragments.test.ts`、`snack-template.test.ts`、`notation-consistency.test.ts`、`skill-templates-parity.test.ts` 中迁移部分）改为断言生成结果。仍留在 TS 的 Feedback 与 `ARCHITECTURE_GENERATE_DELTA` 测试不变。
- 新增：占位解析与未使用清单条目、每个制品都有写作指导、CLI 入口删除与 Quality 帮助内容边界、`new change` 不生成 `.xirang.yaml`、status 的固定 Apply 门槛。

## One-time Verification

- 迁移前，在临时项目中对所有支持的工具执行完整同步并保存生成文件；迁移后再次同步，逐文件比较 skill、内部 Agent 与 reference 必须逐字节一致。比较结果作为证据，不保留为持久测试。
- 用 `scripts/test-packed-install.mjs` 确认安装包包含 `definitions/` 与 `guidance/`，安装后可完成同步。
- 运行 `scripts/audit-active-command-references.mjs` 并检查文档与生成工作面，确认不再引用已删除命令与选项。

## Risks / Trade-offs

- [保证“Agent 读到的指导不变”跨越源文件解析、占位替换、各工具变换与打包] 任一环节出错，使用项目会静默得到改变或缺失的指导 → 用全工具逐字节比较和安装包验证兜底；一次性验证通过前不得删除旧 TS 正文的对照来源。
- [保证“status 推进判断不变”跨越定义加载、固定门槛常量与 status 计算] 出错会让 Apply 被错误阻塞或放行 → 现有 status 测试覆盖 blocked/ready/Quality 联合判断，补充固定 `applyRequires` 的用例。
- [拆分 Quality 帮助时误改 reference] → reference 继续使用完整渲染，由逐字节比较检出。
- [文档、补全或工作面残留已删除命令] → 审计脚本与 `command-reference-consistency` 要求的检查。
- [Breaking：依赖 `help authoring`、`--schema`、`schema`/`schemas`/`templates` 的脚本会失败] → 按 `framework-identity` 的向后兼容边界不提供别名，变更说明列出替代：写作指导读 reference，模型数据用 `xirang arch outline --metamodel`，命令帮助用 `--help`。
