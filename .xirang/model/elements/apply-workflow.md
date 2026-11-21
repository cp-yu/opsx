---
entity: element-declaration
identity: apply-workflow
kind: element
parent: apply
title: Apply Workflow
definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
---

## Specification

### Section: Apply 模板 SHALL 处理中间验证状态

`xirang-apply-change` 技能模板 SHALL 对 `needs_review` 和 `needs_optimize` 状态提供正确分支，无缝进入相应 Quality 阶段。

- **needs_review 状态进入 Review**

  - `status --change <name>` 返回 `state: 'needs_review'`
  - 模板 SHALL 指示 Agent 委托 clean-context Reviewer，并保存 commit-bound opinion
  - SHALL NOT 中断流程或要求用户手动触发

- **needs_optimize 状态进入 Opt 处置与 Seal**

  - `status --change <name>` 返回 `state: 'needs_optimize'`
  - 协调者 SHALL 默认委托独立只读 Opt 发现机会，再决定授权实施或停止，记录真实交付并在满足累计独立 Review 后完成 Seal
  - SHALL NOT 强制 Opt 产生改动，也 SHALL NOT 中断流程或要求用户手动触发

- **Dashboard 分类标签不声称完成**

  - Dashboard 展示 task 全部完成的 change
  - 分类标签 SHALL 显示为 "Tasks Done" 而非 "Completed Changes"

### Section: Apply Phase 0 SHALL 执行 pending Checks

每个目标或 Required Correction 均 SHALL 先对照适用 Contract 检查当前行为和已有测试，再依据目标级验证方向、代码和现有证据选择具体动作。行为或代码改变时，适用时在修改前取得行为未满足的可信证据，实施后重跑同一行为检查，不制造假 RED（如语法错误、错误路径或损坏 fixture）。修正缺陷时，除重跑触发检查，还须按契约验证受影响行为。只通过原检查不能作为完成依据。

工作流按行为风险选择复用、修改、增加、删除或一次性验证。非运行时制品需要最终状态证据，不人为制造失败；配置、schema、生成模板、工作流和 Agent 指令模板默认有行为消费者，除非已有无消费者证据。适用验证通过后才更新目标或 Required Correction 的 checkbox，不把文件清单、命令和执行输出写回任务。

### Section: Apply 完成时输出 archive 指引

Apply 阶段在所有 task 完成且 Seal 通过后，SHALL 显式输出下一步操作指引，引导用户进入归档。Seal 返回有效且绑定 commit 对象存在时，apply SHALL 在汇总输出末尾给出 archive-ready call-to-action；指引 SHALL 引用 archive workflow 的工具适配 invocation，不在 workflow 模板 source text 中硬编码特定工具的 archive 调用语法。

### Section: Apply 完成全部 Tasks 后统一进入 Change 级 Review

`xirang-apply-change` workflow SHALL 将每个目标作为实施与验证闭环；单个目标完成 SHALL NOT 触发 Review、Optimization 或 workflow handoff。全部未完成目标与 Required Corrections 完成后 SHALL 进入 Change-level Review；普通实现与基线 Review 产生的修正 SHALL 在 recovery 完成后重新接受 Change-level Review；Optimization 的累计保留改动 SHALL 在 Seal 前独立 Review，按影响选择全量或增量，允许累计多批后审查；Seal 证据缺口须补齐，基线缺陷修复必须针对性独立 Review，不强制每项优化重做整 Change Review。

- **普通目标完成不提前切换阶段**
  - 一个目标的实际验证已通过并勾选
  - Apply SHALL 保持 Phase 0，直到全部目标与 Required Corrections 完成

- **全部完成后统一 Review**
  - 所有目标与 Required Corrections 已完成
  - Apply SHALL 进入一次 Change-level Review

- **修正后重新 Review**
  - 普通实现的 Review 或 Seal 失败产生 Required Corrections
  - recovery 完成
  - 修改后的 Change 状态 SHALL 重新接受 Change-level Review
