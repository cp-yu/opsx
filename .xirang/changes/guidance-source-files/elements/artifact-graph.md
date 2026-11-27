---
operation: MODIFIED
entity: element-declaration
identity: artifact-graph
kind: element
parent: deterministic-operations
title: Artifact Graph
definition: Artifact Graph 定义 Change 制品推进使用的制品依赖图模型：内置 Change 制品定义的加载与校验、构建顺序计算、完成状态检测、ready/blocked 查询与完成检查。它只描述制品、产出位置与依赖，不承载 Agent 写作指导或 Apply 门槛。
---

## ADDED Sections

### Section: Change 制品定义加载

系统 SHALL 仅从安装包内的 `definitions/change-artifacts.yaml` 加载 Change 制品定义；项目目录与用户数据目录 SHALL NOT 参与查找、覆盖或 shadowing。路径 SHALL 以 Node.js path API 相对安装包根构造，在 Windows、macOS、Linux 上一致，不依赖硬编码分隔符。定义 SHALL 仅包含各制品的 `id`、产出位置 `generates`、可选完成标记 `completionMarker`、依赖 `requires` 及写作指导路径 `guidance`；Agent 写作指导、模板与 Apply 门槛不在定义中。定义的字段格式由格式校验 schema 检查。

- **合法定义被加载**
  - 定义文件包含全部必填字段
  - 系统返回含全部制品与依赖的 ArtifactGraph

- **缺少必填字段被拒绝**
  - 某制品缺少 `generates` 或 `guidance`
  - 系统抛出指明制品与字段路径的错误

- **依赖成环被拒绝**
  - 定义包含循环依赖
  - 系统抛出列出成环制品 ID 的错误

- **非法依赖引用被拒绝**
  - 某制品的 `requires` 引用不存在的制品 ID
  - 系统抛出标识非法引用的错误

- **重复制品 ID 被拒绝**
  - 定义包含多个相同 ID 的制品
  - 系统抛出标识重复 ID 的错误

- **项目或用户目录不参与加载**
  - 项目 `.xirang/` 或用户数据目录中存在同名定义文件
  - 系统仍加载安装包内的定义

## MODIFIED Sections

### Section: Semantic Model 制品图

内置 Change 制品定义 SHALL 使用 proposal、semantic-delta、design、tasks 四个制品 ID。proposal 无前置依赖；semantic-delta 与 design 依赖 proposal；tasks 依赖 semantic-delta 与 design。

semantic-delta SHALL 表达完整四分区 Semantic Delta，输出匹配 `{elements,metamodel,relationships,views}/**/*`，无语义差量时的完成标记为 .delta-noop。状态、ready/blocked 与缺失依赖 SHALL 使用同一制品 ID；所有分区均可独立构成差量，不把 semantic-delta 限于 Element Contracts。

- proposal 完成后：semantic-delta 与 design 可推进；只有 design 完成时，tasks 仍等待 semantic-delta。
- Change 只有 relationships 或 views 差量：semantic-delta 按输出存在性判为完成。
- 四分区无输出且有 .delta-noop：semantic-delta 完成；四分区和标记都缺失：未完成。
- status JSON 使用 semantic-delta 标识该制品，指向相同四分区输出。

## REMOVED Sections

### Section: Schema Loading

### Section: Schema Directory Structure
