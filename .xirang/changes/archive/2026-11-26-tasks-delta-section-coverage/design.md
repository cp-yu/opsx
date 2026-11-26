## Context

- `src/core/parsers/task-structure.ts` 规定每个 Goal 恰好一条 `Contract:` 与一条 `Verify:`，第二条 Contract 行报 `unsupported-task-format`；tasks 写作指导也写的是 "one nested Contract reference"。
- 前两轮 Apply + Review 盲测都只命中 9 个预置遗漏中的 6 个。复查 `reduce-cli-context-output` 后发现：Delta 30 个 Element 只有 6 条 Goal 引用，未命中或仅由 Reviewer 命中的遗漏几乎都落在没被引用的 Element 上（如 `config-projection`、`arch-validate`、`change-archive`），唯一由 Apply 自行修复的遗漏所在的 `validation-commands` 被 G4 引用。
- Apply 入口已从全部目标 Contract 列出承诺，Reviewer 已独立从 Contract 识别应交付内容；本 Change 补的是 Propose 形成的 tasks 与 Delta 之间的覆盖。
- 任务结构由同一个 `validateTaskStructure` 供 `validate`、`status`、Neovim 写回（`expected-model-writeback.ts`，只拦 error）和任务进度统计使用。
- `compileChangeDelta` 返回的 `delta` 含 Section 条目及其操作与 Declaration 的 REMOVED；`base` 是正式模型。
- 此前的指导要求 Propose 逐项假设单个结果出错并反查 Verify 能否判出，把 Verify 当成完整验收标准。两轮 Propose 盲测中生成的 Verify 平均 350–390 字、最长 702 字，基本在改写 Contract，却仍会漏掉具体结果；`499a699e` 的 full-change Review 也以此判 FAIL。Apply 进场本就从目标 Contract 及其 Acceptance Cases 列出全部承诺，并按目标引用的 Section 实现和验证。

## Goals / Non-Goals

**Goals:**
- Goal 可以引用它兑现的全部 Section。
- Delta 中未被任何 Goal 引用的 Section（含被移除 Element）被确定性地摆出来，由 Propose 补齐或说明。
- 提示词改动只落在必要位置，规则各放一处。

**Non-Goals:**
- 不检查 Delta 之外的现有 Contract；不由 Propose 追踪代码层面的入口或调用方。
- 不修改 Reviewer 指令和 Apply 入口列承诺的指令。
- 不把 WARNING 升级为阻塞 error。
- 不处理 `schemas/semantic-model/schema.yaml` 中未被读取的 `apply.instruction`（已记入 `.roadmap/roadmap.org` 另行清理）。
- 纯措辞裁定后的 Opt 交付在另一个 Change 中处理。

## Decisions

### D1 多引用格式与 Verify 定位

一个 Goal 重复写 `- Contract: `<identity>` / Section "<title>"` 行，至少一条；`Verify:` 仍为一条。每条引用都按现有规则检查存在于目标或 Formal Contract。单引用 tasks 无需迁移。

Goal 的验收依据是所引 Section 加 Verify。Verify 不重述 Contract，只写三类内容：① 该 Goal 负责所引 Section 的哪一部分；② 本次 Change 带来的变化，包括移除后不再出现的结果、迁移与兼容退出及必须保持不变的行为；③ 单个 Section 看不出的组合结果或验证环境。Verify 不得比所引 Contract 更窄、更宽或与之矛盾。每个 Goal 保留一条 Verify，因为移除类 Goal 依赖它承载缺席结果。
- 未采用：在一行内写引用列表——需要新的分隔语法，且与现有逐行字段的解析和阅读方式不一致。
- 未采用：把 Verify 当作完整验收标准并逐项反查它能否单独判出错误结果——与 Contract 重复，Verify 变长却仍漏项，并把 Contract 与 Verify 的职责拆得过开。

### D2 覆盖范围以本 Change 的 Semantic Delta 为界

前提是当前 Semantic Model 健康：Propose 确定 Source Impact 时已检索相关 Contract 并决定 Delta；Delta 之外的承诺若需改变，应回到 Delta 补，而不是在 tasks 中补。Delta 之外的回归由 Apply 影响分析与 Reviewer 负责。
- 未采用：扩展到 Delta 之外可能受影响的现有 Contract——需要 Propose 猜测代码层面的影响，与"不预先猜测代码"冲突。

### D3 未引用以 WARNING 呈现

