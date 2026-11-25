---
entity: element-declaration
identity: propose
kind: element
parent: intent-first-path
title: Propose
definition: Propose 是 Intent-first Path 的收成阶段。它承接 Explore 形成的 Design Summary，以及存在时的已确认设计记录，按 Design Record 的写作规则将规范性确认内容（含用户确认的例子、数值、时序与例外）编译为完整 Semantic Delta，并以 Change Plan 解释意图、决策与实现路径。它在开始处理目标 Change 时绑定适用记录，每次更新 Change 后完成记录到目标语义的原子细节覆盖检查并经 CLI 记录，并完成目标语义到任务的覆盖复核与必要审查，使 Change 可进入实现；它不实现项目、不更新正式模型，也不关闭 Change。
---

## MODIFIED Sections

### Section: 保持绑定记录覆盖为当前版本

目标 Change 选定后，整理或审阅期间新产生的适用 Record（含本次首份）SHALL 立即按规则绑定。完整版本的收尾检查须重新发现适用来源，不沿用已失效的无 Record 判断。存在绑定记录时，Propose SHALL 在完整 Change 通过确定性 validation 后，为每份绑定记录经 `xirang record coverage <filename> --change "<name>"` 记录覆盖结果；绑定记录或本 Change 的 Semantic Delta 变化后，SHALL 在展示该完整版本供审阅前重新检查并记录受影响记录的覆盖。CLI 拒绝时 SHALL 先把缺失细节补进目标 Contract 或 Delta，再重新检查并记录，不得以笼统描述代替逐项结果。记录始终保持活动，Propose SHALL NOT 复制、冻结或移走记录；记录随 Change 在 Archive 时封存。Apply 中用户要求修改设计时，先更新记录，再由 Propose 更新受影响的 Change 并重新取得覆盖，然后才能继续 Apply；已明确的修改可由 Agent 连续完成。定点修订重新取得覆盖时，SHALL 以现有覆盖凭据为基础，重判位置落在被改 Section 内的全部条目和新增的裁定条目，其余条目沿用；CLI 只核对引文仍在原位，不能代替对被改 Section 内条目的语义重判。豁免或无记录时 SHALL 跳过覆盖记录，同时保留已声明的记录决策，不建立空记录。覆盖结果不参与 Expected Semantic Model。

- **审阅期间再次修改**

  - 已记录覆盖，用户审阅时确认补充，Record 与 Delta 改变
  - 重新校验并对受影响记录重新记录覆盖，再展示修订版本。

- **覆盖检查被拒绝**

  - `xirang record coverage` 报告某条目的例子没有落位，或记录结构与目标不一致
  - 补齐目标并重新检查、记录覆盖后再提交用户审阅。

- **Apply 中修改设计**

  - 用户在 Apply 中说“取消应优先于重试，按这个改”
  - Agent 更新记录，Propose 更新相关 Contract、验收案例与目标并重新记录覆盖，然后回到 Apply。

- **豁免时跳过覆盖但保留决策**

  - 来源已声明豁免
  - 跳过覆盖记录，保留该记录决策于 Formation 证据中，不建立空记录。

- **首次记录产生于起草或审阅中**

  - 进入 Propose 时不存在适用记录；目标选定后，用户确认了需要记录的新规范内容
  - 不论默认还是交互起草，立即保存并绑定新 Record。重新发现并编译来源，完整版本完成确定性校验与覆盖后才展示。

## ADDED Sections

### Section: 写明保证的适用边界

保证的适用范围取决于入口、输入形式或环境时，Propose SHALL 在其 Contract 或 design 决定中写明覆盖与排除的部分，使 Apply 与 Review 无需推测其范围；不要求每项保证都附边界说明。

- **环境相关的保证**
  - 保证为“partial 独立检出可复现自查依据”，其结果取决于 Git 配置与文件名编码
  - Propose 写明覆盖本组自查实际读取的已跟踪文件、未跟踪文件与目录内容，以及是否排除仓库本地 Git 配置覆盖与非 UTF-8 文件名；是否排除由用户决定

### Section: Apply 中的定点修订

用户在 Apply 中要求或裁定的设计修改局限于其点名的 Section、无需新增 Element、改结构或新增目标时，Agent SHALL 以 Propose 职责完成定点修订，而不执行整份 Change 的形成流程与收尾门禁：读取 `stageRules.propose`；只改写受影响措辞，未修改的现有 Contract Section 作为 MODIFIED 加入 Delta 并列入 proposal Behavior Source；核对同一 Element 的相关 Section、验收案例与引用该 Section 的 tasks 验证方向；运行 Change 校验；对绑定记录增量重新保存覆盖；只向用户报告本次改动，随后回到 Apply。用户的裁定即授权本次修订与继续实施，不再追问。同轮的裁定按合并后的范围一次修订、校验并重存覆盖；不能拆分裁定，以规避正常 Propose。定点修订只在 Apply 中触发；Propose 阶段内对已就绪 Change 的局部修订沿用局部修订后复查受影响机制的规则。核对发现冲突超出该 Element，或裁定需要新增 Element、改结构或新增目标时，对受影响部分转入正常 Propose。

- **局部裁定**
  - Apply 中用户对 QUESTION 裁定采用较窄读法，只涉及一个 Section
  - Agent 改写该 Section，同步修正仍按宽读法书写的验收案例，校验并重存覆盖，报告改动后继续 Apply，不重新展示整份草稿

- **冲突超出 Element 时升级**
  - 改写后另一个 Element 的 Contract 仍按被替换的读法承诺
  - Agent 对受影响部分转入正常 Propose，不以定点修订处理
