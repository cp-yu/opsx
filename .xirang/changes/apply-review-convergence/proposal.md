## Why

`record-lifecycle-and-free-stage-switching` 连续 16 轮 full-change Review 均未通过：同一项保证在不同入口、输入形式或中间状态上反复失守。上一轮已经在提示词中要求“从契约出发”“同一承诺再次失守先重新评估”，但执行模型仍只修复被点名的路径。原有提示词只给出抽象原则，没有要求可检查的产出，跳过也不会被发现。

## What Changes

- Apply 与 Reviewer 共用同一份保证检查标准：按入口、输入的来源与形式、操作留下的状态、运行环境逐项列出可能失败的情况；用户或契约排除的情况写明理由，其余每项的证据都须在该情况被破坏时失败。
- Apply 每次送审前在对话中展示按保证列出的清单，自行修补发现的问题，直到看不到问题才送审。收到 FAIL 后逐条对照清单说明漏检原因；同一保证再次失守时，先重新列出完整清单并评估方法，再修改。
- Reviewer 审完受托范围内的全部保证，每条 finding 标注所违反的保证（Element / Section 或 design 决定），同一保证在 Quality 已记录的历史意见中失守过时标明 `Recurs`。
- 新增可选的 `partial` 提前部分审查：工作量大、风险高、可单独验证的一组目标完成后，在固定提交的独立检出上并行审查；意见只作提示，不写入 Quality，不满足任何门禁。
- Propose 识别需要跨多种实现机制成立的保证：审阅时警告、列入 `design.md` Risks（可建议提前审查的目标）；其中的多步骤操作须在 Contract 中写明允许和拒绝的中间状态。
- 文本 Record 归档保留用户确认的完整内容；Git 正常转换换行不影响交付。移除为归档强制逐字节保真设置的属性与检查。
- 刷新受管工作面；不修改 CLI、Quality JSON 结构或其他门禁，不支持把一个 Change 拆分为多个 Change。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `agent-prompt-guidance`：Apply 与 Reviewer 共用的保证检查标准。
- `apply`：送审前按保证自查与修补；FAIL 后对照清单处理修正。
- `apply-quality-integration`：送审前清单、提前部分审查的触发与执行、FAIL 的对照处理。
- `apply-workflow`：提前部分审查不属于 Change 级 Review，不提前切换阶段；归档验收依据文本内容。
- `recovery-protocol`：同一保证再次失守时重新列出完整清单并评估方法。
- `review`：审完受托范围内的全部保证；`partial` 审查的范围与地位；finding 标明所违反的保证。
- `reviewer`：接受固定提交的独立审查检出；按保证标注并报告全部问题。
- `reviewer-protocol`：`partial` 输入校验、审全要求、finding 标注格式与 `Recurs` 标记。
- `change-archive`：按记录内容和活动路径核对归档交付，不区分 LF 与 CRLF。
- `propose`：识别影响用户结果的跨机制的高风险保证并在审阅、Risks 与 Contract 中处理。

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `reviewer`：角色声明包含提前部分审查（`partial`）的受托职责；其意见用于提示主 Agent。

#### Removed Elements

None

#### Architecture Relations

None

## Impact

影响 `src/core/templates/fragments/xirang-fragments.ts`、`src/core/templates/workflows/{apply-change,reviewer,propose,archive-change}.ts`，以及由此生成的 Apply skill、Step 3 reference、Reviewer agent 与 Propose skill 等受管工作面和相应模板测试。不改 CLI、Quality JSON schema、`tasks.md` 解析器或运行时依赖。
