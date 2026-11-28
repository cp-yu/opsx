## Why

`.xirang/references/` 目前平铺 31 份 `xirang-*.md`，按内容原先写在哪里命名；阶段 skill 又把整阶段的执行规则一次交付（Propose skill 约 27.7k），Agent 处于准备步骤时就读入起草、收尾规则。按“谁在做什么事、何时需要”重组，可让每一步只读当前步骤需要的指导，同时补上 Apply 选择目标顺序时缺失的执行侧规则。

## What Changes

- **BREAKING**：references 交付到 `.xirang/references/<组>/<名>.md`，按动作或阶段分 12 组共 41 份，文件名去掉 `xirang-` 前缀；源文件 `guidance/references/<组>/<名>.md` 一一对应。
- 按渐进开放重新分配 skill 与 reference：进入阶段即需要、且仅该阶段使用的内容并入 skill；阶段内后续步骤或条件触发的内容拆为 reference，在触发处读取；跨阶段内容保持 reference。Propose、Build、Archive、Snack、Apply、Explore 与 Design Record 指导按已确认的分割点拆分或合并；common 与三个内部 Agent 保持整份。只搬移与拆分，不改写措辞或去重。
- Apply 实施纪律新增目标顺序规则：遵守用户明确要求的顺序，否则按代码与测试证据选择；`tasks.md` 中的列出顺序本身不是要求。
- 同步器支持子目录，并按显式清单清理旧的 31 个平铺文件（仅带托管标记或内容匹配已知版本时删除）。
- **BREAKING**：decomposition 默认值改为 `.xirang/references/model/decomposition.md`；项目配置升级为 configVersion 2，1 → 2 迁移只把恰为 `xirang-semantic-refinement.md` 的值改写为新路径。

- 保留 `xirang config check` 的只读程序化校验；损坏 YAML 不恢复字段，由用户或其委托的 Agent 按完整配置模板修复。不新增修复命令、专门文档或参考。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `references-home`：子目录分组交付、41 份清单、旧平铺文件清理、Design Record 四份指导、提交模板与默认分解指导的新路径。
- `skill-generation`：阶段指导渐进开放的分配原则与各阶段分割点、续做读取规则、引用完整性；差量与配置修改指导的新路径。
- `agent-workbench-projection`：references 子目录交付、源文件一一对应、引用完整性一致性验证。
- `instruction-loader`：四分区差量写作指导的新交付路径。
- `explore-brainstorming`：设计循环并入 skill、总结关口改为准备 Summary 时读取的 reference，取代旧的 referenceFiles 行为引导 Section。
- `task-decomposition`：目标顺序规则；准备并入 skill 正文，后续步骤与隔离方式 reference 的新路径。
- `project-config-loading`：默认 configVersion 2 与新 decomposition 默认值；迁移可按精确旧值改写失效默认值；配置校验区分可读配置与 YAML 解析或转换失败。
- `workspace-init`：setup 写入 configVersion 2 与新 decomposition 默认值。
- `workspace-update`：1 → 2 迁移规则、未迁移配置与旧文件清理的组合结果。
- `agent`：配置编辑指导的新路径；按用户委托依据配置模板修复损坏配置，再运行只读校验。
- `business-specification-standard`、`change-archive`、`project-tooling-configuration`：引用路径或名称更新。

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `references-home`：Definition 的组织依据从“指导主题”改为“Agent 正在做的事”。

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- 指导源文件：`guidance/references/**`（重组为子目录、拆分与合并）、`guidance/skills/*.md`、`guidance/agents/*.md`、`guidance/fragments.md` 中的引用与读取指引。
- 同步与生成：`src/core/templates/sync-engine.ts`（子目录写入、旧文件清理清单与已知版本哈希）及 references 收集与登记代码。
- 配置：`src/core/project-config.ts`（默认值、`CURRENT_CONFIG_VERSION`）、`src/core/config-migration.ts`（1 → 2 步骤）、setup 生成的配置。
- 测试：断言旧 reference 文件名或路径、configVersion 1 默认值的现有测试；新增子目录交付、清理、引用完整性与迁移测试。
- 已有项目：`xirang update` 后旧平铺文件被清理、配置升至 configVersion 2；使用 `.pi/skills` 等已生成工作面的工具需重新同步。
