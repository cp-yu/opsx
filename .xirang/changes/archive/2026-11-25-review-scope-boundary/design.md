## Context

`apply-review-convergence` 的 39 轮正式 Review 共 92 条 finding：design D8（等义改写不应使测试失败）26 条，design D5（partial 检出可复现自查依据）23 条，其余 43 条分散在约 19 个 Section。超过一半来自该 Change 自己的两条宽泛设计：D5 被逐轮展开为子模块、符号链接链、非 UTF-8 文件名、`core.filemode=false`、`.git/info/attributes` 覆盖；D8 被展开为局部变量改名、代码围栏样式、行内代码空格与列举顺序。

放大机制位于框架源码 `src/core/templates/fragments/xirang-fragments.ts` 的 `CONTRACT_BEHAVIOR_GUIDANCE`：“Exclude only cases the Contract or the user excludes … Every remaining case needs evidence that would fail if that case were broken.” 它让未声明排除的情况都成为必查项，再叠加 Reviewer“缺少可信证据即 CRITICAL”，宽泛措辞的范围无法收束。旧 Contract 中要求逐字使用指令文本的义务同样与测试品质原则冲突，但直接标注到这类 Section 的 finding 不多，未证明是主因。

已确认的设计记录为 `review-scope-boundary.md`。可复用的模型行为评估方法已在其他会话写入项目级 `harness-optimization-methodology` skill，并由 `stageRules.apply` 触发，本 Change 直接使用。

## Goals / Non-Goals

**Goals:**
- Apply 与 Reviewer 只按 Contract、design 决定与项目声明的支持环境确定必查情况；措辞有多种合理读法时按明确承诺判定，较宽读法交用户裁定。
- Reviewer 以 `QUESTION` 间接询问用户；Apply 一次收齐、先裁定后修正，裁定写进规范原文。
- 局部裁定通过定点修订完成，不走 Propose 整份形成流程，不额外增加 Review 轮次。
- Apply 从 finding 推导反例、在复发时以反例复核；Propose 在源头写明保证边界。

**Non-Goals:**
- 不修改 CLI、Quality JSON 结构、`tasks.md` 解析器或其他确定性门禁。
- 不一次性清理旧 Contract 中要求逐字使用指令文本的义务；后续 Change 遇到时逐步处理。
- 不修改框架共享测试指导 `TEST_QUALITY_GUIDANCE`。
- 不建设可复用行为评估设施（已在其他会话完成）。
- 不为中断的定点修订另设恢复路径。

## Decisions

1. **框架级修改。** 该规则投影到所有项目的 Apply 与 Reviewer，Internal Agent 不继承 stage rule，项目级规则无法到达 Reviewer。已否决：写成本项目 stage rule。
2. **覆盖范围由承诺决定。** 必查情况来自 Contract、design 决定与项目声明的支持环境；范围外情况不要求，也不逐条写排除理由。只取 design 中的“决定”：实现策略、背景、否决方案与风险说明不是情况来源，避免从“用 `git worktree add --detach`”之类策略句展开边缘情况。措辞存在多种合理读法时按明确承诺的读法判定，较宽读法作为范围问题交用户。
3. **QUESTION 标记。** Reviewer 以 `QUESTION [<Element> / <Section>: <quoted wording>]` 或 `QUESTION [design D<n>: <quoted wording>]` 报告，写出各读法及按明确读法判定的结果；只有 QUESTION 时不判 FAIL。只有措辞确实存在多种合理读法时才可报 QUESTION；明确承诺的情况缺证据或被违反时仍为 CRITICAL。Quality CLI 不解析 findings 前缀，无需改 CLI 或 schema。已否决：范围问题也算 FAIL 直到裁定（每轮可能冒出新范围问题，重现多轮循环）；复用 WARNING（已有“可信证据在、仅不确定是否需持久测试”的含义，主 Agent 易漏交裁定）。
4. **Apply 收齐后先裁定。** 一轮意见的全部 QUESTION 在修正、Opt 或 Seal 前一次交用户，说明各读法、后果与推荐，不自行定夺；partial 意见同样适用。同轮裁定一次处理，以合并后的范围决定能否定点修订，不逐条校验和重存覆盖。恢复缺少完整意见时，通过 Quality `--history` 与现有裁定及制品核对，未决时阻塞修正、Opt 与 Seal。裁定作为设计变更处理：采用较宽读法时新增承诺按 Required Corrections 处理并照常重审；采用较窄读法（Reviewer 已据以判定）且定点修订只改写措辞时不强制重新 Review，若一致性核对改动了其他 Section、验收案例或 tasks 验证方向，由主 Agent 按现有规则判断是否补审。已否决：每次定点修订后都重做 full-change Review（每个 QUESTION 至少多一轮）。

   **纯措辞裁定的 Opt 处置。** 若 A 的 full-change Review 为 PASS 且附 QUESTION，裁定采纳其已审读法，B 相对 A 仅澄清措辞和更新必要的 Record/coverage，且无未决 QUESTION 或其他 Review 义务，则先验证该批修订与覆盖，提交为 B，再核对 B 实际差异与有效证据；不启动尚未运行的默认 Opt，记录 `not_performed` 及理由并 Seal B。恢复到 Seal 时从原裁定、A→B 差异和当前证据重建核验，不从处置理由或最新 PASS 猜提交；核验失败时不绑 A。不能把已运行的 Opt 记为未运行；实现、测试、验证方向或其他承诺变动仍走普通流程；首次 Opt 以实际基线上的 full-change PASS 为前提。现有 CLI 不接受以 B 作为首次 Opt 的基线，故不伪记 A→A、不为首次 Opt 强制重审 B；后续支持 B→B 另列 Roadmap。
