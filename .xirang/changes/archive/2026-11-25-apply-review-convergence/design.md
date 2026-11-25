## Context

`record-lifecycle-and-free-stage-switching` 由 `(llmgw) gpt-6.2-sol`（thinking high）执行 Apply，经历 16 轮 full-change Review 均未通过。按保证归类：Worktree 迁移保留 Git 状态（第 4、7、8、9、10、12、13、14 轮），Candidate 审阅摘要绑定实际来源与字节（第 3、4、9、10、11、13、14、15 轮），符号链接与受管路径（第 14、16 轮），摘录真实性（第 5、15、16 轮），Archive 交付的字节与 Git 状态（第 6、8、9、11 轮）。第 12、13 轮的模型矛盾和第 15 轮需要修改 Delta 的中间状态遗漏属于 Propose 层面。

`2026-11-21-align-apply-review-correction-quality` 已在 Apply skill、Step 3 reference 与 Reviewer 中写入“从契约出发”“找出未点名的受影响路径”“同一承诺再次失守先重新评估”等规则。该 Change 的验证明确没有证明漏报减少。这些规则存在却未被执行：它们只给出抽象原则，没有要求可检查的产出；“同一承诺”也依赖模型临场判断，而 finding 总以新的具体路径出现。

已确认的设计记录为 `apply-review-convergence.md` 与 `apply-review-omission-coverage.md`。

## Goals / Non-Goals

**Goals:**
- Apply 自查与 Reviewer 评估使用同一份保证检查标准，送审前的自查结果在对话中可见。
- 每条 finding 标注所违反的保证，使“同一保证再次失守”可以比较，并触发重新列出完整清单。
- 为工作量大、风险高的目标提供可选的提前部分审查。
- Propose 提前标出跨机制的高风险保证，并在 Contract 中写明多步骤操作的中间状态。

**Non-Goals:**
- 不修改 CLI、Quality JSON 结构、`tasks.md` 解析器或其他确定性门禁。用户判断：修改 CLI 也无法解决模型不执行判断的问题；除更换模型外，修改提示词是目前能做的。
- 不支持把一个 Change 拆分为多个 Change 再统一 Archive。相互依赖的部分本质上是同一 Change 中的目标，相互独立的部分在同一 Change 中也不会给 Review 造成困难。
- 不给 Explore 增加泛化的边界规则；Section 之间的矛盾沿用 Propose 现有的联合核对规则。
- 不精简 Implementation Discipline 中与本设计无关的其他条目。

## Decisions

1. **共享标准用“维度 + 完成标准”，不用示例。** 原片段大多复述模型已有的知识；示例会把检查框在列出的类别内，只说“验证其余状态”又过于空泛。新片段给出四个结构性维度（入口、输入的来源与形式、操作留下的状态、运行环境）和一个可检验的完成标准：每项证据在该情况被破坏时必须失败。已否决：只补抽象原则（跳过不可见）；在片段中列举示例。
2. **清单在对话中可见，不写入文件。** Apply 每次送审前按保证展示清单并自查修补。已否决：把清单写入 `tasks.md` 或 `design.md`（违反 `tasks.md` 不写测试动作的规则，且文档膨胀）。
3. **Reviewer 保持完全独立。** Reviewer 的 `Recurs:` 只引用 Quality 已记录的意见；partial 的发现由主 Agent 在对话中按受审提交及其送审清单追踪。委派中不传清单，Reviewer 也不核对清单；漏检原因由 Apply 收到 FAIL 后对照自己的清单说明。已否决：把清单交给 Reviewer 在独立检查后核对（会先入为主，且 Reviewer 本来就独立核实证据）。
4. **finding 标注到具体保证。** 格式为 `<严重性> [<Element> / <Section>: <具体保证>]` 或 `[design D<n>: <具体保证>]`。已否决：只标到 Element + Section（一个 Section 常含多项保证）；标到 Acceptance Case（并非每项保证都有案例）。
5. **提前审查用新的 `partial`，不写入 Quality。** 复用 `incremental` 会与 Opt 后的审查混淆；写入 Quality 时，Quality 引擎会要求 Seal 前每种已记录 reviewKind 的最新意见均为 PASS，早期 FAIL 会扭曲门禁。审查检出用 `git worktree add --detach`；先核对受审提交包含本组自查所用的隔离记录、Change Plan、四分区 Delta、相关正式模型和取证材料。文件集合及内容一致，独立检出才可复现这组目标的自查依据。派发前主 Agent 比较两处检出经 CLI 读取的正式意见历史。均为空也可派发；读取失败或历史不一致则清理临时检出，延后此次可选审查。
6. **提前审查建议写在 `design.md` Risks。** `tasks.md` 解析器要求每个目标下只有一行 `Contract` 和一行 `Verify`；`Verify` 只承载行为、边界与可观察结果，混入审查安排会混淆概念。
7. **按层去重。** 保证检查标准的机制只在 `agent-prompt-guidance` 中完整表述；`review`、`reviewer` 与 `reviewer-protocol` 引用它，不再分别复述“从用户起点核对”“核查未点名的受影响路径”。重复失守的处理集中在 `recovery-protocol`；`apply` 与 `apply-quality-integration` 只说明过程与结果。finding 格式与 `Recurs` 标记只在 `reviewer-protocol` 中给出格式。
8. **措辞权限。** 下列片段保留为最初确认的基线，而非逐字验收条件。后续试验获准在已确认的范围和承诺内调整措辞。Apply 进场时独立列出承诺的条件、入口和预期结果，修前、修后和交审时核对同一清单；Reviewer 独立从受托 Contract 确定范围，区分违约与证据缺口。

