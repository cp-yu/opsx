---
entity: element-declaration
identity: artifact-graph
kind: element
parent: deterministic-operations
title: Artifact Graph
definition: Artifact Graph 定义 Change 制品推进使用的制品依赖图模型：内置 Change 制品定义的加载与校验、构建顺序计算、完成状态检测、ready/blocked 查询与完成检查。它只描述制品、产出位置与依赖，不承载 Agent 写作指导或 Apply 门槛。
---

## Specification

### Section: Build Order Calculation

系统 SHALL 计算 artifacts 的合法拓扑构建顺序。

- **Linear dependency chain**
  - artifacts 形成线性链（A → B → C）
  - getBuildOrder() 返回 [A, B, C]

- **Diamond dependency**
  - artifacts 形成菱形依赖（A → B, A → C, B → D, C → D）
  - getBuildOrder() 在 B 与 C 前返回 A，D 最后

- **Independent artifacts**
  - artifacts have no dependencies
  - getBuildOrder() returns them in a stable order

### Section: State Detection

系统 SHALL 通过扫描 filesystem 检测 artifact 完成状态。

- **Simple file exists**
  - artifact 生成某文件且该文件存在
  - artifact 被标记为 completed

- **Glob pattern with files**
  - artifact 生成 glob pattern 且目录包含匹配文件
  - artifact 被标记为 completed

- **Completion marker exists**
  - glob artifact 声明 `completionMarker` 且该文件存在
  - artifact SHALL 标记为 completed，即使 glob 没有匹配文件

- **Missing change directory**
  - change 目录不存在
  - 全部 artifacts 标记为未完成（空状态）

- **Simple file missing**
  - artifact 生成 "proposal.md" 且该文件不存在
  - artifact 不标记为 completed

- **Glob pattern empty**
  - an artifact generates `{elements,metamodel,relationships,views}/**/*` and all four delta partition directories are empty or missing
  - the artifact is not marked as completed（除非 completionMarker 存在）

### Section: Ready Artifact Query

系统 SHALL 识别哪些 artifacts 已可创建。

- **Root artifacts ready initially**
  - 没有 artifacts 完成
  - getNextArtifacts() 返回无依赖的 artifacts

- **Blocked artifacts excluded**
  - artifact 有未完成的依赖
  - getNextArtifacts() 不包含该 artifact

- **Dependent artifact becomes ready**
  - an artifact's dependencies are all completed
  - getNextArtifacts() includes that artifact

### Section: Completion Check

系统 SHALL 确定 graph 中全部 artifacts 何时完成。

- **All complete**
  - graph 中全部 artifacts 在 completed set
  - isComplete() 返回 true

- **Partially complete**
  - some artifacts in the graph are not completed
  - isComplete() returns false

### Section: Blocked Query

系统 SHALL 识别哪些 artifacts 被阻塞并返回其全部未满足依赖。

- **Artifact blocked by multiple dependencies**
  - artifact C 依赖 A 与 B 且只有 A 完成
  - getBlocked() 返回 `{ C: ['B'] }`

- **Artifact blocked by single dependency**
  - artifact B requires artifact A and A is not complete
  - getBlocked() returns `{ B: ['A'] }`

- **Artifact blocked by all dependencies**
  - artifact C requires A and B, and neither is complete
  - getBlocked() returns `{ C: ['A', 'B'] }`

### Section: Semantic Model 制品图

内置 Change 制品定义 SHALL 使用 proposal、semantic-delta、design、tasks 四个制品 ID。proposal 无前置依赖；semantic-delta 与 design 依赖 proposal；tasks 依赖 semantic-delta 与 design。

semantic-delta SHALL 表达完整四分区 Semantic Delta，输出匹配 `{elements,metamodel,relationships,views}/**/*`，无语义差量时的完成标记为 .delta-noop。状态、ready/blocked 与缺失依赖 SHALL 使用同一制品 ID；所有分区均可独立构成差量，不把 semantic-delta 限于 Element Contracts。

- proposal 完成后：semantic-delta 与 design 可推进；只有 design 完成时，tasks 仍等待 semantic-delta。
- Change 只有 relationships 或 views 差量：semantic-delta 按输出存在性判为完成。
- 四分区无输出且有 .delta-noop：semantic-delta 完成；四分区和标记都缺失：未完成。
- status JSON 使用 semantic-delta 标识该制品，指向相同四分区输出。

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