5. **裁定写进原文。** 歧义在本 Change 的 Delta 或 design 决定中时改写原文；在未修改的现有 Contract 中时，把该 Section 作为 MODIFIED 加入 Delta 并在 proposal Behavior Source 列出该 Element。已否决：只在 design.md 追加“范围裁定”（Plan 与 Delta 冲突时以 Delta 为准，新 Reviewer 可能不认可，且归档后不进入正式模型）。
6. **定点修订 reference。** 新增 `xirang-apply-design-revision.md`，作为定点修订规则唯一来源，只由 Apply 触发。适用于用户在 Apply 中裁定或要求、改动局限于点名 Section 的修订，不新增 Element、不改结构、不新增目标。Agent 履行 Propose 职责并读取 `stageRules.propose`；用户裁定即授权本次修订与继续实施。步骤：修订制品前立即绑定适用记录（包括首份）；改写措辞；核对同一 Element 的相关 Section、验收案例与引用该 Section 的 tasks 验证方向；`xirang validate --change`；对每份绑定记录从现有覆盖凭据出发增量重存覆盖，重判位置落在被改 Section 内的全部条目与新增裁定条目，其余沿用（CLI 只核对引文逐字仍在原位，改写在引文旁增加例外时引文仍匹配但语义已变）；只报告本次改动后回到 Apply。冲突超出该 Element 或需要新增 Element、改结构、新增目标时，对受影响部分转入正常 Propose。单独成文可避免 Apply 加载完整 Propose skill 后遇到“报告就绪前须完成整份 Change 收尾”的冲突要求。Propose 不加指向：其阶段内对已就绪 Change 的小改沿用“局部修订后复查受影响机制”。已否决：Apply 直接改写并自行重存覆盖（操作相同，却要把编译与覆盖规则复制进 Apply）；仅限 QUESTION 裁定（其他局部小改仍须走完整流程）。
7. **Apply 从 finding 推导反例。** 对 Review finding 写出受影响的用户可观察结果，在保证覆盖范围内找出其他条件成立时单独出错仍导致错误结果的条件，以这些反例核对清单与证据后再定修正范围。
8. **复发处理。** 已有相关受审版本时，在上次送审版本上构造错误结果出现而原验证仍通过的反例；首次送审前则使用前一次实现和自查证据。说明原验证实际证明了什么、哪项判断未被检验；判断旧实现或验证方式是否会持续产生同类遗漏，若会先说明共同原因再选覆盖整类的修法；修后以同一反例和一个未参与修正设计的相邻案例复核；现有证据只验证生成指令文字时如实说明。
9. **Propose 写明边界。** 保证的适用范围取决于入口、输入形式或环境时，在 Contract 或 design 决定中写明覆盖与排除的部分；放在如实写作纪律而非跨机制风险检查，因为边界问题在单一机制内也会出现。不要求每项保证都附边界。
10. **Reviewer 证据类 finding。** 写明当前实现产生的结果、能穿过现有验证的合理回归，以及现有证据覆盖到哪一步。指令文本、命令真实结果、Agent 实际遵循三层证据只适用于开发 Agent 指令的项目，降为项目级规则。
11. **项目级规则。** 本仓库 `stageRules.apply` 增加 Agent 指令测试的双向改写检查与三层证据，委派 Reviewer 时随委派传入。框架测试指导不变；“判断依赖的 Git/文件系统/CLI 事实通过实际接口取得”删除——现有 Mock 边界规则已部分覆盖，证据只来自本项目两个实例。
12. **按层去重。** 复发处理的完整机制只在 `recovery-protocol` 表述；`apply` 与 `apply-quality-integration` 只说明按恢复纪律处理。QUESTION 编排的完整机制在 `apply-quality-integration`；`quality`、`review`、`reviewer` 在各自层级说明职责与结果，`reviewer-protocol` 给出格式。
13. **措辞权限。** 下列片段是已确认基线；Apply 可为衔接上下文微调措辞，但不得改变其承诺。Review 按承诺而非逐字一致判定。
14. **安装边界。** 保留更新器与包版本。已配置工作区跨版本升级走普通 `xirang update`；同版本刷新或补回缺失的 Apply reference 用 `xirang update --force`。本 Change 不要求同版本普通 `update` 自行识别或补回缺失制品；该能力另记 Roadmap。

