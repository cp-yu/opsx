---
entity: element-declaration
identity: instruction-loader
kind: element
parent: deterministic-operations
title: Instruction Loader
definition: Instruction Loader 是制品写作指导与 Change 上下文的加载能力。它独立承载写作指导源文件读取、制品依赖与完成状态加载，将静态指导供工作面文件投影、动态状态供 status 查询；不生成混合当前配置、状态和静态提示词的指令响应，也不承担目标语义创作。
---

## Specification

### Section: Change Context Loading

系统 SHALL 加载结合 graph 与完成状态的 change context。

- **Load context for existing change**
  - 对既有 change 调用 `loadChangeContext`
  - 系统返回带 graph、completed set、schema name 与 change info 的 context

- **Load context for non-existent change directory**
  - 对不存在的 change 目录调用 `loadChangeContext`
  - 系统返回带空 completed set 的 context

- **Load context with built-in definition**
  - 对既有 change 加载 context，其目录含写有其他 schema 的 `.xirang.yaml`
  - 系统使用内置 Change 制品定义，不读取 Change 元数据，也不加载任何用户或自定义定义

### Section: Status Formatting

系统 SHALL 将 change status 格式化为可读输出。

- **Mixed completion status**
  - 部分 artifacts 完成
  - status 显示 completed 为 "done"、ready 为 "ready"、blocked 为 "blocked"

- **Blocked artifact details**
  - artifact 被阻塞
  - status 显示哪些 dependencies 缺失

- **All artifacts completed**
  - all artifacts are completed
  - status shows all artifacts as "done"

- **Include output paths**
  - status is formatted
  - each artifact shows its output path pattern

### Section: Artifact current state projection

制品状态加载 SHALL 将 completion detection、实际 output paths 与可选 completion marker 投影到 status --change 的 artifact 数据，不嵌入文件正文。已有输出只提供 canonical 路径；marker 存在时报告其路径与 present: true，不存在时仍保留预期路径与 present: false。这些状态 SHALL 独立于静态定义、模板和配置数据，模板不负责计算当前磁盘状态。

### Section: 向工作面交付静态制品指导

制品定义、写作指导与模板 SHALL 从各制品的写作指导源文件投影到 skill/reference，供工作流按当前制品需要读取。semantic-model 的四分区差量制品 ID 为 semantic-delta，其完整静态指导交付到项目根 `.xirang/references/artifacts/semantic-delta.md`；Propose、Snack 及共享 Delta 编写入口读取该文件，并通过 `xirang config project --artifact semantic-delta` 获取适用配置。

静态交付 SHALL 不嵌入某个 Change 的实时完成状态或当前项目配置；这些数据分别由 status --change 与 config project 获取。写作指导加载失败 SHALL 保留带路径的具体诊断，不静默交付缺失指导。

- 生成 Propose/Snack 工作面：差量指导入口指向可读的 `.xirang/references/artifacts/semantic-delta.md`，配置查询使用同名制品 ID。

### Section: 制品写作指导加载

系统 SHALL 按 Change 制品定义中每个制品的 `guidance` 路径，从安装包内 `guidance/` 读取该制品的写作指导源文件：YAML frontmatter 为制品的 FileDefinition，正文为写作指导与模板。路径 SHALL 以 Node.js path API 相对安装包内的指导目录解析，在 Windows、macOS、Linux 上一致。

- **加载制品写作指导**
  - 定义中的每个制品都有可读的写作指导源文件
  - 系统得到该制品的 FileDefinition、写作指导与模板

- **写作指导文件缺失**
  - `guidance` 指向的文件不存在
  - 系统抛出指明制品与路径的错误，不交付缺失指导
