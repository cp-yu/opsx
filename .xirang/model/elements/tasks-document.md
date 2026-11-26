---
entity: element-declaration
identity: tasks-document
kind: element
parent: change-plan
title: Tasks Document
definition: Tasks Document 是 Change Plan 中安排执行步骤与验证检查的文档。它帮助 Agent 生产与执行 Semantic Delta，不独立定义目标语义。
---

## Specification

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

### Section: Tasks 按 TDD 闭环组织

`tasks.md` 的每个目标 SHALL 有可理解的完成边界和验证方向；多个实现面共同交付同一目标时 SHALL 作为一个目标呈现，不按文件、组件、Section 或 Acceptance Case 数量机械拆分。任务仅在用户明确要求先后次序时 SHALL 按该顺序排列；该要求 SHALL 同时出现在 `proposal.md` 或 `design.md` 至少一处，若约束目标行为或数据状态也 SHALL 进入相应 Contract。通常的技术实施顺序和依赖 SHALL 由 Apply 决定，不因任务排列被误认为用户要求。

- **行为横跨多个实现面**
  - 同一目标需要 CLI、提示词、生成面及测试共同完成
  - tasks SHALL 将其作为一个目标；Apply 负责形成可验证的实施闭环

- **用户明确要求先后次序**
  - 目标 A 须先于目标 B
  - tasks SHALL 将 A 排在 B 前面，Apply SHALL 遵守该约束

- **无指定次序**
  - tasks 列出多个目标而用户未要求顺序
  - Apply MAY 根据代码和测试现状安排实施顺序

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

### Section: Checks 按可观察行为组织

`tasks.md` SHALL 使用目标级完成状态记录进度：只有目标的适用行为已实现、验证方向获得实际证据时 Apply 才 SHALL 标记完成；不得以勾选代替证据，也不向 tasks 回填实施文件、测试动作、命令或输出。Apply SHALL 按当前测试选择复用、修改、新增、删除或一次性验证，采用能检验目标行为的适当测试边界；不把规格句数或 Acceptance Case 数量机械转换为测试数量。无需新增持久化逐项测试日志；独立 Review SHALL 基于当前实现和可复现证据取证，Quality 的结论摘要 SHALL NOT 冒充原始测试输出。

- **完成目标**
  - 实施与适用验证实际通过
  - Apply 勾选该目标，不在 tasks 中补写测试命令或执行日志

- **证据不足**
  - 只有完成声明或 Quality 摘要，无可复现的行为验证依据
  - 目标 SHALL 保持未完成
