---
entity: element-declaration
identity: validation-commands
kind: capability-specification
parent: deterministic-operations
title: Validation Commands
definition: Validation Commands 是顶层 validate 的确定性校验能力。它支持活动 Change 与 Element Contracts 的单项、批量和类型选择，联合验证完整目标模型与任务结构，并按显式请求呈现共享编译器的差异预览；它只报告问题，不修改规范来源或生成持久审阅制品。
---

## Specification

### Section: Scope and Non-goals

顶层 `validate` SHALL 只校验活动 Change 或 Formal Element Contract，支持单项、批量、按类型过滤和显式预览。校验成功或失败均不写 Formal、Delta 或审阅制品；不提供 `--artifacts` 或制品级校验。它不解释 HTML 标签语义，不改变 Web 渲染。

### Section: Business Logic

Change 校验 SHALL 先识别四分区的记法、操作及 identity 前置条件，再在同一正式基线上物化完整目标，联合检查 Metamodel、层级、引用、Contract 与任务结构。不能将源文件作为附加模块复制。声明与 Section 可在同一单元共同生效；仅有 Contract 操作时不要求结构操作。Contract 与结构源分别诊断，合并判定。

Section 输入只接受 ADDED、MODIFIED、REMOVED；按宿主与 trim 后区分大小写的标题映射。ADDED 要求该 Section 尚不存在（新 Element 可以新增 Section）；MODIFIED、REMOVED 要求它存在。映射后只检查本次 ADDED、MODIFIED 的完整目标 Section，不只检查修改行。REMOVED 没有目标正文；未改动的旧 Section 缺少关键词不阻塞本次 Change。此范围不缩小完整目标的结构与引用校验。

Formal、Delta、预览、校验与交付 SHALL 按同一 Markdown 边界区分操作、Section、Acceptance Case 和示例；结构标记须出现在可承载该结构的位置。规范正文只取 Section 自身在首个案例前的 Markdown 正文文字，其中须有独立大写单词 SHALL 或 MUST；仅有 MAY 不满足。首行或后续正文行均可，包括仅有 `**Constraint**: The system MUST ...` 的情形。围栏、代码示例、原始 HTML 节点、链接地址和链接标题不提供关键词；链接标签的正文可以。围栏后的真实正文仍计入。LF、CRLF、CR 不改变判断。Markdown 认出的 HTML 块整体保留，不解释标签，也不跨节点追踪 script、template 或注释状态。用于校验的文字不替代 Formal 或归档中的 Markdown 原文。

### Section: Edge Cases and Exception Handling

任一源模块失败，整体 SHALL 失败，报告出错模块和位置，其余可解析内容仍可用。显式 `--preview` 可呈现确实可计算的部分，不声称目标完整；默认只报问题。Error、warning、info 指向源文件和结构化位置；错误给出可执行的修正指引（期望结构、示例标题和适用命令）。缺必要章节给出最小规范骨架并指向共享写作 reference。缺正文或必需关键词，说明 Section 自身需要什么正文并给出合规示例。

- 重复新增建议用 MODIFIED；修改不存在的 Section 报其名并建议 ADDED；宿主不存在时说明不能修改。删除不存在的 Section 报错。非法 RENAMED Sections 报 `UNSUPPORTED_OPERATION`，提示先 REMOVED 旧标题再 ADDED 新标题。
- 显式 Change 不存在或已归档时报告 unknown active change，不校验其他 Change。引用未知 Element 时指出 Delta 路径和语义错误，不改 Formal。
- 四分区没有 Semantic Delta 源单元时，有 `.delta-noop` 才豁免无差量错误；无标记则报告 `No deltas found` 类错误并说明允许的 Section 操作。仅含导航占位的 Element 单元须与 Formal 声明一致；该单元可通过校验但不产生语义操作，无需 `.delta-noop`。

### Section: 选择、输出与预览

