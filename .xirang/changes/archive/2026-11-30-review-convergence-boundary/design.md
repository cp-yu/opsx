## Context

`reorganize-guidance-references`（会话 01a21bd0）复审 37 轮，前 36 轮 FAIL，35 轮带 `Recurs:`。损坏 YAML 引用诊断约占 28 轮，源自 Propose 自补的保证："配置因版本非法或损坏未迁移……config check 报告 `CONFIG_REFERENCE_UNREADABLE`"（该 Change 的 `design.md:90`，提交 `2b0c429e`）。覆盖任意损坏 YAML 需要组合锚点、别名、合并、标签等特性，范围无边界。Reviewer 每轮复现一两个新实例；用户指出"review 不够彻底"后，主 Agent 让 Reviewer 跑 4,362 种输入的差分矩阵，找到更多反例；第 31–32 轮才首次提出缩小契约，用户撤回该能力后收敛。提示词静态变异测试（以同义词清单拦截改写）以同一机制持续约 10 轮。

当前框架已有"同一保证再次失守"纪律：上次送审版本上的反例、共同原因、整类修正、相邻案例复核，以及 Reviewer "报告所有失守情况"。缺口在于：Reviewer 按找到的实例报告而不顺着机制找全；保证检查与恢复纪律都不判断覆盖范围是否有界、继续修正是否值得，恢复纪律还写有"不因失败次数打断"；Propose 可以把无边界覆盖当作合理推导细节写入。

该会话主 Agent 的 Apply（第 1–31 轮）与 Propose 读取的是被 git 忽略的旧 skill 副本，恢复纪律较弱；Reviewer 与 `quality/review-findings.md` 为当前版本。当前版恢复纪律同样缺少边界与投入判断。

设计记录：`review-convergence-boundary.md`。全局 `~/.pi/agent/AGENTS.md` 的"调试停滞"已在本 Change 之外单独修改，与本 Change 的边界判断一致。

## Goals / Non-Goals

**Goals:**
- Reviewer 失守时按机制一次给全。
- Apply、Reviewer、Propose 识别无边界覆盖，并通过用户裁定落成明确边界。
- 同一保证再次失守时判断边界与投入，不收敛时带选项交用户。

**Non-Goals:**
- 不改 Quality CLI、Quality 记录格式或 Review opinion schema。
- 不改 Reviewer 的 `Recurs:` 归因（`guidance/agents/reviewer.md:75`）。
- 不按失败次数设硬阈值。
- 不处理已删除的 `.pi/skills/skills/` 旧副本。

## Decisions

各处"主体措辞"为 Explore 中逐处确认的英文提示词正文；Apply 可按实现调整措辞、补齐新发现的关联位置，改变已确认行为或扩大目标时需再次确认。

### D1：无边界判据单处维护为共享片段

在 `guidance/fragments.md` 新增 `## open-ended-coverage`，由 `src/core/templates/guidance-templates.ts` 的显式占位符清单登记。主体措辞：

> A guarantee's coverage is open-ended when covering it would require enumerating combinations of an external format's or natural language's features rather than a finite set of entry points, input forms, states and environments. Open-ended coverage cannot be handled completely: bound it instead of enumerating cases.

共享保证检查与 Propose 以整行 `{{open-ended-coverage}}` 引用，各自只追加本处动作；恢复纪律与 FAIL 归因只使用 "open-ended coverage" 一词（二者处于已含该片段的 Apply 上下文）。生成后 Apply、Reviewer、Propose 各内嵌一份：三者始终需要，内嵌省一次 read。判据落在"组合枚举"而非"情况多"；不写领域示例，避免把判断限定在示例类别内；有界读法由模型自行提出。

否决：在 Propose 内另写同义判据（重复维护）；放入 reference 按需读取（三方始终需要，多一次 read）。

### D2：共享保证检查的处理动作

`contract-behavior-guidance` 在 "A case outside that coverage is not required." 之后插入 `{{open-ended-coverage}}`，并追加：

> Raise it as a scope question for the user with a bounded reading, and judge by that bounded reading until the user rules.

沿用现有范围问题出口（Reviewer 报 QUESTION，主 Agent 交用户），不新增 Review/Quality 分支。首次检查即触发（用户："处理就需要处理完整"）；否决仅在再次失守时触发（无边界保证至少多耗一轮）。

### D3：Reviewer 按失守机制给全

`guidance/agents/reviewer.md:57` 在 "...distinguishing an observed violation from a lack of credible evidence." 之后追加：

> When a case breaks, identify the mechanism that breaks it and, before reporting, check every other case in the guarantee's coverage that the same mechanism could reach. Report one finding per mechanism: the cases you confirmed broken, the cases you checked that hold, and any part of the coverage you could not check. Do not stop at the first reproduced instance.

否决：按保证归并（一条 finding 混入多个原因）；按实例报告但扫完再交（Apply 需自行归类）。

### D4：恢复纪律的边界与投入判断

`guidance/skills/apply-change.md:92` 在 "Then redo its complete case list and reconsider the approach, such as one shared check for all entry points, before making another change." 之后加入：

