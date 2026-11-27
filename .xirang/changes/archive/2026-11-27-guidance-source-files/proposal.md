## Why

`schemas/semantic-model/schema.yaml` 同时承载 CLI 计算用的制品字段和给 Agent 看的写作指导，`apply.instruction` 因此在 `xirang instructions` 退役后失去交付路径而失效。约 21 万字符的 skill/reference 正文仍以大量转义的 TS 字符串维护，CLI 还保留 `help authoring`、Quality 帮助中的流程正文和配置提示词拼装等重复承担静态指导的入口，“改一条指导该改哪里”没有唯一答案。

## What Changes

- 静态指导正文改用随包发布的 Markdown + YAML frontmatter 源文件（`guidance/`）维护，TS 只负责组装；共享片段与必须和代码一致的生成内容通过命名占位引入。迁移前后所有工具生成的 skill、内部 Agent 与 reference 逐字节不变。
- `schema.yaml` 拆为只描述制品、产出位置、依赖与写作指导路径的 `definitions/change-artifacts.yaml`，以及各制品的写作指导源文件；删除无消费方的制品 `description` 与 `files` 机制。
- `apply` 块移出制品定义：Apply 门槛与目标进度来源由状态实现固定表达，`apply.instruction` 移除；`status` 输出不变。
- **BREAKING** 命令帮助统一为目标命令的 `--help`：删除顶层及各命令组的 `help` 子命令和 `xirang help authoring`；Quality 命令帮助只保留调用方式与输入要求，工作流程指导只由 reference 交付。
- **BREAKING** 删除无法产生不同结果的工作流选择与检查入口：`new change`、`status`、`templates` 的 `--schema`，以及 `xirang schema which`、`schema validate`、`schemas`、`templates`；新 Change 不再生成 `.xirang.yaml`，已有文件被忽略。项目配置 `schema:` 保持不变。
- 删除已无生产消费方的配置提示词拼装代码及其测试；有效配置查询在缺少 Git 策略时补齐已有默认值，Archive 指导不变。
- 不在本 Change：`.xirang/references/` 按动作分目录与重命名、skill 与 reference 的内容重新划分、各 instruction 中仍有效规则的新落点（由后续 Change 处理）；自定义工作流；Feedback skill 与 `ARCHITECTURE_GENERATE_DELTA` 两段未交付文本；精简 `status` 字段。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `artifact-workflow-commands`: 移除 templates 与 Schema Apply Block，新增单一内置制品定义与固定 Apply 门槛
- `artifact-graph`: 制品定义改从安装包内固定文件加载，移除 schema 目录结构
- `instruction-loader`: 写作指导从源文件加载，Change context 不读取元数据，静态交付不再经 authoring help
- `change-artifacts`: FileDefinition 由各制品写作指导源文件提供
- `cli`: 移除 authoring help，帮助统一为 `--help` 且只说明调用与输入
- `quality-cli-gate`: Quality 命令帮助与 Apply references 的内容分工
- `quality-aware-instructions`: 按固定目标进度与 Quality 门禁判定推进状态
- `quality-writeback`: 移除依赖运行时配置投影的回写散文要求
- `change-archive`: git 配置改经有效配置查询消费
- `references-home`: 差量指导的投影来源改为写作指导源文件
- `agent-workbench-projection`: 新增指导源文件与组装机制

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `artifact-workflow-commands`: 命令面不再包含模板位置查询
- `artifact-graph`: 只描述制品、产出位置与依赖，不承载写作指导、Apply 门槛或 schema 目录结构
- `instruction-loader`: 从模板加载改为写作指导源文件加载

#### Removed Elements

- `authoring-help`: `xirang help authoring` 退役，写作指导由 reference 交付，当前模型数据由 `arch` 查询
- `schema-commands`: `schema which`、`schema validate` 无法产生不同结果，内置定义有效性改由测试与加载时校验保证
- `schema-resolution`: 只有一个内置定义，不再存在解析、覆盖或 Change 绑定；制品定义位置由 `artifact-graph` 表达

#### Architecture Relations

None

## Impact

- 代码：`src/core/artifact-graph/*`、`src/core/templates/**`、`src/core/templates/sync-engine.ts`、`src/core/quality/protocol.ts`、`src/core/config-projection.ts`、`src/commands/{help,schema,quality}.ts`、`src/commands/workflow/*`、`src/cli/index.ts`、`src/utils/{change-metadata,change-utils}.ts`
- 随包文件：`schemas/` 由 `definitions/` 与 `guidance/` 取代，`package.json` 的 `files` 相应调整
- CLI：上述命令与选项删除，帮助入口统一；生成到使用项目的工作面内容不变
- 文档与测试：`docs/cli.md`、`docs/customization.md` 等命令说明；退役功能的测试删除，断言 TS 常量的测试改为断言生成结果
