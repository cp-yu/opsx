---
entity: element-declaration
identity: tasks-document
kind: element
parent: change-plan
title: Tasks Document
definition: Tasks Document 是 Change Plan 中安排执行步骤与验证检查的文档。它帮助 Agent 生产与执行 Semantic Delta，不独立定义目标语义。
---

## MODIFIED Sections

### Section: Tasks 安排执行与验证

`tasks.md` SHALL 在形成 Change 时列出与用户达成一致的实施目标；每个目标引用它交付的 Element Contract Section，并有一条 Verify。目标的验收依据是所引 Section 加 Verify：目标语义由所引 Contract 承载，任务中不另写一套行为定义；行为缺失时先补 Contract。Verify SHALL NOT 重述所引 Contract，只写 Contract 本身回答不了的内容：该目标负责所引 Section 的哪一部分；本 Change 带来的变化，包括移除后不再出现的结果、迁移与兼容退出及必须保持不变的行为；单个 Section 看不出的组合结果或验证环境。Verify SHALL NOT 比所引 Contract 更窄、更宽或与之矛盾。`tasks.md` SHALL NOT 要求 Propose 预列具体实现或测试文件、测试动作、测试层级、命令、用例拆分及细排的实施操作；这些由 Apply 结合当前项目状态确定。`proposal.md`、`design.md` 与 `tasks.md` SHALL 分别承载范围、关键决策与目标验证，不机械重复目标描述。

- **目标已确认**
  - Propose 形成 Change Plan
  - tasks 标识待实现目标、所引 Section 与 Verify，不把具体测试手段提前固定

- **目标语义不完整**
  - Verify 涉及尚未写入 Contract 的行为
  - Propose SHALL 先修正目标 Contract，不以 tasks 补足规范

- **Verify 与所引 Contract 矛盾**
  - 所引 Section 要求配置的模板不可读时报告错误，Verify 却写成回退到内置模板
  - SHALL 修正 Verify 使其与 Contract 一致，不以 Verify 改变目标语义

- **移除的行为**
  - 目标引用的 REMOVED Section 已不在目标 Contract 中
  - Verify SHALL 写出该行为不再出现的可观察结果

### Section: 任务粒度对齐规范容器

`tasks.md` SHALL 从本 Change Semantic Delta 的 Sections 核对实施目标是否遗漏；多个规范细节同属一个可观察目标时 SHALL 合并说明，不为每个 Section、边界项或 Acceptance Case 机械创建任务或可执行 Check。每个目标 SHALL 有一条或多条 Contract Section 引用，指向它交付的 Section，并只有一条 Verify。本 Change Semantic Delta 中需要实现的 ADDED、MODIFIED 或 REMOVED Section SHALL 各被交付它的目标引用；被整体移除且在 Formal 模型中有 Contract 的 Element，SHALL 至少有一个目标引用其 Formal Contract 中的某个 Section。覆盖以本 Change 的 Semantic Delta 为界，不扩展到 Delta 之外未修改的 Contract。引用是目标验收依据的一部分；所引 Section 的条件、边界与例外由该 Section 承载，Verify 不重复列出。引用 SHALL 帮助定位目标语义，不以引用数量代替语义覆盖检查。

- **目标包含边界与例外**
  - Contract 明确条件、边界或例外
  - 交付该 Section 的目标 SHALL 引用它；这些结果作为验收依据由所引 Section 承载，Verify 不重复列出

- **一个目标兑现多个 Section**
  - 同一可观察目标需要两个 Element 的 Section 共同兑现
  - 该目标 SHALL 引用这两个 Section 并只有一条 Verify，不因 Section 数量拆成两个目标

- **Delta Section 无需实现**
  - 某个 MODIFIED Section 只澄清措辞，不改变需要实现的行为
  - 该 Section MAY 不被任何目标引用；Propose 在审阅中说明原因