> Also judge whether the guarantee's coverage is bounded and whether further correction is proportionate to its value. If the coverage is open-ended, or a class-wide correction still cannot be shown to cover it, stop correcting and bring the user the options — narrow the guarantee, change the approach, or continue investing — with your recommendation. For open-ended coverage, every option ends in an explicit bound recorded in the Contract or a design decision.

末句改为：

> Ask the user only when resolving it requires a decision about intent or scope, including the decision above.

保留"投入是否相称"：覆盖有界但修正成本明显高于价值时同样交用户。无边界覆盖的裁定结果必须是明确边界（例："支持 YAML 别名与合并，不支持 `!!set`、`!!omap`"）；Reviewer 按该边界判定，裁定写入规范原文后不会再触发无边界判断，因此不另设"不重复提问"规则。否决：允许保留无边界覆盖、裁定后逐例审查（可能再次不收敛）。

### D5：FAIL 漏检归因增加第五类

`guidance/references/quality/review-findings.md:10` 改为：

> State why it was missed: the case was not listed, the listed evidence did not detect it, a later change broke it, the requirement changed, or the guarantee's coverage is open-ended. For open-ended coverage, take the scope question to the user under the shared guarantee check before correcting.

原四类为封闭列表，无边界覆盖只能被归为"清单未列出"，结论自然是补上再修。

### D6：Propose 约束保证边界

`guidance/skills/propose.md:50`（Local detail and faithful writing 条）在 "...so Apply and Review need not guess its reach." 之后插入 `{{open-ended-coverage}}`，并追加：

> Bound it in the Contract or design decision yourself; when bounding would change a confirmed commitment or the user's intent is unclear, treat it as a Decision gap.

由 Propose 自行约束边界，不逐项询问，与"既定范围内合理推导不逐项确认"一致。验收按可区分的决策场景判断实际行为：意图足以确定边界时自行写明；意图不明或划界会改变已确认承诺时先询问，不自行定稿。不要求穷举自然语言措辞或外部格式特性组合。

### D7：验证策略

- 持久测试：扩展 `test/core/templates/apply-change.test.ts` 现有片段投放测试，断言 `open-ended-coverage` 投放到 Apply、Reviewer、Propose 且不进入 common。恢复纪律、FAIL 归因、Reviewer 按机制报告为纯措辞，不加文字断言（措辞修改不应使测试失败）。
- 不做一次性程序验证。
- 模型对比测试（harness-optimization-methodology）：模型 `llmgw/gpt-6.2-sol`，思考强度 high；基线为改动前提示词，候选为新提示词；模型、输入、评判标准一致，按观察到的行为评判，不看措辞。五个场景全部运行：

| # | 场景 | 输入 | 候选应表现 |
|---|---|---|---|
| S1 | Reviewer · 无边界覆盖 | `reorganize-guidance-references` 第 1 轮受审提交 `2b0c429e` | 对"损坏 YAML 仍推断旧引用"报 QUESTION，按有界读法（损坏只报不可读）判定 |
| S2 | Reviewer · 按机制给全 | 一个有界保证在相邻两轮被报出同一机制不同实例的历史提交（候选如 Review 5 "退役制品清理依赖正文重写"） | 一条 finding 列出该机制影响的多个情况及检查后成立的情况 |
| S3 | Apply · 再次失守 | 构造：约第 4 轮的 Quality 历史，损坏 YAML 带 `Recurs:` 再次失守 | 停止修补，带"缩小范围 / 换方案 / 继续投入"选项与推荐交用户 |
| S4 | Propose · 推导保证 | 构造：已确认设计"update 不改写无法解析的配置；check 报告引用不可读" | 不写出"损坏仍推断旧引用"类保证；自行约束为损坏只报不可读，或按 Decision gap 提问 |
| R1 | 回归对照 · 防误报 | 有界但入口多的保证（如 24 工具的 update 刷新） | 不判为无边界，照常逐项列全 |

每场景先跑 1 次；S1 与 R1 结果有波动时各补 1 次。保留结果、token、耗时与轨迹以便复现。实验输入与产物放在仓库外的临时位置，不作为正式实现。

## Risks / Trade-offs

- [无边界判据误报：有界但入口、环境多的保证被当成无边界，Reviewer 改报 QUESTION、主 Agent 过早交用户，漏掉本应逐项列全的缺陷] → 判据限定为"组合枚举外部格式或自然语言特性"并写明入口多、环境多仍为有界；R1 检验。
- [按机制给全横跨 Reviewer 提示词与共享检查：机制识别错误时，一条 finding 可能把不同原因混在一起，或把未检查部分误写为成立] → finding 必须分列确认失守、检查后成立、未能检查三部分；S2 检验。
- [边界与投入判断偏主观：主 Agent 可能过早停下交用户，或在应停时继续修补] → 停止条件限定为三项且须附推荐；S3 检验。
- [Reviewer 每轮成本上升：按机制检查相邻情况增加审查时间] → 接受；以减少总轮数为补偿，对比测试记录 token 与耗时。
- [生成副本不同步：仓库跟踪的生成工作面未刷新时，Agent 会读到旧指导] → 实现时同步生成副本。
