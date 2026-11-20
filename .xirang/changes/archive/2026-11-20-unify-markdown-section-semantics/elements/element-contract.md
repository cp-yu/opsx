---
entity: element-declaration
identity: element-contract
kind: element
parent: hierarchical-elements
title: Element Contract
definition: Element Contract 定义 Element 在一个确定模型状态中、其自身抽象层级上的完整规范性语义。它以该模型状态自身为视角，描述 Element 承担的职责、提供的保证、遵循的约束与表现的行为，只包含在该状态下成立的语义，不包含相对于其他模型状态的变更叙述。
---

## MODIFIED Sections

### Section: 使用规范 Contract 结构

Element Contract 正文 SHALL 仅包含 `## Specification`，其下以 `### Section:` 与可选的 `#### Acceptance Case:` 表达规范性语义；Element 的完整描述性概念语义 SHALL 由 Declaration Definition 承载。Section 正文内部 SHALL NOT 受载体、结构或子标题形式限制。

Formal 与 Delta SHALL 按相同 Markdown 结构读取同一 Section 及其 Acceptance Cases；注释、围栏等字面示例不产生结构。写入后回读的结构与预览一致，Formal 正文保留作者的 Markdown 原文。

#### Acceptance Case: 校验 Contract 单元

- **WHEN** 正文包含 Specification 之外的结构内容
- **THEN** CLI 报告验证错误
