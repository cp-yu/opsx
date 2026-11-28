---
entity: element-declaration
identity: apply-workflow
kind: element
parent: apply
title: Apply Workflow
definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
---

## MODIFIED Sections

### Section: Apply 准备阶段按覆盖状态分流

`xirang-apply-change` 的准备步骤 SHALL 在每次进入时（含恢复）从 `xirang status --change "<name>" --json` 读取每份绑定记录的覆盖状态，并在任何实现编辑前分流：覆盖为 missing 或 stale 时停止并返回 Propose；报告相关 drift 时停止并先与用户解决设计；全部为 current 且无相关 drift 时继续。模板 SHALL 指示用户在 Apply 中要求或裁定的设计修改先更新记录；改动局限于其点名的 Section 时，按 `.xirang/references/apply/design-revision.md` reference 完成定点修订后继续 Apply，否则由 Propose 更新 Change 与覆盖，然后重新进入 Apply。模板 SHALL NOT 在入口核对中自行重做覆盖检查，也 SHALL NOT 在交给 Review 前追加该核对；定点修订按 Propose 职责重新保存覆盖，不属于入口核对。

- **恢复时覆盖过期**

  - 恢复 Apply，status 报告某绑定记录为 stale
  - 模板停止在实现前，指示回到 Propose

- **覆盖均为当前**

  - status 报告全部绑定记录为 current 且无相关 drift
  - 模板继续既有准备与实现流程

- **局部裁定走定点修订**

  - Apply 中用户对一个 QUESTION 裁定采用较窄读法，修改只涉及一个 Section
  - 模板记录裁定，按定点修订 reference 改写该 Section 并重新保存覆盖，随后继续 Apply，不进入 Propose 整份流程
