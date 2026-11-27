## Goals

- [x] G1: 静态指导由 Markdown 源文件组装，各工具生成的工作面内容不变
  - Contract: `agent-workbench-projection` / Section "指导源文件与组装"
  - Contract: `instruction-loader` / Section "制品写作指导加载"
  - Contract: `instruction-loader` / Section "向工作面交付静态制品指导"
  - Contract: `instruction-loader` / Section "Template Loading"
  - Contract: `change-artifacts` / Section "结构化文件定义"
  - Contract: `references-home` / Section "Business Logic"
  - Verify: 一次性比较迁移前后所有支持工具的完整同步结果，skill、内部 Agent 与 reference 逐文件逐字节一致；安装包安装后可完成同步；不再从 `schemas/<name>/templates/` 读取模板。

- [x] G2: 制品定义只描述制品与依赖，Apply 门槛由 status 固定表达
  - Contract: `artifact-graph` / Section "Change 制品定义加载"
  - Contract: `artifact-graph` / Section "Semantic Model 制品图"
  - Contract: `artifact-graph` / Section "Schema Loading"
  - Contract: `artifact-graph` / Section "Schema Directory Structure"
  - Contract: `artifact-workflow-commands` / Section "Apply 门槛与目标进度"
  - Contract: `artifact-workflow-commands` / Section "Status Command"
  - Contract: `quality-aware-instructions` / Section "联合目标与 Quality 判定推进状态"
  - Contract: `artifact-workflow-commands` / Section "Schema Apply Block"
  - Contract: `artifact-workflow-commands` / Section "Semantic Delta 制品查询"
  - Verify: 本仓库现有 Change 的 status 输出（state、applyRequires、goals、gaps、artifacts）与改动前一致；不再从 schema 目录加载定义，也不再读取 `apply` 块。

- [x] G3: 命令帮助统一为 `--help`，只说明调用方式与输入
  - Contract: `cli` / Section "命令帮助"
  - Contract: `cli` / Section "Semantic Delta 制品身份"
  - Contract: `cli` / Section "提供 model-driven authoring help"
  - Contract: `quality-cli-gate` / Section "协议说明的单一来源与投影"
  - Contract: `authoring-help` / Section "文件级 authoring help"
  - Verify: 覆盖顶层与每个命令组；Apply 的 Quality reference 内容不变，已有 Opt 时拒绝澄清的运行时诊断保留原提示、`--help` 不复述；`help authoring` 及其 Relationship Kinds 投影不再出现。

- [x] G4: 退役工作流选择与检查入口
  - Contract: `artifact-workflow-commands` / Section "单一内置 Change 制品定义"
  - Contract: `artifact-workflow-commands` / Section "Templates Command"
  - Contract: `instruction-loader` / Section "Change Context Loading"
  - Contract: `schema-commands` / Section "Built-in Schema validation"
  - Contract: `schema-resolution` / Section "Built-in Schema binding"
  - Verify: 文档、补全与生成工作面不再引用已删除的命令与选项；`schema which`、`schema validate`、`schemas`、`templates`、`--schema` 与 Change 元数据绑定行为不再出现；损坏的制品定义不阻止创建目录，但阻止读取制品状态并提供定位诊断。

- [x] G5: 删除无消费方的配置提示词投影
  - Contract: `change-archive` / Section "Archive 通过有效配置消费 git 配置"
  - Contract: `change-archive` / Section "Archive 通过 projection 消费 git 配置"
  - Contract: `quality-writeback` / Section "回写内容遵循 runtime projection"
  - Verify: 缺少 Git 策略时能从有效配置取得默认值，显式策略继续生效；生成工作面不变，运行时配置提示词拼装及依赖它的回写散文行为不再出现。
