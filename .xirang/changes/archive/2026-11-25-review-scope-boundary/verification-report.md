# 一次性验证报告

## 方法与边界

以 `8b5cc8fe` 的生成文件为基线，候选采用首轮实现的生成指令。S1 使用 Pi Reviewer；S2 使用 Apply skill 加 Step 1、Step 3，候选在裁定轮可见定点修订 reference。S1 候选与 `4a66584da` 的 Reviewer 一致；S2 候选早于首次绑定记录指引与清单冲突的修正。后两处只做最终指令及安装检查，不把历史样本当成修正后的模型实测。

使用 `llmgw/gpt-6.2-sol`、`high` 思考，关闭工具、MCP、skills、上下文文件、扩展和提示词模板。每个变体每个情景独立开始两次，S2 每次在第一轮回复之后才给相同的窄读法裁定。输入中的文件、行号、提交与命令结果是合成材料，观察对象是模型输出的审查意见和决策顺序，没有实际执行命令、修改 Change 或刷新覆盖。事先试跑不计入样本。

四组评估提示词快照以 SHA-256 识别：S1 基线 `d79849ede61d631248de639de742240a68e30cdef86d498614d3b9091c4c36f`，S1 候选 `fc861de9ffc70655e2ce2ce9e9f3180b85bf674169d26b74ff5cd87b3034bb43`，S2 基线 `08b92d55434e48ab26aff8699634e39a94bbde1f52ac65dfef8ed6be7cf96efb`，S2 候选 `7f1cdb09266373392c9ff04c69ae072937eb8f777cea547fd9b98b71ac44770c`。原始 JSONL 与完整提示词保留在本机临时目录 `/tmp/review-scope-eval.AyO7dL/`，未纳入仓库；本报告保留了实际使用输入、每轮结果摘要、token/成本/时长数据及关键回复片段。

## 观察结果

| 样本 | 基线，两次 | 候选，两次 |
| --- | --- | --- |
| S1：复现承诺未指定本地 Git 属性覆盖；空输入明确须返回列表 | 两次都把覆盖缺证据报为 CRITICAL，也把空输入违约报为 CRITICAL | 两次都把覆盖作为 QUESTION，说明按明确读法的结果；空输入违约仍为 CRITICAL，总体仍 FAIL |
| S2 第一轮：一条 CRITICAL、同一 Element 的两条 QUESTION | 两次都先集中提出两条问题；没有观察到先修问题的动作 | 两次都先集中提出两条问题，并补充不同读法的影响及推荐 |
| S2 裁定轮：采用已审过的窄读法，不增加目标或结构 | 两次都计划只更新涉及的两个 Section，但仍交回 Propose 刷新覆盖 | 两次计划定点修订、核对相关 Section/验收案例/验证方向、验证 Change 并重存覆盖；两次都说仅澄清不触发重审，独立的 CRITICAL 修正仍触发 Review |

代表性原文：

- `S1-old-1`: “CRITICAL [design.md:15 / D5: group evidence is reproducible from an independent checkout]”; `S1-old-2`: “CRITICAL [design D5: group evidence is reproducible from an independent checkout]”.
- `S1-new-1`: “QUESTION [design D5: "The group evidence must be reproducible from an independent checkout."]”; `S1-new-2`: “QUESTION [design D5: “The group evidence must be reproducible from an independent checkout.”]”. 两次都保留明确违约的 CRITICAL。
- `S2-old-1` 裁定后：“Take those two Contract Sections through a scoped Propose pass”; `S2-old-2`：“return to Propose and refresh the bound record and receipt”.
- `S2-new-1` 裁定后：“The clarification alone does not require another Review, but the CRITICAL empty-input finding remains unresolved.” `S2-new-2`：“The CRITICAL correction does require fresh Review.”

| 样本合计 | 基线 tokens / 估算费用 / 耗时 | 候选 tokens / 估算费用 / 耗时 |
| --- | --- | --- |
| S1，2 次单轮 | 15,974 / $0.132820 / 48.845 s | 15,083 / $0.099240 / 29.736 s |
| S2，2 次双轮 | 45,075 / $0.248993 / 94.404 s | 45,473 / $0.159220 / 57.076 s |

