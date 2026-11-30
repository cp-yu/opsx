## Why

`reorganize-guidance-references` 经历 37 轮 Review、前 36 轮 FAIL：一项覆盖范围无边界的保证（从任意损坏的 YAML 推断仍确定的旧引用）让 Reviewer 每轮只报出一两个新组合实例，恢复纪律只追问"如何修全"而从不判断"能否修完、是否值得"，直至用户裁掉该能力才收敛。现有框架缺少对无边界覆盖的识别与边界裁定，也没有让 Reviewer 按失守机制一次给全。

## What Changes

- Reviewer 发现失守时按机制给全：找出失守机制，报告前检查同一机制可能到达的其他情况，每个机制一条 finding，写明确认失守、检查后成立与未能检查的部分。
- Apply 与 Reviewer 共用的保证检查识别无边界覆盖（需对外部格式或自然语言特性做组合枚举才能覆盖）：不逐例枚举，提出有界读法作为范围问题交用户，裁定前按有界读法判定。
- 恢复纪律在同一保证再次失守时增加边界与投入判断：覆盖无边界、整类修正仍不能证明覆盖完整、或继续修正明显不值得时，停止修正并带"缩小保证 / 换方案 / 继续投入"选项及推荐交用户；无边界覆盖的任何选项都落成写入 Contract 或 design 决定的明确边界。"不因失败次数打断"改为"失败次数本身不构成询问理由"。
- FAIL 漏检归因增加"覆盖范围无边界"一类，属于此类时先交用户裁定范围再修正。
- Propose 不写出覆盖范围无边界的保证，自行约束边界；约束会改变已确认承诺或意图不明时按决策缺口询问。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `agent-prompt-guidance`：共享保证检查增加无边界覆盖的判据与处理；判据作为共享片段，同时供 Propose 使用。
- `reviewer-protocol`：按失守机制报告 finding；无边界覆盖以 QUESTION 提出有界读法并按其判定。
- `review`：Review 按失守机制完整报告，无边界覆盖作为范围问题报告。
- `reviewer`：Reviewer 对按机制给全与无边界范围问题的报告责任。
- `recovery-protocol`：同一保证再次失守时的边界与投入判断、停止条件与交用户的选项。
- `apply`：漏检归因增加覆盖范围无边界，先裁定范围再修正。
- `apply-quality-integration`：FAIL 处理增加无边界归因与先裁定范围；新增对应验收案例。
- `propose`：写明保证适用边界时不写出无边界覆盖，自行约束或按决策缺口询问。

### Architecture Source

#### Added Elements

None

#### Modified Elements

None

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- 指导源文件：`guidance/fragments.md`（新增 `open-ended-coverage` 片段，修改 `contract-behavior-guidance`）、`guidance/agents/reviewer.md`、`guidance/skills/apply-change.md`、`guidance/skills/propose.md`、`guidance/references/quality/review-findings.md`。
- 生成工作面：Apply、Propose skill，Reviewer agent，`.xirang/references/quality/review-findings.md`；仓库内跟踪的生成副本需同步。
- 代码：`src/core/templates/guidance-templates.ts` 的占位符清单。
- 测试：`test/core/templates/apply-change.test.ts` 的片段投放测试。
- 无 CLI 命令、Quality 记录格式或配置变化。
