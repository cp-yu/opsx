---
entity: element-declaration
identity: reviewer-protocol
kind: element
parent: review
title: Reviewer Protocol
definition: Reviewer Protocol 定义 Reviewer 角色与只读约束、commit-bound 输入合约、6 步验证协议、严重性阈值与证据标准、验证维度、结构化 Review opinion 输出合约及跨工具 skill 路径兼容。
---

## Specification

### Section: Reviewer 角色与硬约束

`xirang-reviewer` SHALL 独立检查受托质量维度内的最终已提交实现，逐项引用判断证据，不依赖实现对话或 Apply 的完成声明，不修改项目状态。生成的 Role 起始段 SHALL 使用已确认的字面指令 `The main Agent supplies changeName, absolute projectRoot and reviewKind, plus any selected quality dimensions in the delegation. Derive changeDir from projectRoot and changeName.`；随后使用已确认的字面说明 `For every reviewKind, use the baseCommit-to-HEAD diff to identify the cumulative Change and committed HEAD contents as evidence. Full-change Review assesses the entire Change. Incremental Review assesses the assigned cumulative post-Opt changes and their affected behavior. Supplemental Review assesses the repair of a pre-existing Change defect missed by full-change Review and its impact.`。Reviewer 可使用主 Agent 可用的工具，包括用户提供的检索工具，但工具能力不构成写入授权。Reviewer 不执行 Propose 已由 CLI 完成的 Expected Semantic Model 结构合法性复检；实现与已确认设计冲突时 SHALL 报 CRITICAL，不因代码注释解释偏离而降级。

### Section: Reviewer 输入合约

主 Agent SHALL 提供 `changeName`、实际 checkout 的绝对 `projectRoot`、`reviewKind` 与受托质量维度；不传 `reviewId`、单独的 `changeDir` 或目标 commit。`reviewKind` 只接受 `full-change`、`incremental`、`supplemental` 或 `partial`。Reviewer 从 HEAD 确定目标 commit，从隔离元数据取得 `baseCommit`，用两棵提交树的累计差异导航，以已提交 HEAD 内容作为实现证据。无效位置、无效 `reviewKind`、缺失/无效基线或 HEAD、`full-change` 委派仅覆盖部分 Change 时 SHALL 停止并报告委派错误，不提交 FAIL opinion；一个质量维度内覆盖整个 Change 的 `full-change` 委派有效。审查开始与结束的 HEAD 不同也 SHALL 停止并报告，由主 Agent 对新 HEAD 重新委派。

`partial` 委派 SHALL 另外提供需审查的目标。此时 Reviewer 除接受与隔离元数据一致的 checkout 外，也接受 HEAD 为 `baseCommit` 的后代且为隔离元数据所记 `branchName` 祖先的独立检出；不满足时报告委派错误。Reviewer 审查指定目标及其影响的行为，以相同结构返回 `reviewKind` 为 `partial` 的意见；该意见只作提示，从不写入 Quality。启动目录与 `projectRoot` 一致、审查期间 HEAD 不变、不读未提交内容等其他输入规则同样适用。

`incremental` 委派指明所选的累计 Opt 工作，`supplemental` 委派指明所审修复对应的基线缺陷。主 Agent 用已有标识或简短行为描述区分同一 HEAD 上的不同对象；Reviewer 自行定位提交中的实现并追踪影响。定向委派缺少对象或所指不清时，报告委派错误，请主 Agent 澄清，暂不返回意见。

- **同一提交含两项基线缺陷的修复**
  - 同一 HEAD 修复 A、B 两项缺陷，主 Agent 仅指定 A 的修复作 supplemental 审查
  - Reviewer 从该 HEAD 独立审查 A 的修复及其影响；只给出审查类别和质量维度而无法区分 A、B 时，请主 Agent 澄清

- **Windows 上的独立审查检出**
  - 在 Windows 上以 `git worktree add --detach` 建立 partial 审查检出
  - `projectRoot` 使用该检出在本平台上的原生绝对路径，Reviewer 以规范化路径比较启动目录与 `projectRoot`

### Section: 6 步验证协议