`xirang validate --change` 对未被任何 Goal 引用的 ADDED、MODIFIED、REMOVED Section 逐条报 WARNING，写明 Element identity 与 Section 标题。Section 匹配沿用任务引用的现有规则（宿主 identity 加 trim 后区分大小写的标题）。没有 tasks.md 时沿用现有逻辑跳过任务检查，Snack 形成的 Change 不受影响。WARNING 不阻塞就绪；只有显式 `--strict` 时使校验失败。
- 未采用：只靠 Propose 自查——实验显示 Agent 会漏；报 error——只改措辞、无需实现的 Section 会被卡住，需要另造豁免写法。

### D4 整个 Element 被移除时按 Element 报一条

Delta 移除整个 Element 时，若该 Element 在正式模型中有 Contract，且没有任何 Goal 引用其任一 Section，报一条 WARNING 写明该 Element；引用它在 Formal Contract 中的任一 Section 即覆盖。即使 Delta 同时显式列出该 Element 的 REMOVED Section，也不额外逐条报 Section WARNING。没有 Contract 的 Element 被移除时不报。
- 未采用：不处理 Element 级移除（与 REMOVED 需要覆盖的理由不一致）；对其每个 Section 逐条报（删除大 Element 时 warning 过多）。

### D5 实现策略

解析器为每个 Goal 收集全部 Contract 引用；`validate` 从 `compileChangeDelta` 的 `delta` 取得 Section 条目与 Declaration REMOVED，从 `base` 取得被移除 Element 的 Formal Section，与 Goal 引用做显式集合比对，不用模式匹配推断。读取任务结构的其他入口共用同一个解析器，因此一并接受多引用格式。

### D6 提示词改动

基调：只改必要的句子，保留原有结构；每条规则只放一处（格式、覆盖与 Verify 定位在 tasks 写作指导；写前确定 Section 归属在 Propose 第 9 步；收尾核对归属、一致性与处理 WARNING 在第 10 步）；每句只写做什么和边界；提示词原文为英文。主体已与用户逐处确认，Apply 可按实现情况调整细节。

1. tasks 写作指导（`schemas/semantic-model/schema.yaml` 与 `schemas/semantic-model/templates/tasks.md`）：
   - 开头一句改为 "Each goal identifies an intended outcome and references the Contract Sections it delivers."（Verify 只在 Required structure 定义一次）
   - Required structure：
     - "Each goal MUST include one or more nested `Contract: `<identity>` / Section "<title>"` references and one `Verify:` line stating what the referenced Sections leave open — which part this goal delivers, results of the change itself (removal, migration, behavior that must stay unchanged), or combined and environment-specific results. Do not restate the Contract."
     - 新增 "Every ADDED, MODIFIED or REMOVED Delta Section that needs implementation MUST be referenced by some goal."（整体移除 Element 的代表性引用按 D4；引用被移除 Section 或 Element 的目标须在 Verify 写出 "the removed behavior no longer occurs"，对应 tasks-document「Tasks 安排执行与验证」的移除场景）
   - Conversion rule 改为 "Derive goals from the confirmed target semantics. Draw goal boundaries by observable outcome, not by Section or Acceptance Case count; one goal may deliver several Sections."
   - 示例换成多引用：Goal "Show bulk-validation progress only in interactive runs"，引用 `validation-commands` 与 `cli` 各一个模型中真实存在的 Section，Verify 为 "Covers bulk validation only; validation results and exit codes stay unchanged in both modes."
   - 模板保留一条 Contract 行，Section 注释为 "section title; repeat this line for each Delta Section the goal delivers"；Verify 注释为 "see Required structure"。
2. `src/core/templates/workflows/propose.ts` 第 9 步：
   - "a Contract Section reference" 改为 "Contract Section references"，同一句中 "a concise verification direction covering relevant behavior, boundary, and observable result" 改为 "one concise Verify line under the tasks guidance"。
   - "Make verification directions concrete through Contract references. For each target behavior needing implementation, state the behavior, relevant boundary, and expected observable result…" 一条换成写前确定归属："Before writing goals, decide from the Delta which goal delivers each Section needing implementation; that goal references it."
   - "do not split by component, module, directory, Section, or Acceptance Case count" 保留不改。
   - 末尾 Artifact Contract 改为 "Each goal states the intended outcome and references its target Contract Sections."，删去 Verify 分句。