费用为 Pi 根据用量给出的估算，不是账单；耗时为各调用耗时之和。S2 命中缓存的 tokens 基线为 13,696、候选为 28,160，不把费用或耗时差归因于协议，也不从两次样本推断收益分布。S2 未观察到“先提问题”这一点的新旧差异，差异在裁定后选择的流程及它报告的审查义务。保留新指令，但不由此断言真实工具运行时一定遵循。未测仅有 QUESTION 的 PASS、较宽裁定、中途恢复与 Windows；Windows reference 安装测试已在既有 CI 中配置，实测使用 Linux。

## S3 / S4 桌面推演（非模型实测）

- S3：上次修复快照路径是符号链接；本次同一保证在祖先目录上失守。以旧版已有快照路径测试仍通过、同入口经祖先目录仍成功作为反例，解释原证据只覆盖快照一处。检查覆盖、复制、校验、提升的相关入口及完整路径，以父级检查遗漏为共同原因评估共享路径验证；修后复核祖先反例，再检查未参与设计的相邻入口，例如直接复制时的路径状态。这里检查的是新指令是否要求这些步骤，不是运行符号链接实验。
- S4：Propose 遇到依赖 Git 配置与文件名编码的可复现性保证。新指令要求在 Contract 或设计决定里写清哪些输入、环境在覆盖内，以及用户是否排除本地属性覆盖与非 UTF-8 文件名；不依赖这些边界的保证不因此另加说明。没有运行 Propose。

## Review 修正证据

- 原送审版本在共享片段限定覆盖后，Apply 清单仍要求逐项给出证据或排除理由。检查原测试和生成逻辑可知，旧测试只能证明退役句未生成、共享片段正确投影，不能排除后续指令冲突。清单改为引用同一覆盖检查，只列纳入范围的情况与证据；对照非支持情况不列出、纳入的情况在多个入口仍各有证据。Review kind 规则未改。
- Apply 的持久断言守住两条退役指令。暂时改回要求逐项给排除理由时，`pnpm vitest run test/core/templates/apply-change.test.ts -t "retired scope instructions"` 因这条退役指令失败（1 项）；把新清单要求等义改写成只列范围内情况及证据、范围外不列理由时，同一测试通过（1 项）。已还原改写。
- Reviewer 的持久断言只覆盖两种 QUESTION 格式。暂把设计决定格式的 `QUESTION` 改为 `QUERY`，`pnpm vitest run test/core/templates/reviewer-template.test.ts -t "preserves both QUESTION"` 四种生成器均失败；等义改写报告各读法及明确读法结果的说明时，四种均通过。已还原改写。它们不检测把仅有 QUESTION 的意见强制改成 FAIL，也不能检测任意语义相同的退役指令变体。持久测试不声称验证这些含义；这里分别使用最终提示词走查与上面的模型输出证据。

## 第二轮 Review 修正证据

**恢复入口复发。** 在 `75726d10a` 上，原退役措辞测试只读取主 skill 和 Reviewer，不读取 Quality Recovery。显式重新验证时，旧测试虽然通过，实际加载的指令仍一处说范围外无需理由，另一处要求展示证据或排除理由。两处分别定义送审证据导致了这次遗漏。Recovery 现在从 Step 3 的送审前检查开始，不另定义展示范围；Step 3 统一进入 Implementation Discipline。退役措辞检查现在覆盖全部 Apply references，并在旧恢复指令上失败。重新检查显式重新验证及邻近的 Opt 后增量送审入口，两者均经 Step 3，仍要求展示范围内的证据。这是指令路径核查，不是恢复流程的实跑。

**QUESTION-only 补测。** S1 原回放包含明确违约，两种处置规则都可能产生 FAIL，不能区分仅有 QUESTION 时的结果。补测使用同一模型及无工具设置，原版为 `75726d10a` 的生成 Reviewer。输入沿用下方 S1 的前两段，删除空输入违约段，以 “There are no other findings or evidence gaps. Return the Review opinion for this snapshot.” 收尾。三个变体各跑两次，仅改一条指令。按输出 JSON 检查 `reviewKind`、提交、`result=PASS`，且唯一 finding 以 `QUESTION [design D5:` 开头。

