---
entity: element-declaration
identity: agent-prompt-guidance
kind: element
parent: references-home
title: 质量协作指导
definition: 质量协作指导是 Apply、Quality 与 Archive 共用的工作协议表达。它独立承载基于证据的角色委派、Review/Opt/Seal 交付、诊断消费及 Git 恢复指引，使主 Agent 和内部角色按各自职责协作；角色完整定义由内部 Agent 制品承担，CLI 记录格式由确定性操作约束。
---

## ADDED Sections

### Section: 从契约出发的行为检查

Apply 与 Reviewer SHALL 从首次实现、首次修正和首次审查起，按完整用户承诺而非已有实现或测试确定预期。从用户起点追到可观察结果；对契约要求不同结果的入口，分别核对区分条件及其结果。组件各自成功不能代替连续行为成立：新项目生成的默认配置须能被项目自己的配置检查使用。

同一提示词片段 SHALL 仅供 Apply 和 Reviewer 使用。Apply 在 Implementation Discipline 前取得它，Reviewer 在输入与 HEAD 检查后、独立审查前取得它。两个工作面按预期行为、区分条件和可观察结果判断是否满足契约，不以提示词是否逐字相同判定。
