---
entity: element-declaration
identity: confirmed-design-record
kind: element
parent: design-record
title: 中间设计记录
definition: 中间设计记录是 Design Record 维护的当前设计制品，独立承载形成过程所需的设计状态与依据。它包含具有内容性质和决策状态的自由文本条目、已确认结构目标及相关模型基准；不等同于完整模型、Semantic Delta 或执行计划，也不独立确定 Expected Semantic Model。
---

## MODIFIED Sections

### Section: 保持稳定身份与最新状态

Record SHALL 以文件名称作为唯一标识符，条目与结构对象保留各自稳定语义 identity。记录 SHALL 表达最新设计与决策状态，局部更新保留无关内容，不累积相互冲突的对话版本，不要求 revision history 或整体 readiness，不引入记录或条目修订号。

重命名后使用新文件名，未变条目身份不变。获用户允许修订已采纳条目时保存最新内容，不并列保留冲突版本，也不通过降为 pending 绕过确认。记录内容指纹 SHALL 由 coverage 与覆盖状态核对内部计算并校验，不要求用户或 Agent 抄传。

### Section: 仅作为形成来源与历史记录

记录 SHALL 为 Build 或 Propose 提供形成依据，形成历史仅便于后续审计。Change 的绑定 Record 与覆盖结果 SHALL NOT 参与 Expected Semantic Model、sync 或 Closure 的规范语义计算；归档后随 Change 保存为形成历史。Candidate 的来源快照与覆盖结果可绑定 review digest 并进入 Build history，但 SHALL NOT 提升进 formal partitions。

- **Change 记录随归档留存**

  - 绑定 Record 的 Change 被交付或放弃
  - Record 与覆盖结果随 Change 留存为形成历史，目标语义仍仅由 Semantic Model 与 Semantic Delta 决定。

- **Build 来源保留而不提升**

  - 带来源快照与覆盖结果的 Candidate 被确认并成功提升
  - 二者进入 Build history，不进入正式模型四分区。

## ADDED Sections

### Section: 按 Change 绑定并随归档封存

Change-context Record SHALL 至多绑定一个 Change；一个 Change MAY 绑定多份 Record。绑定由 Propose 在开始处理目标 Change 时建立；Snack 不绑定 Record，也不承担其覆盖检查。绑定只确定归属，不表示接受、覆盖完成或封存；绑定后 Record 仍是活动记录，Explore、Propose 可按确认规则继续更新，阶段切换不改变绑定或活动状态。除非用户明确授权通过 `record discard` 丢弃，绑定的 Record SHALL 保持活动直至其 Change 归档。丢弃会从活动集合移除该 Record，使其不再属于任何 Change，不形成归档副本。默认交付、`--quick` 与 `--abandon` 均随 Change 原样封存当时仍绑定且活动的 Record，不检查覆盖，也不解绑或放回活动记录。Build Record 不绑定 Change；Build 将其原样复制为 Candidate 来源快照，活动 Record 仅在 Candidate 成功提升且其字节与已审快照完全一致时清理，提升失败或活动 Record 在复制后发生变化时保留。

- **一个 Change 绑定两份记录**

  - Change C 先后绑定 r1 与 r2
  - 两份均属于 C；之后用户回到 Explore 修改 r1，r1 仍绑定 C 且保持活动。

- **放弃时直接封存**

  - 绑定 r1 的 Change C 以 `--abandon` 归档
  - r1 随 C 原样封存，不再出现在活动记录中；之后重做需新建 Record。

- **显式丢弃已绑定记录**

  - 用户明确授权丢弃已绑定的 r1，`record discard` 成功
  - r1 不再是活动记录或 C 的绑定记录；之后归档 C 不创建 r1 的归档副本。

- **Build 复制后又修改**

  - Build 已复制 Record b 为 Candidate 来源快照，用户随后又修订 b
  - 提升成功后 b 与快照字节不同，b 保留为活动记录。