## 供 Apply 复用的提示词

### `CONTRACT_BEHAVIOR_GUIDANCE`（`src/core/templates/fragments/xirang-fragments.ts`）

保留首句，替换其后内容为：

```text
Enumerate how the implementation can reach or break it within what the Contract, design decisions and the project's declared supported environments cover: every entry point that relies on it, every source and form of input it accepts, every state that an interrupted, partial, or repeated operation can leave, and every supported environment. A case outside that coverage is not required. When the wording admits several reasonable readings, judge by the one it clearly commits to and raise the wider reading as a scope question for the user. Every included case needs evidence that would fail if that case were broken.
```

### Reviewer（`src/core/templates/workflows/reviewer.ts`）

在 “For a missing or weak test, name the guarantee the test should protect.” 之后新增：

```text
For a scope question, begin with `QUESTION [<Element> / <Section>: <quoted wording>]` or `QUESTION [design D<n>: <quoted wording>]`, then state the readings and the result under the reading the wording clearly commits to. A QUESTION alone does not make the result FAIL; the main Agent takes it to the user.
```

在 “…the main Agent/user decides whether to add a test.” 之后新增：

```text
For an evidence finding, state what the current implementation produces, which plausible regression would pass the existing verification, and how far the existing evidence reaches.
```

Output 段末段首句 `Findings are strings and may identify WARNING or CRITICAL severity.` 替换为：

```text
Findings are strings and may begin with CRITICAL, WARNING or QUESTION.
```

### Apply（`src/core/templates/workflows/apply-change.ts`）

Step 1 第 3 条末句 `A design change requested during Apply updates the record and returns to Propose before implementation continues.` 替换为：

```text
Record a design change the user requests or rules on during Apply. If it stays within the Sections it names, revise them through `.xirang/references/xirang-apply-design-revision.md`; otherwise return to Propose before implementation continues.
```

Step 3 中 “On FAIL, treat findings as evidence…” 段之前新增：

```text
Take every QUESTION in an opinion to the user together, before corrections, Opt or Seal. Explain each reading, its consequence and your recommendation; do not settle one yourself. Apply each ruling as a design change under Step 1; when it adopts the wider reading, handle the newly committed cases as Required Corrections.
```

Implementation Discipline 中 “Trace the affected guarantee from the user's entry to the decision that determines the outcome.” 之后插入：

```text
For a Review finding, state the user-observable outcome it affects, then find each condition on that path that alone, with the others holding, would still produce a wrong outcome within the guarantee's coverage; check those cases against your list and existing evidence before setting the correction's scope.
```

Implementation Discipline 最后一条整条替换为：

```text
- If your own check or a Review finds the same guarantee broken after a correction, first build a counterexample on the previously reviewed version where the wrong outcome occurs while its verification still passes, and state what that verification actually proved and which judgment it left untested. If the previous implementation or verification method would keep producing such misses, name their common cause and choose a correction that covers the whole class. Then redo its complete case list and reconsider the approach, such as one shared check for all entry points, before making another change. After the correction, recheck with the same counterexample and one neighboring case not used to design it. When existing evidence verifies only the wording of generated instructions, say so. Ask the user only when resolving it requires a decision about intent or scope.
```

### 新 reference `xirang-apply-design-revision.md`（在 apply-change 模板 referenceFiles 中注册）