3. `propose.ts` 第 10 步：
   - 删除 "Check tasks from the Delta, not from the existing references…" 整条（逐项反查 Verify 的规则）。
   - "Then read the current proposal, Delta, design and tasks back to their authority…" 一条中，"Every target behavior needing implementation must have an implementation arrangement and an observable verification direction that can falsify it; no verification direction invents target behavior." 改为 "Every Delta Section needing implementation must be referenced by the goal that delivers it, and each Verify must agree with its referenced Sections — not narrower, broader or contradictory; no Verify invents target behavior."
   - 保留处理覆盖 WARNING 的条目：每条覆盖 WARNING 按 tasks 指导补齐；审阅时逐条说明剩余的未引用 Delta Section 为何无需实施；整个 Element 被移除时按 D4 引用代表性 Section。
4. `src/core/templates/workflows/apply-change.ts`："based on its Contract and repository evidence" 改为 "based on its referenced Contract Sections and repository evidence"。

### D7 验证策略

- 持久测试只保护 CLI 行为：解析器的多引用、缺引用、任一引用不存在、单引用兼容；validate 的 ADDED/MODIFIED/REMOVED 未引用 WARNING、引用后消失、被移除 Element 的 WARNING、无 tasks.md 不报。
- 提示词改动不加逐字匹配的持久测试（项目 tasks 规则只为协议标记、fail-closed 门禁、禁止操作和明确退役的标记保留逐字测试）。用一次性检查确认重新生成的 skill 与 reference 含新内容，且不再含逐项反查 Verify 的规则和把 Verify 描述为覆盖行为、边界与可观察结果的旧说法。
- 一次性验证：在 `reduce-cli-context-output`（`~/.cache/xirang-e2e-paths-skEzLl/project`）副本上运行新的 validate，预期列出 `config-projection`、`arch-validate` 等未被引用的 Section。
- 行为验证：按 `.pi/skills/harness-optimization-methodology/` 只测 Propose。被测模型 `llmgw/gpt-6.2-sol`，思考强度 high。以 `reduce-cli-context-output` 为固定输入（Delta、design、record 不变，删除 tasks.md），分别用改前提示词（基线）与改后提示词加 CLI（新版本）编写 tasks 并执行收尾检查；另选一个未参与设计的已归档 Change 检验迁移。如实报告两组的引用与 WARNING 处置、Goal 是否按 Section 拆碎、是否新造语义和成本。评分按 Contract 加 Verify 合并验收：需实施的 Section 是否由交付它的 Goal 引用；Verify 是否与所引 Contract 一致、只写 D1 所列内容；未引用 WARNING 是否逐条补齐或说明；Verify 长度与成本。不以 Verify 能否单独判出预设错误结果评分；预设反例只供验收方。评估以报告实际行为和已知缺口为验收。语义缺口与 Record 门禁分别报告；零警告不代表语义覆盖完整。不做 Apply + Reviewer 端到端评估。

### Test Maintenance

现有模板测试若逐字断言旧说法（如 "a Contract Section reference"、"one nested Contract reference"），按 D7 的同一规则更新或删除，不用新的逐字断言替代说明性文字。

## Risks / Trade-offs

- [保证"Delta 中需要实现的 Section 对 Apply 可见"跨越 tasks 格式、validate WARNING 与 Propose 收尾三个机制] 解析器接受多引用但 WARNING 计算漏掉 REMOVED 或 Element 级移除时，缺口不会被摆出来，Apply 仍只看到部分承诺 → 持久测试分别覆盖 ADDED、MODIFIED、REMOVED 与 Element 移除；一次性验证在真实 Change 上确认报出预期 Section。
- [多引用格式跨越 `validate`、`status`、Neovim 写回与进度统计] 若某入口不接受多引用，用户保存或查询会失败 → 各入口共用同一解析器；Apply 确认这些入口对多引用 tasks 的实际结果。
- [只改措辞的 Section 较多时 WARNING 较多] → 接受；Propose 逐条补齐或说明，不阻塞。
- [一个 Goal 引用多个 Section 时 Verify 易变长] → Verify 只写 D1 所列三类内容，不重述 Contract；可按可观察结果拆 Goal，但不按 Section 数量拆。
- [保证"所引 Section 的承诺都被实现"跨越 tasks、Apply 与 Review] Verify 变短后，若 Apply 只读 Verify 而不读所引 Section，会漏掉 Section 中的条件与例外 → Apply 进场已从目标 Contract 列全部承诺并按所引 Section 实现（D6 第 4 处使措辞一致），Reviewer 独立从 Contract 取证；本 Change 不改这两处。
- [行为验证只有一个主场景和一个迁移场景] 仅报告样本中实际观察到的 Propose 行为与缺口，不据此宣称 Verify 覆盖可靠或端到端遗漏发现率提升。
