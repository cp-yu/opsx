---
entity: element-declaration
identity: apply-workflow
kind: element
parent: apply
title: Apply Workflow
definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
---

## MODIFIED Sections

### Section: Apply 完成时输出 archive 指引

Apply 在所有目标及 Required Corrections 完成、Seal 有效且仅获 Apply 授权时，SHALL 在汇总末尾给出标准归档入口：提示调用 `xirang-archive-change` skill，并标出目标 Change 名。指引由 `.xirang/references/apply/output.md` 与交接决策表一并交付，不列工具专属快捷命令，不自行启动 Archive。用户已授权归档时按 Archive 的门禁进入，不重复询问；没有有效 Seal 时不宣布默认归档就绪，也不进入默认 Archive。