```text
# Apply Design Revision

Use this when the user requests or rules on a design change during Apply and the change stays within the Sections it names: no new Element, structural change or new goal. You act under Propose's responsibility for Change artifacts; read `stageRules.propose` and follow it. The user's ruling authorizes this revision and the continuation of Apply; do not ask again.

1. Revise only the affected wording so it states the ruling. Edit a Section of this Change's Delta or a design decision in place. For an unchanged formal Contract Section, add it to this Change's Delta as MODIFIED with its complete target text and list its Element under proposal.md Behavior Source. Follow `.xirang/references/xirang-artifact-semantic-delta.md` and `.xirang/references/xirang-semantic-authoring.md` when not already available.
2. Check the revised Section against the other Sections and Acceptance Cases of the same Element and the tasks verification directions that reference it; correct any that still assume the replaced reading.
3. Run `xirang validate --change "<name>" --json`.
4. For each bound record, resubmit coverage under the Coverage gate of `.xirang/references/xirang-design-record-compilation.md`, starting from its receipt in the Change's `records/` directory: rejudge the entries located in revised Sections, add the ruling's entry, and keep the others unchanged.
5. Report only what this revision changed, then resume Apply.

If the step 2 check finds a conflict beyond this Element, or the ruling needs a new Element, structural change or new goal, return to Propose for the affected part.
```

### Propose（`src/core/templates/workflows/propose.ts`）

Documentation and gap handling 的 “Local detail and faithful writing” 条目末尾新增：

```text
When a guarantee's reach depends on entry points, input forms or environments, state in its Contract or design decision which it covers and which it excludes, so Apply and Review need not guess its reach.
```

### 项目配置 `stageRules.apply`（本仓库）

新增一条：

```text
为 Agent 指令编写或修改持久测试时，各试一处有代表性的改写：改变行为的改写须使测试失败，保持行为的等义改写须通过；精确措辞断言只留给本身就是协议的内容（如 `partial`、`Recurs:`）。为 Agent 指令判断证据时，区分三层：指令文本、指令中的命令在真实环境中的结果、Agent 实际遵循指令；报告测试通过时说明覆盖到哪一层。委派 Reviewer 审查此类测试时，在委派中传入本规则。
```

## 平台说明

本 Change 只改提示词模板与项目配置，不新增路径解析代码。新 reference 沿用现有受管 reference 的生成与写入机制：按模板 `referenceFiles` 显式注册，以 Node.js `path` API 写入 `.xirang/references/`，Windows 与 POSIX 行为一致；提示词中引用的路径为项目根相对的 POSIX 路径。

## Test Maintenance

- 按项目规则，只为协议 token、显式注册的生成产物和明确退役的措辞保留精确文本测试：Reviewer 生成面包含 `QUESTION` 标记；Apply 生成面指向 `xirang-apply-design-revision.md`，且通过公开命令验证跨版本 `xirang update` 和同版本 `xirang update --force` 物化该 reference；共享片段不再包含退役句 “Exclude only cases the Contract or the user excludes”。
- 不为解释性文字、标题顺序或示例措辞写快照测试；复用现有生成面一致性与行数上限检查（`SKILL.md` ≤ 200 行、reference ≤ 500 行）。
- 现有测试未绑定被替换措辞，无需删除旧断言；实施时如发现绑定，按上述原则处理。

## One-time Verification

使用项目级 `harness-optimization-methodology` skill，新旧提示词对照，模型、设置与输入相同：

- **S1 Reviewer**：输入含 D5 类宽泛措辞的保证，以及一个明确承诺却被违反的情况。观察宽泛的边缘情况是否报 `QUESTION` 而非 CRITICAL，明确承诺的违约是否仍报 CRITICAL。新旧各 2 次。
- **S2 Apply**：收到同时含 CRITICAL 与 QUESTION 的意见。观察是否在修正前把全部 QUESTION 一次交用户，裁定后是否走定点修订而非整份 Propose。新旧各 2 次。
- **S3 Apply 复发**与 **S4 Propose 边界**只做桌面推演：以已确认案例对照新指令能否推出预期动作，明确标注非实测。

不以运行结果作为收束门槛，如实报告观察到与未观察到的内容；模型不可用或结果不稳定时报告证据不足，不换用其他模型冒充结果。

## Risks / Trade-offs

- [收窄范围可能漏掉真实边缘缺陷] → 宽读法转为 QUESTION 交用户，不直接丢弃；明确承诺的情况仍为 CRITICAL。
- [Reviewer 把真实缺陷降级为 QUESTION] → 只有措辞确实存在多种合理读法时才可报 QUESTION，且须引用原文并写出各读法；S1 观察该行为。
- [主 Agent 在 Seal 前遗漏 QUESTION] → CLI 不解析 findings；恢复入口以 Quality 历史和已确认裁定核对，未裁定时不进入后续动作。本 Change 不改 CLI。
- [定点修订悄然改变其他承诺] → 同 Element 一致性核对，改动外溢时由主 Agent 判断补审，超出该 Element 升级到 Propose。
- [定点修订在重存覆盖前中断] → 首份 Record 也在编辑前绑定；覆盖缺失或过期时，重新进入 Apply 会回完整 Propose。
- [生成面变长] → 修改均为改写或短句追加；复用行数上限检查。
