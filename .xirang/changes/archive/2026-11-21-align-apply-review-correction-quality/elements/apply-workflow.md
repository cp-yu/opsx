---
entity: element-declaration
identity: apply-workflow
kind: element
parent: apply
title: Apply Workflow
definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
---

## MODIFIED Sections

### Section: Apply Phase 0 SHALL 执行 pending Checks

每个目标或 Required Correction 均 SHALL 先对照适用 Contract 检查当前行为和已有测试，再依据目标级验证方向、代码和现有证据选择具体动作。行为或代码改变时，适用时在修改前取得行为未满足的可信证据，实施后重跑同一行为检查，不制造假 RED（如语法错误、错误路径或损坏 fixture）。修正缺陷时，除重跑触发检查，还须按契约验证受影响行为。只通过原检查不能作为完成依据。

工作流按行为风险选择复用、修改、增加、删除或一次性验证。非运行时制品需要最终状态证据，不人为制造失败；配置、schema、生成模板、工作流和 Agent 指令模板默认有行为消费者，除非已有无消费者证据。适用验证通过后才更新目标或 Required Correction 的 checkbox，不把文件清单、命令和执行输出写回任务。
