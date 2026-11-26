---
entity: element-declaration
identity: tasks-document
kind: element
parent: change-plan
title: Tasks Document
definition: Tasks Document 是 Change Plan 中安排执行步骤与验证检查的文档。它帮助 Agent 生产与执行 Semantic Delta，不独立定义目标语义。
---

## MODIFIED Sections

### Section: 任务粒度对齐规范容器

`tasks.md` SHALL 从目标 Contract 的 Sections、适用边界和关键验收案例核对实施目标及验证方向是否遗漏；多个规范细节同属一个可观察目标时 SHALL 合并说明，不为每个 Section、边界项或 Acceptance Case 机械创建任务或可执行 Check。每个目标 SHALL 有一条或多条 Contract Section 引用，指向它兑现的 Section，并以一条验证方向覆盖这些 Section 的行为、边界与可观察结果。本 Change Semantic Delta 中需要实现的 ADDED、MODIFIED 或 REMOVED Section SHALL 各被至少一个目标引用；被整体移除且在 Formal 模型中有 Contract 的 Element，SHALL 至少有一个目标引用其 Formal Contract 中的某个 Section。覆盖以本 Change 的 Semantic Delta 为界，不扩展到 Delta 之外未修改的 Contract。引用 SHALL 帮助定位目标语义，不以引用数量代替语义覆盖检查。

- **目标包含边界与例外**
  - Contract 明确条件、边界或例外
  - 对应目标的验证方向 SHALL 覆盖这些结果，不遗漏关键分支

- **一个目标兑现多个 Section**
  - 同一可观察目标需要两个 Element 的 Section 共同兑现
  - 该目标 SHALL 引用这两个 Section，并以一条验证方向覆盖它们，不因 Section 数量拆成两个目标

- **Delta Section 无需实现**
  - 某个 MODIFIED Section 只澄清措辞，不改变需要实现的行为
  - 该 Section MAY 不被任何目标引用；Propose 在审阅中说明原因
