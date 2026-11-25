---
entity: element-declaration
identity: apply
kind: element
parent: change-implementation
title: Apply
definition: Apply 是 Change Implementation 中落实 Change 项目改动的活动，独立承载按 Expected Semantic Model、Change Plan 与当前状态实施普通项目工作及处理相应修正。存在 tasks.md 时按执行与验证安排推进，并将结果交给 Verify；优化阶段集成受托 Opt 的实施与主 Agent 的最终验证编排，不承担逐方向选择协议或模型同步归档。
---

## MODIFIED Sections

### Section: 处理 Required Corrections

收到任一 Review 意见时，Apply SHALL 先把其中全部范围问题（QUESTION）一次交用户裁定，说明各读法、后果与推荐，不自行定夺；裁定作为设计变更处理，采用较宽读法时新增的承诺情况并入 Required Corrections。

收到 Required Corrections 时，Apply SHALL 把 findings 当作证据而非处方：对每条 finding 写出受影响的用户可观察结果，在该保证的覆盖范围内找出其他条件成立时单独出错仍导致错误结果的条件，以这些反例核对送审前的保证清单与现有证据，再确定修正范围；并说明该保证为何没守住：清单未列出该情况、列出的证据没有测出、后来的改动破坏了它，或需求本身变化。与 finding 归因不同时，须证明新的归因能解释原故障。修正范围由契约和已证实的原因界定，而非以 findings 清单为限。完成修正后，对修正影响的每项保证重新自查，形成新提交，才交付完整独立 Review。同一保证再次失守时按恢复纪律处理；仅需裁决意图或范围时才交回用户。目标和修正进度由主 Agent 按需更新，Reviewer 与 Quality CLI 不自动修改任务文件。Opt 引入的问题按证据修正或撤销；基线漏掉的本 Change 缺陷经修复后须独立针对性审查。

### Section: 进入前确认绑定记录已落实

Apply SHALL 以整个 Change 为单位开工：Change 中仍有影响目标的未决决策时不开始实现，不支持先实现已就绪的局部目标而其余目标继续设计。每次进入 Apply，包括首次开始与中途暂停后恢复，SHALL 读取 CLI 报告的每份绑定记录覆盖状态，不重做覆盖检查。覆盖缺失或过期时 SHALL 在实现前停止并返回 Propose；相关范围发生 drift 时 SHALL 停止并先与用户解决设计；全部为当前且无相关 drift 时才继续实现。实现后、交给 Review 前不再重复该核对。Apply 中用户要求或裁定设计修改时，SHALL 先更新记录；改动局限于其点名的 Section 时，以 Propose 职责完成定点修订后直接继续 Apply，否则由 Propose 更新 Change 与覆盖后再重新进入 Apply。

- **记录在暂停期间被修订**

  - Apply 暂停后用户在 Explore 修订了绑定记录 r1，恢复 Apply
  - status 报告 r1 过期，Apply 不继续实现，先回 Propose 更新 Change 并重新记录覆盖。

- **无关归档不阻塞**

  - 暂停期间另一个 Change 归档，只修改了与 r1 相关范围无关的 Element
  - 恢复时 r1 仍为当前，Apply 继续。

- **相关范围被修改**

  - 暂停期间另一个 Change 归档修改了 r1 覆盖位置所在的 Section
  - Apply 停止并先与用户确认设计前提是否仍成立。

- **没有绑定记录**

  - Change 没有绑定记录
  - 入口核对不阻塞，按既有准备流程继续。
