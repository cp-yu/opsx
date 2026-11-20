---
entity: element-declaration
identity: semantic-delta-entry
kind: element
parent: semantic-delta
title: Semantic Delta Entry
definition: Semantic Delta Entry 是 Semantic Delta 的组成单位。每个 Entry 由修改语、entity type 与 identity 构成：修改语确定应用方式，entity type 与 identity 共同确定作用对象；Entry 的 entity type 覆盖 Element Declaration、Section、Relationship、Element Kind、Relationship Kind 与 Authored View。
---

## Specification

### Section: 使用统一修改语

Semantic Delta Entry SHALL 使用 ADDED、MODIFIED 或 REMOVED；ADDED 与 MODIFIED SHALL 携带对应实体的完整目标内容，REMOVED SHALL 只声明 entity type 与 identity。

- **修改规范性实体**

  - 一个现有实体在目标状态中内容变化
  - MODIFIED Entry 直接声明其完整目标态而不叙述变化过程

- **新增 element**
  - delta 在 `ADDED` 中声明 element
  - payload SHALL 包含 stable identity、kind、parent、title、definition 与完整目标 metadata
  - identity SHALL 不存在于 Formal Model

- **修改 parent**
  - `MODIFIED element` 的 target parent 与 Formal Model 不同
  - Target SHALL 保持 stable element identity
  - validation SHALL 重新检查 containment 与 Metamodel constraints

### Section: 以实体粒度作用

Entry SHALL 作用于 Element Declaration、Section、Relationship、Element Kind、Relationship Kind 或 Authored View；同一 entity type 与 identity 在一个 Delta 中 SHALL NOT 存在冲突操作。

- **检测冲突操作**

  - 同一实体在一个 Delta 中出现互相冲突的 Entries
  - CLI 拒绝该 Delta

### Section: 限制 Relationship 操作

Relationship Entry SHALL 只使用 ADDED 或 REMOVED，因为其有向 source-kind-target 全部内容就是 identity。

- **改变 Relationship**

  - 目标状态需要不同的 Relationship 三元组
  - Delta 移除旧三元组并新增新三元组

### Section: 保持 Relationship 三元组唯一

Relationship identity SHALL 为 `(source elementId, relationship kind, target elementId)`，同一 tuple SHALL 最多存在一条 relationship；endpoint 或 kind 变化 SHALL 使用 `REMOVED + ADDED`。

- **重复三元组被拒绝**

  - 同一 `{source, kind, target}` 在一个 Delta 中重复
  - validation SHALL 拒绝该重复并保持旧三元组不变

### Section: 将 Acceptance Case 变化归入 Section

Acceptance Case 的新增、修改或移除 SHALL 由宿主 Section Entry 的完整目标内容表达。

- **修改 Section 的验收行为**

  - Change 改变一个 Section 的 Acceptance Cases
  - Delta 使用 MODIFIED Section 而不创建独立 Acceptance Case Entry

### Section: 省略的属性不得存在于目标态

ADDED 与 MODIFIED 声明实体完整目标态时，omitted optional 直接属性 SHALL NOT 存在于 Target Model。

- **MODIFIED 省略可选属性**

  - MODIFIED Element Declaration 未声明某个可选字段
  - Target Model 中该字段 SHALL 不存在

### Section: 作用于 Element Contract 的 Entry 以 Section 为对象

Element Contract Entry SHALL 以 Section 为粒度，而不是整份 Contract。

- **修改 Contract 中一项语义**

  - Change 只改变一个 Section
  - Delta 只寻址该 Section 的 identity 与完整目标内容

操作与 identity 在输入层判定；新增、修改映射到完整目标 Section 后 SHALL 按 Formal 的正文规则校验关键词，不重查未改动 Section。删除只声明 identity，无目标正文；完整目标的结构与引用校验不因此缩小。