Reviewer SHALL 对 `full-change` 中每个 Delta Section、`incremental` 与 `supplemental` 中受托语义和受影响行为、`partial` 中指定目标及受影响行为执行 Locate → Read → Analyze → Cite → Judge → Explain。`full-change` 的质量维度可分工，但每个受托维度均覆盖完整累计 Change。Reviewer SHALL 依累计差异、Semantic Model 关系、仓库搜索和 Section 关键词主动发现关联的实现与测试文件，在正面或负面判断前读取每个相关文件，包括未修改的调用方；不要求遍历全仓库所有文件。PASS 需要明确的可引用的最终状态证据；文件内容判断引用文件位置，缺失性判断引用搜索与空结果，不以 diff hunk 单独证明行为。

Reviewer SHALL 先依据当前契约、受审提交及行为证据独立检查，形成当前判断后再核对相关历史意见及对应提交。`Recurs:` 仅引用 Quality 已记录的 Review 意见。某条 finding 涉及的保证在此前意见中失守过时，SHALL 在该 finding 中加入 `Recurs: <此前 commit>`，并说明证据支持的原因：修正不完整、此前已可见的遗漏、后来引入的回归或需求变化；不以历史意见充当检查清单或当前证据。Reviewer SHALL 在判断测试证据前取得项目的测试品质指导；在本角色上下文已加载且仍现行时复用。

### Section: 严重性阈值与证据标准

Reviewer SHALL 从受托范围内的目标 Contract 及其 Acceptance Cases 独立确定当前提交的承诺，不以上游列项为界。分别报告已观察到的违约与证据不足；不另行交付一份保证清单。

Reviewer SHALL 以可观察行为与可信证据判断，而不以 Acceptance Case 与测试文件一一对应。要求的行为没有可信证据时意见为 FAIL；可测试却没有对应测试、或显然的行为突变仍能通过声称覆盖它的测试时，报告 CRITICAL。行为已有可信证据但是否需要持久测试不能确定时，在 `findings` 中报告 WARNING，允许意见为 PASS，并交主 Agent 和用户判断是否补测试。实现与目标行为矛盾、设计决定被违背或存在未由 goal、Delta Section、design 决定覆盖的 Change 行为改动时报告 CRITICAL。Reviewer SHALL 判断测试能否发现行为回归，而不以测试通过本身或目标复选框代替充分证据。证据类 finding SHALL 写明当前实现产生的结果、能穿过现有验证的合理回归，以及现有证据覆盖到哪一步。

措辞存在多种合理读法时，Reviewer SHALL 按明确承诺的读法判定，并把较宽读法以 QUESTION 报告；只有 QUESTION 时意见可为 PASS。明确承诺的情况缺少可信证据或被违反时仍为 CRITICAL，不得以 QUESTION 降级。保证的覆盖范围按共享保证检查判定为无边界时，即使 Contract 或 design 决定明确承诺了该覆盖，Reviewer SHALL 以 QUESTION 提出有界读法并按其判定，不把有界读法之外的组合实例逐条报告为 CRITICAL；有界读法内的情况失守仍为 CRITICAL。

Reviewer SHALL 对受托范围内的每项保证执行与 Apply 相同的保证检查；某一情况失守不结束对该保证或其他保证的检查。发现失守时，Reviewer SHALL 先找出使其失守的机制，在报告前检查该保证覆盖范围内同一机制可能到达的其他情况；每个机制报告一条 finding，列出确认失守的情况、检查后成立的情况与未能检查的覆盖部分，不在复现第一个实例后停止。所有失守或缺少证据的机制都须报告。Reviewer 不取得 Apply 的自查清单，独立列出各项情况。对已确认偏差，Reviewer SHALL 说明契约要求、实际行为及证据支持的根因；原因不明时区分已知与未知，故障成立不要求根因已证实。

- **同一机制的多个实例一次报告**
  - 来源路径校验只检查最终路径，快照路径、受管祖先目录与复制入口都会经过符号链接
  - Reviewer 以一条 finding 列出这三种失守情况、检查后成立的校验与提升入口，以及未能检查的部分；不在本轮只报快照路径、留待下一轮再报祖先目录

### Section: 三个验证维度

`xirang-reviewer` SHALL 依据受托工作检查 Completeness、Correctness、Coherence、Cleanliness 与最终项目状态对适用 Expected Semantic Model 语义的落实。`full-change` 检查所有目标级 goal 和 Required Correction；`incremental` 与 `supplemental` 检查受托工作影响的目标、修正与语义。仅有 tasks、没有 Delta Contracts 和 design 的 Change，完整 Review 检查目标完成情况并解释其他维度为何不适用。

