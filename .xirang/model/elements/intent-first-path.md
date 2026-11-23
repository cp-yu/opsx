---
entity: element-declaration
identity: intent-first-path
kind: element
parent: change-formation
title: Intent-first Path
definition: Intent-first Path 是 Change Formation 的路径之一：从用户意图出发，先形成 Change，再进入实现。Explore 澄清需要讨论的设计，Propose 基于充分确认的意图形成完整 Change；用户可在 Explore、Propose 与 Apply 之间切换，但开工要求完整 Change 及明确实施授权。
---

## Specification

### Section: 从用户意图出发

Intent-first Path SHALL 以尚待形成 Change 的用户意图为起点，并在项目实现前形成 Change。

- **用户提出新意图**
  - 目标实现尚未发生
  - Agent 先进入 Formation

### Section: 先由 Explore 形成 Change 雏形

设计尚需系统澄清时，Intent-first Path SHALL 通过 Explore 澄清意图、范围与影响，在满足 Explore 自身门禁时形成不持久化的 Design Summary。若已确认依据足以形成 Change，SHALL 不强制先执行 Explore 或另行接受 Summary。

### Section: 再由 Propose 形成完整 Change

Intent-first Path SHALL 通过 Propose 将已确认意图收成包含 Semantic Delta 与 Change Plan 的完整 Change；已有适用 Summary 时复用，没有 Summary 时直接核对当前设计依据与待确认决策。用户可随时切换或返回 Explore、Propose 或 Apply，无需上一阶段宣布完成；阶段切换 SHALL NOT 代替各阶段的动作授权、准备或校验。

### Section: Formation 后方可实现

对于 Intent-first Path，Apply SHALL 只在用户明确授权实施、整个 Change 的目标相关决策已解决、Delta 与 Plan 完整，且满足 Apply 入口要求时开始或恢复实现。SHALL NOT 要求另行接受整份 Change，也不允许对当前 Change 局部开工。

- **完整 Change 审阅后用户要求实施**
  - 用户未另行接受 Summary 或整份 Change，其他开工条件具备
  - 进入 Apply 并完成入口检查后开始实现。

- **只有设计确认**
  - 还有影响目标的待决事项，或未获明确实施授权
  - 项目实现不得开始。
