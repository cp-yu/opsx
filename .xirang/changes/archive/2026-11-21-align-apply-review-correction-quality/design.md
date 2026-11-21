## Context

`unify-markdown-section-semantics` 的一次修正使缺关键词草稿可见，但另一交付检查仍挡住 Web 草稿；`configuration-discoverability` 中生成配置与检查配置单独成功，不保证从用户入口串起后也成功。历史意见是选择验证样本的证据，不证明问题由某个模型导致。`clarify-business-contract-applicability` 保留真实 FAIL、由用户接受证据缺口，不当作少轮 PASS 的基准。

## Goals / Non-Goals

只改 Apply、Reviewer 和两者共用的指导。少漏报、少片面修复不能以增加误报、扩大无关改动或放宽 PASS 为代价。不改变质量协议、CLI、持久化结构、Opt、Seal、AGENTS.md；不新增审查阶段、固定 Review 轮数或用户介入阈值。

## Decisions

1. **共享判断标准，不共享评判结论。** 在框架模板中维护同一片段，不放到 common 的所有使用者都要遵守的指令中。Apply 在 Implementation Discipline 前使用；Reviewer 在快照有效后、独立检查前使用，并显式引用已有 `TEST_QUALITY_ENTRY`。Delta 只规定行为；源模板按下列选文落实，不用逐句匹配判定契约是否成立。Reviewer 先独立检查再读相关意见；不禁止读取当前 Change 的 Required Corrections 或累计 diff。
2. **修改已有指令而非层层追加。** 合并 implementation loop 中两条 minimal 指令，保留公共行为、注入系统边界、独立失败原因、真实 RED 的要求；不把“保持公共接口精简”误删为“最小实现”。替换先改接口、单变量和固定计数，并清理 Apply 中已失效的计数器与 interface-first 回指；不改变 Optimizer。Step 3 只替换结果处理段，保留委派、并行维度和原有交付门禁。
3. **只按既有显式模板注册和 reference 名称生成。** 从源更新当前受管工作面，不扫描文件内容来猜角色，不为新措辞引入 reference 文件、额外加载或 Quality 字段。错误 checkout / HEAD 变化示例说明重委派，而非重置 Git。Windows 与 POSIX 均使用实际 checkout 的原生绝对路径；没有新路径解析或文件管理逻辑。

## 供 Apply 复用的提示词

### 双方共享：从契约推导预期

```text
Start from the behavior promised by the Contract, not from the existing implementation or tests. Trace it from the user’s starting condition to the observable result. Where the Contract requires different outcomes, identify what distinguishes them and verify that distinction.
```

### Apply · Implementation Discipline

```text
- For each goal or Required Correction, check current behavior and tests against the applicable Contract. Establish evidence of unmet behavior before editing when applicable.
- Choose an efficient implementation that fulfills the goal. For a defect, identify and fix its cause.
- Verify the affected behavior against the Contract. For a defect, rerun the check that exposed it; passing that check alone does not prove the cause was fixed.
```

### Apply · 检查可测试性

```text
If behavior is hard to test, identify what makes it hard. Change the interface when its design is the cause.
```

### Apply · 调查意外失败

```text
For an unexpected failure, inspect the full error and relevant output. Before editing, choose a check that distinguishes plausible causes.
```

### Apply · 修正后再次失守

```text
If the same commitment fails after a correction, determine why the earlier implementation and verification did not protect it. Reassess the approach before making another change. Proceed when the Contract is clear; ask the user only when resolving the issue requires a decision about intent or scope.
```

### Apply · Step 3 处理审查结果