`validate` SHALL 在交互终端无参数时提示选择。非 TTY、`--no-interactive` 或 `XIRANG_INTERACTIVE=0` 禁止交互；无选择时打印可用命令或 flags 并退出 1。唯一名称自动匹配；重名说明两类匹配、建议 `--type change` 或 `--type contract`，退出 1 且不执行。显式类型按指定类型处理；未知名称报告 not-found、给出可用的近似建议并退出 1。

`--change <name>` 选择一个活动 Change。`--all` 批量检查全部活动 Change 和有 Contract 的 Formal Elements；`--changes`、`--contracts` 分别过滤类型，不包含 archive。批量有界并发（默认约 6）。默认无问题时 stdout、stderr 均为空；问题写 stderr，JSON 以 item id、type 和具体 issue 定位，不输出通过回执、durationMs 或默认汇总。失败退出 1；非 strict 的 warning 不单独导致失败，`--strict` 将 warning 视为 error。非交互不显示进度、当前项、计数或 spinner。

只有显式 `--preview` 才在 stdout 呈现来自同一编译器和 Diff IR 的实体级 summary 与按类型和稳定 identity 标识的 concise entries；`--json` 不隐式开启预览，也不返回完整 before/after。有效空差异有空 entries；只有 Contract 差异时不显示虚构的结构变化。不创建 effective-change.md 等展示制品。

### Section: 任务目标校验

`tasks.md` SHALL 使用目标级布局：每个目标具有非空目标、一条或多条 Contract Section 引用、一条可观察验证方向及一个可更新的完成状态。多条引用以重复的 `- Contract: `<identity>` / Section "<title>"` 行表达，`- Verify:` 仍为一条。每条引用的 Element identity 与 Section 须存在于目标或 Formal Contract，任一条不存在即报错；只有一条引用的目标照常有效。不要求路径式锚点、Acceptance Case 或一对一 Check。校验不要求预列文件、命令、测试动作或证据，不从文件清单推测冲突，也不从目标排列推断用户顺序或技术依赖。用户指定的顺序由 Propose 与 Apply 对照确认来源及 Plan 审查。不符合上述目标级格式的任务内容 SHALL 报错。

Change 存在 `tasks.md` 时，校验 SHALL 以本 Change Semantic Delta 的 Section 条目与全部目标引用做显式比对：

- ADDED、MODIFIED 或 REMOVED Section 未被任何目标引用时，逐条报 WARNING，写明 Element identity 与 Section 标题。
- Element Declaration 为 REMOVED、该 Element 在 Formal 模型中有 Contract，且其 Formal Section 均未被引用时，只报一条 WARNING，写明该 Element；被移除 Element 没有 Contract 时不报。Delta 同时声明移除该 Element 的 Section 时，覆盖仍按整个 Element 判断，不额外报 Section WARNING。
- Section 匹配沿用引用校验的宿主 identity 与 trim 后区分大小写的标题。

没有 `tasks.md` 时不做任务校验，也不报这些 WARNING。这些 WARNING 只提示覆盖缺口，不判断 Section 是否需要实现；按既有规则不使默认校验失败，也不阻止依赖 Change 校验的目标模型写回，仅在 `--strict` 下视为 error。

### Section: Key Acceptance Cases

以下用例 SHALL 以实际目标结构、诊断、读回内容及写入前后的状态为准。

#### Acceptance Case: 注释不产生结构

以下有效 Element Delta 只新增 Real rule；注释中的 Section、Acceptance Case 都不进入模型结构；注释保留原文，其中的 SHALL 不能替代规范正文。
```markdown
## ADDED Sections

### Section: Real rule

Root SHALL keep the record.

<!--
### Section: Commented example
Root SHALL NOT be installed.
#### Acceptance Case: Commented case
This is an example.
-->
```

预览与交付后 Formal 回读均只有 Real rule；Formal 正文与封存的 Delta 保留注释原文。

#### Acceptance Case: 块后真实操作

