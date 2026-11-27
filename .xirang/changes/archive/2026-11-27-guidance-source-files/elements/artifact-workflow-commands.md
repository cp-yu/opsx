---
operation: MODIFIED
entity: element-declaration
identity: artifact-workflow-commands
kind: element
parent: deterministic-operations
title: Artifact Workflow Commands
definition: Artifact Workflow Commands 是 Change 制品推进的 CLI 命令面。它通过 status 展示制品依赖、完成概况与实现推进状态，通过 new change 创建活动 Change；适用于 scaffolded 与已有 Change。静态制品写作和推进指导由工作流文件承载，Quality 详情由专门的质量查询提供。
---

## ADDED Sections

### Section: 单一内置 Change 制品定义

status SHALL 加载并校验唯一内置 Change 制品定义；new change SHALL 只创建 Change 目录并按需写入描述，不选择、绑定、加载或校验制品定义。两者均不提供工作流选择选项；传入 `--schema` 时 SHALL 按未知选项拒绝并非零退出。CLI SHALL NOT 提供列出、定位或校验内置定义以及查询模板路径的命令（`schema`、`schemas`、`templates`）。new change SHALL NOT 在 Change 目录创建 `.xirang.yaml`；已有 Change 中的 `.xirang.yaml` SHALL 被忽略，不影响制品状态。status JSON 的 schemaName 取项目配置 schema 的有效值，未配置时为 `semantic-model`。

- 用户运行 `xirang new change add-feature`：创建 `.xirang/changes/add-feature/`，目录中没有 `.xirang.yaml`。
- 安装包内的制品定义损坏：合法的 `new change` 仍可创建目录；随后 `status` 加载定义时非零退出并报告定义路径。
- 用户运行 `xirang status --change add-feature --schema semantic-model`：报告未知选项 `--schema`，非零退出。
- 已有 Change 的 `.xirang.yaml` 写有 `schema: bootstrap`：status 按内置定义返回制品状态，不报错。
- 用户运行 `xirang templates`、`xirang schemas` 或 `xirang schema which`：报告未知命令，非零退出。

### Section: Apply 门槛与目标进度

Apply 开工前 SHALL 要求 tasks 制品已完成；目标进度 SHALL 从 Change 目录 `tasks.md` 的 `## Goals` 目标勾选读取。该门槛与进度来源由 status 实现固定表达，SHALL NOT 由 Change 制品定义配置。status SHALL 以 applyRequires 返回 `["tasks"]`，并按 Status Command 的状态与缺口规则报告；如何落实制品、处理缺失 prerequisite 及继续实现 SHALL 由 workflow 指导表达，不由状态响应重复生成提示词。

- proposal、semantic-delta、design 已完成而 tasks.md 缺失：applyRequires 为 `["tasks"]`，state 为 blocked，gaps 指出缺失的 tasks。

## MODIFIED Sections

### Section: Status Command

系统 SHALL 通过 xirang status --change <id> 只读返回活动 Change 的制品完成状态、依赖缺口、目标完成概况及必要的 Quality 概况，支持仅有目录的 scaffolded Change。每个 artifact SHALL 标明 done、ready 或 blocked；blocked SHALL 列出缺失依赖，状态 SHALL 保留 outputPath 及实际已存在的输出路径，不嵌入文件正文。

JSON SHALL 包含 changeName、schemaName、isComplete、artifacts、applyRequires、state、goals 与 gaps。isComplete 表达制品完整性，SHALL NOT 被解释为 Quality 完成；goals 仅包含 total、completed、remaining 计数，不回传目标正文。gaps SHALL 定位缺失或非法的 prerequisite。具备任务完成后判断条件时，quality SHALL 仅提供当前 Quality 状态概况，不重复完整意见或历史；具体 Review、Opt、Seal 缺口通过 quality status 获取。

- scaffolded Change 的全部 artifacts 尚不存在：根 artifact 为 ready，依赖它的 artifacts 为 blocked，并列出缺失依赖；state 为 blocked。
- 必需制品齐全但 tasks.md 缺失、无目标或为不支持格式：state 为 blocked，gaps 指出实际缺口。
- 存在未完成目标：state 为 ready，返回完成与剩余计数，目标内容由 tasks.md 读取。
- 目标全部完成：联合 Quality 门禁给出 needs_review、needs_optimize 或 all_done；计数完成不得单独产生 all_done。
- 用户未指定 --change 且存在活动 Change，或指定的 Change 不存在：非零退出，stderr 给出具体诊断及可用 Change；无活动 Change 且未指定时按空查询返回。

文本 SHALL 表达同一制品状态、具体缺口和目标完成概况；不依赖 spinner 传递状态。

### Section: Semantic Delta 制品查询

status 及后续制品发现 SHALL 使用 semantic-delta 标识四分区语义差量。status SHALL 在对应制品上返回四分区输出范围和实际输出路径，以 semantic-delta 表达 tasks 缺失的差量依赖。

- proposal 与 design 已存在，差量和 .delta-noop 均缺失：semantic-delta 为 ready，tasks 为 blocked 且缺失依赖为 semantic-delta。
- 仅关系差量存在：状态在 semantic-delta 下列出实际关系文件，完成判定不要求 Element Contract 差量。

## REMOVED Sections

### Section: Templates Command

### Section: Schema Apply Block