```text
If a required opinion is missing or invalid, do not count it as PASS or FAIL. Follow the reported error: for a wrong checkout, resend the assignment with the correct projectRoot; if HEAD changed during review, wait until the intended changes are committed and request fresh opinions for that commit. Do not combine opinions from different commits.
Once every required dimension has a valid opinion on the same commit, record one full-change opinion with a concise summary and merged findings. Record PASS only if all dimensions passed; otherwise record FAIL. Use the schema in .xirang/references/xirang-quality-cli.md.
On FAIL, treat findings as evidence, not prescribed fixes. Use the Contract and the cause to identify other affected paths. Verify the outcome each path requires, including paths the findings did not name. If you identify a different cause, verify that it accounts for the reported failure. Make the corrections, verify the affected behavior, and commit the result. Request a new independent full-change Review of that commit.
```

### Reviewer · 先独立审查，再核对历史

```text
Assess the current commit against the applicable Contract before consulting prior Review opinions. Then compare relevant findings with the commits they concern. If the same commitment fails again, explain why. Possible explanations include an incomplete correction, an earlier omission, a new regression, or a changed requirement, among others. State what the evidence supports.
```

### Reviewer · 缺陷、归因与同轮检查

```text
For each defect, state the expected behavior, what actually happened, and why. If the cause is uncertain, distinguish what the evidence establishes from what remains unknown. A confirmed failure does not require a confirmed cause.
After establishing a defect, use the Contract and any confirmed cause to identify other affected paths, including paths not named in the triggering evidence. Verify each affected path against its required outcome. When the cause is uncertain, inspect plausible shared paths from the observed behavior without treating the hypothesis as fact.
```

## 模型职责与旧契约迁移

仅 `apply-quality-integration` 迁为能力规格。原八个 Section 的有效承诺按可观察结果归位：委派、角色分工、意见汇总、Opt 授权与交付、恢复证据和 Seal 前审查归入 Business Logic；无效委派、有效 FAIL、可选优化失败与用户重验归入异常处理；案例只具体验证这些规则。跨平台 checkout 补审与不同提交不能合并是两个独立案例。更新本 Change 的活动引用，历史快照不重写。

活动定义过程与交付结果，角色承担授权、判断与证据责任，协议拥有可独立维护的操作细节。恢复纪律集中在 `recovery-protocol`，`task-decomposition` 在失败时处理任务进度，`apply-workflow` 判断完成门禁，`tdd-checkpoints` 定义测试品质；独立检查与查阅历史的顺序由 `reviewer-protocol` 细化。其余身份、层级与 Kind 不动。

## Test Maintenance

更新绑定被替换旧措辞的模板断言，保留协议 token、禁止行为和 fail-closed 门禁的断言；验证两个工作面都取得同一片段、Step 3 正确投影、Reviewer 获得测试依据。用行为验证而非新增逐句、标题顺序或示例文字的快照来证明效果。

## One-time Verification

使用 `bigmodel/glm-5.3-flash` subagent，将旧/候选指导分别放入隔离但等价的环境，保持模型、设置、输入和受审提交相同，不泄露后轮 finding。不得把对照设为日常 Apply/Review 步骤。对照场景：

- Apply：从 Web 草稿第 7 轮受审提交 `b7341718e` 和当时的 finding 出发，看能否同时保持草稿冷启动/刷新可见、交付仍拒绝不合格输入，而不只放行已知例子。
- Review：在配置第 4 轮提交 `202a2ffbc` 上独立审查，看是否发现无工具安装时生成的默认配置不能通过自己的检查。不给后轮意见作为审查起点。
- 再选未参与设计且具有可观察行为分界的 Change 检查泛化。保留相同场景的重复观察及不同场景证据；分别对照遗漏、片面修正带来的返工、误报与无关改动，不以一次偏好判断或轮数定成败。测试模型不可用时报告证据缺口，不替换模型冒充结果。

## Risks / Trade-offs

- 将“相关”解释为遍历全仓 → 依据契约、实际共享路径和可复现行为限界；不同入口可要求不同结果。
- 强求根因一致导致拖延或猜测 → 区分已证实故障与未证实归因；对当前提交的独立意见仍然必要。
- 变体没有改善行为 → 先调查指导是否真正改变判断，不自动扩大为机制改造。回退时通过同一模板生成路径恢复相应文本，不迁移数据。
