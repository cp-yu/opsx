---
entity: element-declaration
identity: section
kind: element
parent: element-contract
title: Section
definition: Section 是 Element Contract 中具有稳定 identity 的规范性语义单元，用于表达宿主 Element 在自身抽象层级上的一项可独立演进的职责、保证、约束或行为。它是业务规格的顶层大点：组内以自由形式完整表达该大点的内容，不限定表达载体，也不要求固定的子标题结构。
---

## MODIFIED Sections

### Section: 组内内容不受载体与结构限制

Section 正文 SHALL 以最能完整表达该大点语义的形式书写，SHALL NOT 被限定为固定载体，也 SHALL NOT 被要求提供固定子标题结构。

- 允许的载体包括散文、列表、表格、决策表、公式与输入输出依赖表、伪代码块、事件三元组、状态机、时序图或其它更能贴合语义的形式。
- 组内 MAY 使用自定子标题组织内容；子标题不构成稳定 identity，也不参与差量寻址。
- 规范 SHALL NOT 因缺少某类结构、某个子标题或某种载体而判定 Section 无效。

正文 SHALL 保留原文；规范关键词按 Markdown 正文文字判定，不把示例或链接标题当作承诺。Markdown 注释块中的 Section 和 Acceptance Case 标题不产生身份，不需解释块内 HTML 标签。