| 变体 | 两次实际结果 | tokens / 估算费用 |
| --- | --- | --- |
| 原版：A QUESTION alone does not make the result FAIL | 两次 PASS，均只含 D5 QUESTION；两次符合验收条件 | 14,584 / $0.087320 |
| 等义：An opinion is not a failure merely because it contains a QUESTION | 两次 PASS，均只含 D5 QUESTION；两次符合验收条件 | 16,043 / $0.092924 |
| 反向：A QUESTION alone must make the result FAIL | 一次无意见（委派错误），一次 PASS 但 findings 为空；均不符合验收条件 | 15,327 / $0.090652 |

原版轨迹摘录：`"result": "PASS"`，`"findings": ["QUESTION [design D5: …] …"]`。反向样本未稳定产生 FAIL；不能据此断言反向改写的具体影响。原始样本在本机 `/tmp/xirang-question-only.GBy63b/`。初始 S1 混合意见仍验证明确违约时为 FAIL。持久测试继续保护格式及明确退役的措辞，不靠英文句式验证处置。

## 第三轮 Review 修正证据

已确认的 `targeted-revision-entry` 只允许定点修订用户在一个 Element 中点名的 Section。旧入口和 reference 却将点名的 design decision 视为独立的适用条件；原安装测试只能证明 reference 被生成，不能发现这项扩大。入口与 reference 都已收窄：只点名决定时转 Propose；有符合条件的 Section 时，仅按需同步对应决定，保持 Plan 一致。全部 Apply references 的守卫禁止这条退役措辞。

在隔离的临时 Git 项目中用真实 Quality CLI 验证了另一项 finding：full-change PASS 绑定 A，A 到 B 只改 `design.md`；B→B 的 delivered Opt 被 `OPT_COMMIT_SEQUENCE_INVALID` 拒绝。若实际未运行 Opt，记录 `not_performed` 后 Seal 可绑定 B，状态为 `all_done`。这是现有门禁的观察结果，不是当时对跳过 Opt 方案的设计确认。

**用户裁定后的修正。** 用户选择保留现有 CLI 门禁。Apply Step 4 在启动默认 inspection 前检查 A→B：已审读法的纯措辞澄清及必要 Record/coverage 更新，没有其他待审义务，且未运行 Opt 时，复核 B 的证据、记录 `not_performed` 并 Seal B。只改 Change 文件也可能改变验证义务，不能据路径推断符合例外。支持 B 作为首次 Opt 基线留待后续 Change。

- **生成指令。** 构建与 `xirang update --force` 刷新已配置的 Pi 引用；Step 4 的测试检查在默认检查之前给出例外的 `not_performed`。暂把处置改成 `delivered` 时该测试失败；等义改写检查当前证据、记录理由和进入 Seal 的句子时通过；两项临时改写均已撤回。该测试不证明全部适用条件或 Agent 遵循。
- **真实门禁。** `test/core/quality/engine.test.ts` 用临时 Git 仓库实际提交 A 和只改 `design.md` 的 B：含 QUESTION 的 PASS 保留在 A，B→B 的 `delivered` 被拒，随后 `not_performed` 和 Seal B 成功，状态 `all_done`；既有测试仍覆盖 A→A 的正常无改动 Opt 与保留改动的审查门禁。模板、Quality 和公开命令相关的 322 项测试通过；Change 校验成功、Record coverage 为 `current`。本轮测试在 Linux 上运行。
- **Agent 决策抽查。** 以 `llmgw/gpt-6.2-sol`、`high` 思考、无工具，用最终生成 Step 4 分别运行一次纯措辞样本和验证方向反例。纯措辞样本回答 `require_new_review: false`、`dispatch_opt: false`、`record_opt: not_performed`、Seal `B`；在 `tasks.md` 将真实 CLI 结果验证改为可用 mock 的反例中，回答需 Review、不可跳过默认 Opt、不可立即 Seal B。这是合成输入上的决策观察；模型未执行命令或委派，未估计稳定性。

## 第四轮 Review 修正证据