以下 HTML 块里的反引号不是 Markdown 围栏；换成含反引号的 HTML 注释同理。随后的 RENAMED Sections 必须报 UNSUPPORTED_OPERATION；预览、默认交付和 --quick 都应拒绝，不写 Formal、不移动活动目录。
````markdown
## ADDED Sections

### Section: Real rule

Root SHALL keep the record.

<div>
```
</div>

## RENAMED Sections

### Section: Old rule
Root SHALL keep the old rule.
````

#### Acceptance Case: 正文按 Markdown 节点取词

```markdown
<!-- note --> <script>
const example = "MUST";
</script>
```
第一行是 Markdown 的 HTML 块，第二行是普通段落；其中的 MUST 计入，不因 HTML 的 script 含义排除。
```markdown
<template>
<p>example</p>

<p>Only MUST in template</p>
</template>
```
此例只产生 Markdown 原始 HTML 块，没有正文关键词；依据是 Markdown 节点，不是 template 标签。如果标签之间另有 Markdown 普通段落，按普通段落处理。
```markdown
Read [the guide](/guide "MUST")
```
只有链接标题含 MUST，不计入。链接的可见标签可以承载规范正文。标签属性里的 `<!--` 不另外开启一段跨节点注释，也不得因此吞掉后续 Markdown 正文。

`[The system MUST keep the record](/guide)` 可提供关键词；`<span title="<!--">Root MUST keep the record.</span>` 中属性不吞掉后续正文。把含 MUST 的代码放入 Markdown 代码围栏则不提供关键词。仅列 MAY 或仅在验收案例中出现 MUST 均不满足。

#### Acceptance Case: 只查本次目标正文

旧 B 缺词，只修改合法 A 时不因 B 失败。同时修改 B 则核对 B 的完整目标正文，包括未变化的行；B 若仍缺词即拒绝。删除 B 只核对操作是否合法，不查已删除的正文。

#### Acceptance Case: 验证入口与输出保持独立

无交互且未选项时退出 1；单项重名时提示指定类型。仅有 warning 时默认不失败，严格模式失败。单独给 --json 不输出差异；显式预览才输出实际可计算的 entries。

#### Acceptance Case: 目标格式与无差量声明

引用有效 Section 且有验证方向的目标不因没有文件或命令而失败；目标缺少验证方向时报错。四分区为空时有 .delta-noop 不报无差量，缺少该标记则报错。

#### Acceptance Case: 一个目标引用多个 Section

G1 有两条 Contract 行，分别指向存在的 `A` / Section "S1" 与 `B` / Section "S2"，并有一条验证方向：任务校验通过。把第二条改为不存在的 `B` / Section "Missing"：报错并指出这条引用。只有一条有效引用的目标仍然通过。

#### Acceptance Case: 未被引用的 Delta Section 报警告

Delta 对 `A` 新增 S1、修改 S2、移除 S3；tasks 只有 G1 引用 `A` / Section "S1"。默认校验退出 0，并有两条 WARNING，分别写明 `A` 的 S2 与 S3。为 G1 补引用 S2，并新增 G2 引用 S3（S3 仍在 Formal Contract 中）后，这两条 WARNING 不再出现。存在任一此类 WARNING 时，`--strict` 使校验失败。

#### Acceptance Case: 移除整个 Element 只报一条

Delta 只有 `B` 的 Declaration REMOVED，`B` 在 Formal 模型中有 S1、S2、S3；tasks 没有引用 `B`：只报一条写明 `B` 的 WARNING，不按 S1、S2、S3 各报一条。任一目标引用 `B` / Section "S2" 后不再报。若 Delta 同时列出 `B` 的 S1、S3 为 REMOVED，仍只报一条写明 `B` 的 WARNING；引用未显式列出的 S2 也不再报。被移除的 `C` 在 Formal 模型中没有 Contract：不报。

#### Acceptance Case: 没有 tasks.md 不检查覆盖

Snack 形成的 Change 没有 `tasks.md`，Delta 修改了 `A` 的 S1：校验不报未被引用的 WARNING。
