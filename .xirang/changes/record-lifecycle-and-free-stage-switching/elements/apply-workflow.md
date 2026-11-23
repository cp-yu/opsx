---
entity: element-declaration
identity: apply-workflow
kind: element
parent: apply
title: Apply Workflow
definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
---

## ADDED Sections

### Section: Apply 准备阶段按覆盖状态分流

`xirang-apply-change` 的准备步骤 SHALL 在每次进入时（含恢复）从 `xirang status --change "<name>" --json` 读取每份绑定记录的覆盖状态，并在任何实现编辑前分流：覆盖为 missing 或 stale 时停止并返回 Propose；报告相关 drift 时停止并先与用户解决设计；全部为 current 且无相关 drift 时继续。模板 SHALL 指示用户在 Apply 中要求的设计修改先更新记录，再由 Propose 更新 Change 与覆盖，然后重新进入 Apply。模板 SHALL NOT 在 Apply 内重做覆盖检查，也 SHALL NOT 在交给 Review 前追加该核对。

- **恢复时覆盖过期**

  - 恢复 Apply，status 报告某绑定记录为 stale
  - 模板停止在实现前，指示回到 Propose

- **覆盖均为当前**

  - status 报告全部绑定记录为 current 且无相关 drift
  - 模板继续既有准备与实现流程

### Section: Worktree 隔离保留绑定记录

首次选择 Worktree 隔离时，SHALL 将源工作区 status 列出的每份绑定 Record 纳入 Change 传递集合，不依赖 Git 是否将其列为变更或忽略。只复制属于目标 Change 的活动 Records。SHA-256 与状态验证 SHALL 覆盖这些文件；清理源工作区或开始实现前，重新查询源与 Worktree，逐项比较与源快照中的绑定文件名、覆盖及 drift 状态。不同则停止；目标没有 `records` 字段只表示空集合，不等于已验证。既有源清理规则不删除与源 HEAD 一致的文件。

- **仅传递 Change 制品而漏传 Record**

  - 源有一份已绑定且 current 的 Record，Worktree 只有 Change 制品及其覆盖凭据
  - 两边的绑定集合不同，停止，不清理源也不开始实现；复制该 Record 后重新检查。