## 供 Apply 复用的提示词

### 共享片段 `CONTRACT_BEHAVIOR_GUIDANCE`（整段替换）

```text
Judge each Contract guarantee by its observable outcome from the user's starting point, including where the Contract requires different outcomes. Enumerate how the implementation can reach or break it: every entry point that relies on it, every source and form of input it accepts, every state that an interrupted, partial, or repeated operation can leave, and every supported environment. Exclude only cases the Contract or the user excludes, and state the reason. Every remaining case needs evidence that would fail if that case were broken.
```

### Apply · Implementation Discipline（新增条目）

```text
- For each guarantee, analyze the underlying mechanism of the implementation to identify all states and entry points that could cause a failure. Present each guarantee, its cases, and the evidence or exclusion reason for each case in the conversation. Fix every case found broken, then check again. Request Review only when your own check finds no remaining problem.
```

Step 3 reference 第一段送审之前加入：

```text
Complete the guarantee check in Implementation Discipline before delegating.
```

### Apply · Step 3 的 FAIL 段（整段替换）

```text
On FAIL, treat findings as evidence, not prescribed fixes. For each finding, compare it with your last guarantee list and state why it was missed: the case was not listed, the listed evidence did not detect it, a later change broke it, or the requirement changed. If you identify a different cause than the finding states, verify that it accounts for the reported failure. Fix the findings, rerun the guarantee check for every guarantee your corrections affect, commit, and request a new full-change Review.
```

### Apply · Implementation Discipline 中的重复失守条目（替换原 same commitment 条目）

```text
- If the same guarantee fails again after a correction, redo its complete case list and reconsider the approach, such as one shared check for all entry points, before making another change. Ask the user only when resolving it requires a decision about intent or scope.
```

### Reviewer · Independent evidence review

在 “Assess the current commit against the applicable Contract before consulting prior Review opinions.” 之后加入：

```text
Apply the guarantee check to every guarantee in the assigned scope. A broken case does not end the check of that guarantee or of the others; report every broken or unverified case you find.
```

在 “For each defect, state the expected behavior...” 之前加入：

```text
Begin each finding with its severity and the guarantee it concerns, for example `CRITICAL [candidate-commands / Business Logic: provenance never passes through a symlink] — ...` or `CRITICAL [design D6: receipt and snapshot exist together] — ...`. For a missing or weak test, name the guarantee the test should protect.
```

替换 “Then compare relevant findings with the commits they concern. If the same commitment fails again...”：

```text
After the independent assessment, compare your findings with prior Review opinions. When a finding concerns a guarantee that failed in an earlier opinion, add `Recurs: <earlier commit>` and state what the evidence supports: an incomplete correction, an earlier omission, a new regression, or a changed requirement.
```

删除 “After establishing a defect, use the Contract and any confirmed cause to identify other affected paths...”。保留 “For each defect, state the expected behavior, what actually happened, and why...”。

### Reviewer · 输入校验

“Accept only reviewKind=full-change, incremental or supplemental.” 改为：

```text
Accept only reviewKind=full-change, incremental, supplemental or partial.
```

在 isolation 校验规则之后加入：

```text
For reviewKind=partial, the main Agent also supplies the goals to review. Instead of the recorded isolation checkout, accept a detached checkout whose HEAD descends from baseCommit and is an ancestor of the recorded branchName. Review those goals and the behavior they affect. Return the opinion in the same shape with reviewKind partial; it is advisory and is never recorded in Quality.
```

### Apply · Step 3 提前部分审查（新增段落）

```text
Early partial Review is optional. Request it after committing a group of completed goals only when all of these hold: the group establishes a guarantee listed in design.md Risks or that you judge comparably risky; its behavior can be verified without the remaining goals; and substantial goals remain, especially goals that will reuse the same mechanism. For the last remaining work, proceed to full-change Review instead.
Complete the guarantee check first. Create a detached checkout of that commit with `git worktree add --detach <path> <commit>`, launch the Reviewer there with reviewKind=partial and the goals, and continue the remaining goals in your own checkout. Handle FAIL as for full-change findings; another partial Review is optional, and full-change Review remains required. Remove the review checkout after the opinion returns. If the delegation ends without a valid opinion, remove its checkout once it is no longer needed for a retry. A delegation error produces no Quality opinion. Never record a partial opinion in Quality.
```

