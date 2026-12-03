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

Apply 在所有目标及 Required Corrections 完成、Seal 有效且仅获 Apply 授权时，SHALL 在汇总末尾给出标准归档入口：提示调用 `xirang-archive-change` skill，并标出目标 Change 名。指引由 `.xirang/references/apply/output.md` 与交接决策表一并交付，不列工具专属快捷命令，不自行启动 Archive。用户已授权归档时按 Archive 的门禁进入，不重复询问；没有有效 Seal 时不宣布默认归档就绪，也不进入默认 Archive。

### Section: Apply 完成全部 Tasks 后统一进入 Change 级 Review

`xirang-apply-change` workflow SHALL 将每个目标作为实施与验证闭环；单个目标完成 SHALL NOT 触发 Change-level Review、Optimization 或 workflow handoff。一组已完成目标满足提前部分审查条件时，主 Agent 可发起可选的 `partial` Review；它不是 Change-level Review，不切换阶段、不写入 Quality，也不替代全部完成后的 Change-level Review。全部未完成目标与 Required Corrections 完成后 SHALL 进入 Change-level Review；普通实现与基线 Review 产生的修正 SHALL 在 recovery 完成后重新接受 Change-level Review；Optimization 的累计保留改动 SHALL 在 Seal 前独立 Review，按影响选择全量或增量，允许累计多批后审查；Seal 证据缺口须补齐，基线缺陷修复必须针对性独立 Review，不强制每项优化重做整 Change Review。

- **普通目标完成不提前切换阶段**
  - 一个目标的实际验证已通过并勾选
  - Apply SHALL 保持 Phase 0，直到全部目标与 Required Corrections 完成

- **提前部分审查不改变阶段**
  - 一组高风险目标完成并提交，主 Agent 在独立检出上发起 partial Review
  - Apply SHALL 继续其余目标并保持 Phase 0；partial 意见不进入 Quality

- **全部完成后统一 Review**
  - 所有目标与 Required Corrections 已完成
  - Apply SHALL 进入一次 Change-level Review

- **修正后重新 Review**
  - 普通实现的 Review 或 Seal 失败产生 Required Corrections
  - recovery 完成
  - 修改后的 Change 状态 SHALL 重新接受 Change-level Review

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

### Section: Worktree 隔离保留绑定记录

首次选择 Worktree 隔离时，SHALL 将源工作区 status 列出的每份绑定 Record 纳入 Change 传递集合，不依赖 Git 是否将其列为变更或忽略。只复制属于目标 Change 的活动 Records。SHA-256 与状态验证 SHALL 覆盖这些文件；清理源工作区或开始实现前，重新查询源与 Worktree，逐项比较与源快照中的绑定文件名、覆盖及 drift 状态。不同则停止；目标没有 `records` 字段只表示空集合，不等于已验证。根据 Git 识别基准提交或源暂存区已跟踪、目前不存在的旧路径时，SHALL 优先用源暂存区对应条目的绑定判定归属，仅在没有该暂存条目时回查基准提交。确认为本 Change 的旧路径删除 SHALL 纳入传递与校验；可能相关但无法确立归属时先向用户询问。适用的 Record 路径变更 SHALL 在清理源或开始实施前提交至 Worktree，并确认旧路径已从提交树移除、参与提交的 Record 的暂存及提交 blob 和分别按待提交树与实际提交树属性得到的检出字节均与已核验来源一致，不使用当前工作区属性替代，提交后重新核对 Worktree 绑定集合、覆盖及 drift。若 Git 过滤使已跟踪路径没有暂存差异，仍以现有 HEAD blob 核对原始和检出字节；即使不需新提交也执行上述状态核对。不符时保留源工作区，不继续实施。`baseCommit` 保持原值；只在确认有可提交的 Record 路径变更时提交，排除在源工作区被忽略的未跟踪 Record 和无关改动；即使目标工作区未忽略这些 Record，也只复制并核对工作区字节，不暂存、不提交。按源基准、暂存条目、工作区字节及忽略状态建立快照，清理前再次核对。验证完成后，将本次已安全传递且在源基准或暂存区跟踪的路径在源暂存区与工作区恢复到源 HEAD（只在源暂存区的新增也须清理，目标已无的路径不必在 Worktree 重复暂存删除）。与源 HEAD 已一致的条目不修改；源基准和暂存区均无条目的文件，只删除已安全传递且未变的工作区副本。

- **仅传递 Change 制品而漏传 Record**

  - 源有一份已绑定且 current 的 Record，Worktree 只有 Change 制品及其覆盖凭据
  - 两边的绑定集合不同，停止，不清理源也不开始实现；复制该 Record 后重新检查。


- **隔离前已改名的跟踪 Record**

  - 源 HEAD 跟踪绑定的 `old.md`，隔离前用户改为 `new.md` 并重新记录覆盖
  - Worktree 传递 `new.md` 与 `old.md` 的删除，验证绑定集合后在源清理前提交路径变化。归档并合并后两个名称均不出现在活动目录，归档保存 `new.md` 的完整文本。

- **隔离前改名、原绑定仅存在于暂存区**

  - 源 HEAD 跟踪未绑定的 `old.md`；用户暂存 C 的绑定后将其改为 `new.md` 并重新记录覆盖
  - Worktree 根据源暂存区的绑定确定旧路径归属，即使绑定状态差异不能暴露残留的 `old.md`，也传递并提交它的删除；源清理恢复其暂存区与工作区到原 HEAD，归档并合并后两个名称均不活动。

- **源暂存区中的新增 Record**

  - 源 HEAD 不含 `r.md`，源暂存区及工作区都有该绑定 Record
  - Worktree 提交并核对 `r.md` 后，源暂存区和工作区中的 `r.md` 均被移除；归档与合并后没有活动副本。

- **仅源工作区忽略的 Record**

  - 绑定 Record 被源 `.gitignore` 的未提交改动忽略，Worktree 的基准并不忽略它
  - 原始字节仍传递并核对，但任何实施提交都不暂存该 Record，也不携带无关的 `.gitignore` 改动。
