---
entity: element-declaration
identity: explore-brainstorming
kind: element
parent: design-exploration
title: Explore Brainstorming
definition: Explore Brainstorming 定义 Explore 的设计澄清流程：通过项目证据、一次一问、方案比较和分段确认完善中间设计，委托必要的可行性实验并维护设计记录，交付 Design Summary。它不承担完整 Change 成文或正式项目实现。
---

## ADDED Sections

### Section: Explore 设计循环与总结关口的指导分配
`xirang-explore` SHALL 在 skill 正文中承载设计循环（Design loop：理解问题、主动澄清缺口、分段确认适用机制或设计部分、评估可行性、按测试质量指导设计验证）以及已有 Change 的捕获规则，进入 Explore 即可使用，不另读设计指南。总结关口与交接由项目根 `.xirang/references/explore/summary.md` 承载，Agent 准备输出 Design Summary 时读取；讨论中途或中途切换阶段时不读取。

Explore 指导 SHALL NOT 暗示 Explore 可直接编写完整 Change 或落实正式项目；需要完整 Change 时以 `xirang-propose` 逻辑名称路由，记录维护与委托实验按各自角色协议执行。

- **讨论中途不读取总结关口**
  - Explore 正在逐段确认设计，尚未准备输出 Design Summary
  - Agent 仅依据 skill 正文推进，不读取 `explore/summary.md`

- **准备总结时读取总结关口**
  - 适用设计已逐段确认，Agent 准备输出 Design Summary
  - Agent 读取 `explore/summary.md` 并按其总结关口检查后再呈现 Summary

提示词 SHALL 在组合后的上下文中保持精简；在适用位置表达关键判断与边界，复用已有规则，不将同一原则在各阶段重复展开，也不把每个例子或推论都变成独立指令。

## MODIFIED Sections

### Section: Explore 使用 todo 跟踪流程

`xirang-explore` 的 skill 正文 SHALL 在 todo 工具可用时要求：读取项目 context 前创建唯一的 brainstorming checklist，覆盖 context、适用的 visual decision、一次一问、方案比较、分段确认、自查、Summary 审查与交接，并在每个适用阶段完成时更新。该 checklist 只表示对话流程进度，不授权 main explore agent 创建、编辑或删除项目文件。

## REMOVED Sections

### Section: Explore 通过 referenceFiles 暴露行为引导