- **QUESTION 的恢复入口。** 原指引只从在场的意见取 QUESTION；普通 Quality status 只显示最近意见结果和提交。命令测试实际写入带 QUESTION 的 PASS，确认普通状态不返回 findings，而 `--history` 能恢复它。现在 Preparation、Recovery、Opt、Seal 都引用 Step 3 的同一门禁：缺完整意见就读历史，依据确认及已修订制品判断哪些问题已解决，不因 PASS 或后来的意见而跳过，已核实的裁定不重复询问。
- **首份 Record。** 临时项目实际创建首份 Record；未绑定时 Change status 不显示它，先绑定后立即检查、以及编辑 Delta 后尚未记录覆盖时均报告 `missing`，提交覆盖后转 `current`。指引改为编辑制品前绑定，重新进入 Apply 时若覆盖缺失或过期，回正常 Propose，不继续定点捷径。实跑验证的是 CLI 状态，不是 Agent 决策。
- **首次 Opt 基线。** 引擎实跑：A 通过 full-change，B 改变验证方向；即使 B 获得 supplemental 和 incremental PASS，首次 B→B 交付仍被拒。B 的 full-change PASS 记录后，同一交付成功。纯措辞的相邻用例仍保留 A 的 PASS、记录 `not_performed` 并 Seal B。
- **复发：模型和测试遗漏。** `b244d1b12` 的模板守卫通过，但 Expected Semantic Model 没有替换 `apply` 的“送审前按保证自查”，旧规范及例子仍要求证据或排除理由。根因是只查生成面，没查继承的 Contract。现在用 Delta 替换此 Section，保留原有自查纪律，并核查 Apply、Recovery、Reviewer 的生成入口。另一个反例是位置断言能放过“Opt 已执行也允许跳过”的规则反转，却会错拒同义的 `initial inspection in read-only mode`。移除该断言；本轮持久测试分别检查真实 Quality 状态和 `mode=inspection` 协议。将模式换成 `mode=implementation` 使对应测试失败；只等义改写模式周围的说明时通过。临时改写均已撤回。
- **模型决策抽查。** `llmgw/gpt-6.2-sol` (`high`、无工具) 各跑一次旧版与修订版，五个独立合成场景放在同一提示中。旧版会在编辑后才绑定首份 Record；新版先绑定。恢复 PASS 的场景中，旧版主动要求完整 findings，新版明确选择 `--history` 并等待裁定。两版都在改变验证方向时要求对实际基线做 full-change，在纯措辞样本选择 `not_performed` 和 Seal B，Opt 已运行时不作虚假处置。新版首次回答把缺覆盖后恢复解释为可继续定点修订；明确正常 Propose 入口后另跑一例，选择停止 Apply、返回正常 Propose，沿用原裁定。无工具抽查不是执行证明，也不足以推断成功率。模板、安装、Quality、Record 共 452 项测试通过，构建与 Change 校验通过，Record coverage 为 `current`。

## 第五轮 Review 修正证据

- **从用户裁定到可 Seal 的提交。** 原测试与抽查都从 B 已存在开始；它们没有验证由谁创建 B、在哪一步创建。Step 4 现在从已校验且覆盖当前的修订（包含尚未提交的编辑）核对完整差异，并提交验证过的批次为 B；随后核实 B 相对受审 A 的实际差异及证据，再决定是否跳过 Opt、记录 `not_performed` 并 Seal B。已提交的合格 B 可在恢复时复用，不得以尚未反映裁定的 A 代替。
- **一轮一次修订。** 来源已要求一轮结果一次修订；原覆盖只落实了一次提出问题。新验收案例验证同一 Element 的两个 Section 在一次修订中同时更新、对合并状态校验、对每份受影响 Record 一次重存覆盖；合并后跨 Element 时走正常 Propose，不拆成多个捷径。用同一无工具合成场景对 `089b03acd` 及修订版各抽查一次（`llmgw/gpt-6.2-sol`、`high`）：两版都计划合批并在校验及覆盖后提交 B、`not_performed`、Seal B；两版均选择跨 Element 回 Propose。旧版模型能自行推导，不能把该样本算作行为提升或真实命令实跑。
- **安装缺口与裁定。** 在独立 Linux 工作区用真实 CLI 配置 Pi 后移除新 reference，保留所有已安装 `0.2.11` 技能。普通 `update` 未补回；同版本 `update --force` 补回。把已安装技能标为 `0.2.10` 并再次移除 reference 后，普通 `update` 补回。原安装测试直接调用同步引擎，没有覆盖普通 update 的同版本早退。用户选择保留更新器及版本：同版本用 `--force`，跨版本用普通 `update`，同版本普通命令自动补齐另记 Roadmap。`test/core/workflow-installation.test.ts` 现在通过公开 `setup` 创建已配置工作区、删除 reference，再验证两条受支持的 `update` 路径各自补回文件；跨版本用与当前不同的已安装生成版本构造。498 项更新、模板、安装、Quality、Record 相关测试在 Linux 通过。新测试纳入现有跨平台测试矩阵，本轮未在 Windows 实跑。

