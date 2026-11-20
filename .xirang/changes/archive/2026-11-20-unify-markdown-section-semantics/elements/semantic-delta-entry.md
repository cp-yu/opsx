---
entity: element-declaration
identity: semantic-delta-entry
kind: element
parent: semantic-delta
title: Semantic Delta Entry
definition: Semantic Delta Entry 是 Semantic Delta 的组成单位。每个 Entry 由修改语、entity type 与 identity 构成：修改语确定应用方式，entity type 与 identity 共同确定作用对象；Entry 的 entity type 覆盖 Element Declaration、Section、Relationship、Element Kind、Relationship Kind 与 Authored View。
---

## MODIFIED Sections

### Section: 作用于 Element Contract 的 Entry 以 Section 为对象

Element Contract Entry SHALL 以 Section 为粒度，而不是整份 Contract。

- **修改 Contract 中一项语义**

  - Change 只改变一个 Section
  - Delta 只寻址该 Section 的 identity 与完整目标内容

操作与 identity 在输入层判定；新增、修改映射到完整目标 Section 后 SHALL 按 Formal 的正文规则校验关键词，不重查未改动 Section。删除只声明 identity，无目标正文；完整目标的结构与引用校验不因此缩小。
