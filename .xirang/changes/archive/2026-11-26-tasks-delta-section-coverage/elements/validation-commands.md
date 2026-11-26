---
entity: element-declaration
identity: validation-commands
kind: capability-specification
parent: deterministic-operations
title: Validation Commands
definition: Validation Commands 是顶层 validate 的确定性校验能力。它支持活动 Change 与 Element Contracts 的单项、批量和类型选择，联合验证完整目标模型与任务结构，并按显式请求呈现共享编译器的差异预览；它只报告问题，不修改规范来源或生成持久审阅制品。
---

## MODIFIED Sections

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