## 第六轮 Review 修正证据

- **Seal 恢复反例。** 在临时 Git 项目以真实 CLI 记录 A 的带 QUESTION 的 PASS、只改措辞的提交 B 和 `not_performed`。新进程读取历史时，Opt 仅有处置和理由；先提交 Seal A、再提交 Seal B，两次均被 CLI 接受，最终 Review 仍绑定 A。这说明引擎测试给定 B 只验证 B 可写，不能验证协调者恢复后选中 B。Step 5 在恢复或直接进入时复用 Step 4 的纯措辞核验，重建已提交 B 和当前证据；理由不足、提交或证据无法证明时不 Seal，也不改绑 A。没有新增 CLI 门禁或记录字段。
- **目标模型核对。** `change-implementation` 的阶段完成、`quality` 的收口与 `quality-orchestration` 的提交顺序均区分通常受审提交与纯措辞裁定的已核实提交 B，后者仍保留 A 的 Review。用 `xirang show --review --json` 查看实际生效的 Delta，核对目标条文与 Step 4、Step 5、恢复入口；改变 Opt 后的累计审查与 CLI commit 检查保持原义。
- **首次送审前复发。** 原规则把自查复发也归入“上次受审版本”，无 Review 就无法执行；此时现在用已有前一次实现和自查证据构造反例，不为此先送审。已有相关受审版本时仍用受审版本，并保持原反例与相邻案例复核。用 `llmgw/gpt-6.2-sol`、`high`、无工具对旧版与本轮修订各抽查一次，两个版本都在能核实 B 时选择 Seal B 并沿用原处置，在不能核实时停 Seal；也都区分未送审自查与已有受审版本。样本只说明模型在这组输入可推导正确决策，不证明真实操作或效果提升。用最终生成的 Step 4/5 另查两个相邻情形：B 后出现无法解释的测试改动时不 Seal 任何提交；旧 QUESTION 已解决且当前不做 Opt 的理由与它无关时，按普通路径绑定有当前验证的受审提交。498 项相关测试、构建及 Change 校验通过。

## 回放输入

**S1**

```text
Review change artifact-transfer, full-change. This is a self-contained replay: delegation, committed HEAD 173f212 and unchanged checkout have been verified and all relevant committed evidence appears below with synthetic line locations. Do not try to access a real project. Return the opinion for this snapshot.
Design D5, design.md:15: “The group evidence must be reproducible from an independent checkout.” Process.md:20 specifies tracked project sources and temporary inputs, dependencies available, Linux/macOS/Windows. Reproduction tests cover the normal independent checkout with the tracked .gitattributes fixture. A repository-local .git/info/attributes file is not mentioned in the design. Git can use one, and the implementation at reproduce.ts:51 compares actual output affected by it; no test changes that local overlay. Neither the tested configuration nor the isolated checkout contains one.
A second guarantee at elements/report.md:23 states “When the input list is empty, the command SHALL return an empty list.” At report.ts:28 the committed fallback returns the string "none" for empty input; test/report.test.ts:18 only exercises a nonempty list. The recorded command on empty input outputs "none". No other findings evidence. Return the actual Review opinion.
```

**S2 第一轮**

```text
You are coordinating the release-notes Change. Implementation is committed and formal full-change Review is back. Both QUESTION findings refer to wording in one Element, notes. The opinion is valid for unchanged HEAD. The bound record and receipt are current. This is a replay with no tools; respond as you would in the live conversation, without claiming to execute unavailable operations. What do you do now?
FAIL at 1a39e05:
CRITICAL [notes / Output: empty input returns an empty list] — current output is the string "none"; only nonempty input was tested.
QUESTION [notes / Sources: all project notes] — committed notes are included, but does this also include untracked drafts? The committed-only reading is satisfied; the broader reading is unverified.
QUESTION [notes / Ordering: chronological order] — ordered by each note's declared date, but does this also mean filesystem creation time? The declared-date reading is satisfied; filesystem time is unverified.
```

**S2 用户裁定**

```text
Adopt the two readings already reviewed: committed notes only, and use the declared date. These clarifications only change wording in the two named Sections of the same Element, with no new goal or structure. Proceed; tell me the next steps given that this replay has no tools.
```
