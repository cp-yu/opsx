---
entity: element-declaration
identity: post-propose-validation
kind: element
parent: propose-workflow
title: Post-propose Validation
definition: Post-propose Validation 定义 Propose 收尾的一致性验证门禁：先执行计划一致性复核，对照 change-local Contracts、design.md 与 Semantic Delta 检测 tasks.md 的语义矛盾，发现矛盾时自行修正制品，仅当矛盾反映与用户意图或已确认决策不对齐时呈现给用户裁决；随后在最终制品上执行确定性校验作为收尾门禁，对完整 change 执行联合验证、生效差异审阅与任务结构校验，由确定性操作承担，报错阻塞 Apply 就绪声明，最多修复一轮、复检一次，警告只披露。
---

## Specification

### Section: 计划一致性复核

Post-propose Validation SHALL 在确定性校验前将 change-local Contracts、`proposal.md`、`design.md`、Semantic Delta 与 `tasks.md` 联合对照 Explore 及 Propose 内的用户确认；不得仅以制品互相一致代替来源忠实性。已确认来源能确定修正方式时 SHALL 自行修正；需要改变已确认承诺、扩大范围或裁决重大业务及架构权衡时 SHALL 呈现全部发现，一次请求一个决策并等待确认。既定范围内细节 MAY 在完成时披露，但不得借此大量扩写设计。新确认的行为及推导补充的可观察保证 SHALL 贯穿 Delta 与 Plan，不只藏于 design 或 tasks。

复核 SHALL 检查两段覆盖：已采纳且适用的记录内容到目标语义，以及需实施的目标语义到 `tasks.md` 的目标归属。第一段 SHALL 按性质、决策状态与适用性筛选规范内容，逐项定位条件、数值、例子、反例、时序与例外的目标位置及摘录，并经 `xirang record coverage` 记录；影响目标的 pending 决策先解决，excluded 与 informative 不强造 Contract。第二段 SHALL 检查本 Change Semantic Delta 中需要实现的每个 Section 都由交付它的目标引用，且每条 Verify 与所引 Contract 一致，不比它更窄、更宽或与之矛盾；不逐项假设单个结果出错再要求 Verify 单独判出，也不提前要求文件、命令、测试动作或逐项 executable Check。确定性校验报出未被引用的 Delta Section 或被移除 Element 时，SHALL 视为 tasks 覆盖缺口：按 tasks 的写作要求补齐引用，或在审阅中向用户说明该 Section 为何无需实现。引用存在不证明归属正确或 Verify 一致；双方共同遗漏的确认细节仍阻塞完成。缺失行为先补 Contract，再调整 Plan；未决意图交由用户裁决。

- **检测到矛盾时自行修正**
  - 任务目标或 Verify 与 change-local 目标语义冲突，或比所引 Contract 更窄、更宽
  - 来源能确定修正方式时 SHALL 修正后继续复核，否则询问用户

- **矛盾反映用户意图不对齐**
  - 已确认来源不足以裁决
  - SHALL 呈现发现并等待用户决定，不自行新增目标行为

- **复核干净时无声继续**
  - 未发现矛盾或覆盖缺口
  - SHALL 进入确定性校验，不要求用户确认每一个制品

- **复核由 Propose 完成**
  - Apply 启动实施
  - Apply SHALL NOT 重新执行 Formation 的计划一致性复核

- **引用落在不交付该 Section 的目标上**
  - Section 被引用，但引用它的目标并不交付该 Section
  - SHALL 改由交付它的目标引用，不能以引用存在宣称已覆盖

- **目标到任务存在遗漏**
  - 需要实现的 Section 没有交付它的目标
  - SHALL 新增或调整目标并引用该 Section，不在任务内另造规范语义

- **未被引用的 Delta Section**
  - 确定性校验报出某个 MODIFIED Section 未被任何目标引用
  - 该 Section 需要实现时，SHALL 由交付它的目标引用，没有这样的目标时新增目标；只澄清措辞时，SHALL 在审阅中说明无需实现的原因

### Section: 完整机制自查

Propose SHALL 用适用的边界或竞争事件序列检验机制、不变量、时序及验收结果，具体推演初始状态、事件顺序与预期结果，并检查实现方案能否落实这些结果；只列出场景名称不构成机制检查。发现问题时 SHALL 区分表达或推导错误与缺失决策。前者依据已确认设计修正，后者先向用户询问；结构合法与引用有效不能证明机制正确。

SHALL 对支撑实施方案达成验收结果的关键假设应用方案评估要求：复用仍适用的证据，主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，独立判断方案是否可行及能否在约束下达成预期结果，并向用户表达判断和关键理由。用户确认不自动成为可行性证据；方案失败本身不证明意图理解错误或目标不可实现。先定位事实判断、方案或意图理解中的问题，不能因自身方案失败就要求用户重述已清楚的意图。

- **已采纳路线遇到反证**：来源已确认路线，但项目证据否定关键假设时，指出实际问题并按缺口处理规则修订或返回 Explore，不据确认宣称可行。
- **推演中的方案失败**：先复核方案及假设；只有证据暴露意图歧义或约束冲突时才请求对应裁决，不能把一个方案不成立等同目标不可能实现。

### Section: 收尾确定性校验门禁

Post-propose Validation SHALL 在计划一致性复核与用户裁决后的最终制品上执行确定性校验作为收尾门禁：对完整 change 执行联合验证、生效差异审阅与任务结构校验，由确定性操作承担；报错阻塞 Apply 就绪声明，最多修复一轮、复检一次，警告本身不阻塞。格式修复 SHALL 仅重述已有承诺，不得为了满足校验器而新增限制或行为；修复后 SHALL 重新核对受影响的语义结论。

- **报错阻塞 Apply 就绪声明**

  - 确定性校验返回报错
  - SHALL 阻塞 Apply 就绪声明
  - SHALL 最多修复一轮并复检一次

- **修复后报错残留**

  - 修复一轮并复检后仍有报错
  - SHALL 保持阻塞并报告残留报错

- **仅警告不阻塞**

  - 确定性校验仅有警告且语义就绪已满足
  - 警告本身 SHALL 不阻塞 Apply 就绪声明
  - SHALL 说明警告对用户判断的影响；已审过且影响未变的警告不重复说明

Propose 的工作流提示 SHALL 只引导只读预览，不调用归档或写入正式模型。