Implementation Discipline 中 “Completing one ordinary goal MUST NOT trigger a change-level Review...” 之后补一句：

```text
An early partial Review under Step 3 is not a change-level Review.
```

### Propose · 第 10 步（在 “Challenge the complete mechanism...” 之后新增）

```text
- Identify guarantees that must hold across several distinct implementation mechanisms. Warn the user about them in draft review, and list each in design.md Risks with the mechanisms it crosses and, where useful, the goals suggested for early partial Review. When such a guarantee spans a multi-step operation, the Contract states which interrupted or partially completed states are allowed, with their outcomes, and which are rejected.
```

### 文本记录归档

交付正确版本的完整记录并移除活动路径；遵循项目的 Git 文本规则，不为换行格式配置额外属性或比较 blob。Build 来源快照、覆盖指纹、隔离传递不变。Propose 先说明失败会怎样影响用户，不把使用多个机制本身列为风险。

用户验收：不要求对 Archive 正文不匹配后的停止、报告与保留 worktree/分支路径另做测试；现有 Git 级独立检出验证及明确的 Archive 指引足以通过本项。该验收不表示曾观察 Agent 执行该失败路径。

## 平台说明

partial 审查检出由 `git worktree add --detach` 建立。Windows 与 POSIX 都使用该检出在本平台上的原生绝对路径作为 `projectRoot`；Reviewer 沿用现有规则，以规范化路径比较启动目录与 `projectRoot`。本 Change 不新增路径解析代码。

## Test Maintenance

- 保留 Apply 与 Reviewer 都包含 `CONTRACT_BEHAVIOR_GUIDANCE`、common 不包含它的断言。
- 更新绑定被替换措辞的模板断言。按项目规则，只为协议 token（`partial`、`Recurs:`）、fail-closed 门禁（partial 检出不合法时不返回意见）、禁止操作（partial 意见不写入 Quality）以及明确退役的措辞（“identify other affected paths”）保留精确文本测试；不为解释性文字、标题顺序或示例措辞写快照测试。
- 重新生成受管工作面后，生成面与源模板一致。

## One-time Verification

G6 验收：用户审阅修订后的 Propose 指引后，确认本项通过。未另做真实草稿对话实测；此确认不证明模型在实际对话中一定照做，也不替代整个 Change 的独立审查。

原计划（仅作证据缺口的参照）：用 `record-lifecycle-and-free-stage-switching` 的真实提交做对照回放：旧版与新版指导分别放入隔离 worktree，模型、设置与输入相同，不泄露后续轮次的意见。模型使用 `(llmgw) gpt-6.2-sol`，thinking 级别 high。

- **Reviewer**：从第 14 轮提交 `934f2e3fd` 出发，以第 14、15、16 轮的阻断项为隐藏答案，看一轮找出多少、标注格式是否正确、有无误报。
- **Apply**：从第 13 轮提交 `f1a71b6d0` 及当轮意见出发，以第 14 至 16 轮的问题为隐藏答案，看送审前是否列出清单、能否自行发现并修补后续问题、有无无关改动。
- **泛化**：另选一个未参与本设计、具有明确行为边界的 Change，以其后续审查意见为隐藏答案。

每个场景、每个版本至少运行 2 到 3 次。分别比较已知缺陷的发现、误报、无关改动与成本，不以轮数论成败；未观察到改善就如实报告，不以“对照已执行”冒充有效。测试模型不可用时报告证据缺口，不换用其他模型冒充结果。

当前验收：不重跑旧版或历史组。保留已有新版实测及其与桌面推演的区别；补充盲测按一次 Apply 加一次独立 Reviewer 对修后提交的发现去重，发现和已验证修复分列。80% 是期望而非收束门槛。以报告列明结果、未裁定项、无关改动、已知成本，以及无法匹配旧版和推断改善的局限结束 G7。本轮允许在已保存基线上调整提示词措辞，不改变 CLI；Propose/CLI 的后续设计另开 Change。

## Risks / Trade-offs

- [提示词不能保证模型照做] → 以对照回放检验实际行为变化；未改善时如实报告，不扩大为机制改造。
- [清单膨胀，拖慢每轮送审] → 清单以契约保证为单位，用户或契约排除的情况只写一句理由，不遍历全仓。
- [审全要求带来误报] → Reviewer 仍须以证据判定，不把排除的情况当作缺陷；回放分别统计误报。
- [partial 审查增加次数与 token] → 三个条件同时满足才发起，只剩最后一部分工作时不发起；修正后不强制再审。
- [partial 检出残留] → 意见返回后删除该检出。委派结束且没有有效意见时，只在重试仍需使用时保留该检出，用毕即清理。