Correctness SHALL 比较目标行为、边界和可观察结果与最终实现、测试及其他可信证据；一项测试可覆盖多个 Acceptance Case，明确归为一次性验证的证据仍有效。需要删除时搜索符号、路径及引用，以搜索命令和空结果支持不存在判断；发现残留为 CRITICAL。行为保持目标 SHALL 检查相关测试能否发现行为回归，并在需要替换旧形态时核对旧形态已消失；新旧实现违背目标而并存是 CRITICAL。Coherence SHALL 检查 `design.md` 的决策与实现一致。Cleanliness SHALL 依本次受托工作及其影响检查必要清理。对齐检查 SHALL 将最终项目状态与 Contracts、Declarations、Relationships、Metamodel、Views 中适用的 Expected Semantic Model 语义对照，不重做层级循环等确定性结构校验。

### Section: 结构化输出合约

有效审查 SHALL 返回一条符合生成的 Review opinion schema 的 JSON 对象，仅含 `reviewKind`、实际审查的 `commit`、`result`（`PASS` 或 `FAIL`）、`summary` 字符串和 `findings` 字符串数组；模型对齐结论使用自然语言字段，不新增 `xirangAlignment`、`evidenceFiles` 或 `reviewId`。生成的 Output Contract SHALL 使用已确认的字面指令 `Return one JSON object matching the generated Review opinion schema below. Bind the opinion to the commit actually inspected and report any changes observed during assessment.`，在 schema 后说明 `Use result=PASS only when evidence supports the assigned work; otherwise use FAIL and state concrete findings.`；不重复其他章节已有的只读、引用与编排规则。只有受托工作有充分证据才可 PASS；否则 FAIL 并说明具体问题。输入或审查快照失效时向主 Agent 报告错误，不伪造有效意见或写入 Quality。

每条 finding SHALL 以严重性和所违反的保证开头：`<严重性> [<Element identity> / <Section>: <具体保证>] — …`；保证来自 Change 的 `design.md` 决定时写作 `[design D<n>: <具体保证>]`。测试缺失或测试过弱的 finding 标注该测试应保护的保证。范围问题 SHALL 写作 `QUESTION [<Element identity> / <Section>: <原文摘录>] — …` 或 `QUESTION [design D<n>: <原文摘录>] — …`，写出各读法及按明确读法判定的结果。findings 以 CRITICAL、WARNING 或 QUESTION 开头。summary 不要求列出已检查的保证。

- **按保证标注**
  - 快照路径经过符号链接
  - finding 写作 `CRITICAL [candidate-commands / Business Logic: provenance never passes through a symlink] — …`

- **报告范围问题**
  - design D5 写“独立检出才可复现这组目标的自查依据”，未说明是否包含仓库本地 Git 属性覆盖
  - finding 写作 `QUESTION [design D5: 独立检出才可复现这组目标的自查依据] — 读法一：只含本组自查实际读取的已跟踪与未跟踪文件；读法二：还含仓库本地 Git 属性覆盖；按读法一已满足`，意见不因此 FAIL

### Section: 跨工具 skill 路径兼容

`xirang-reviewer` skill 文件 SHALL 通过 `path.join()` 构建安装路径，确保在 Windows、macOS 和 Linux 上的正确性。Skill 指令中引用的文件路径 SHALL 使用相对 POSIX 路径。

- **Windows 上安装 reviewer skill**

  - 在 Windows 上为 Claude Code 执行 setup
  - skill 文件 SHALL 写入到对应的 `agents` 或 `skills` 目录（路径使用 `path.join()` 构建）

### Section: 依据目标级任务与实际变更审查

Reviewer SHALL 依据目标 Semantic Delta、目标级 `tasks.md`、实际 commit 差异和可复现行为证据判断 Change 的实现范围与完成度，不依赖旧式 `Files`、`Verifies:`、`Preserves:` 或 nested `Checks`。Reviewer SHALL 自主定位相关实现与测试；不得仅因某个实际变更文件未在任务中预列而判定越界或未完成。目标 checkbox 不替代行为证据，目标未达到时 SHALL 给出基于 Contract 和项目证据的 Required Correction。

- **实现文件未预列**
  - 某个实现文件未在目标级 tasks 中列出，但 commit 变更涉及该文件
  - Reviewer SHALL 对照 Change 目标、Contract 与证据判断是否相关，不因缺少旧式 Files 声明单独报错

- **目标尚未实现**
  - 任务 checkbox 已完成，但目标语义缺少可信实现或验证证据
  - Reviewer SHALL 判定未通过并指出目标与证据缺口
