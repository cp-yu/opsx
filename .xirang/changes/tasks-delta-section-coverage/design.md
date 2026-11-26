## Context

- `src/core/parsers/task-structure.ts` 规定每个 Goal 恰好一条 `Contract:` 与一条 `Verify:`，第二条 Contract 行报 `unsupported-task-format`；tasks 写作指导也写的是 "one nested Contract reference"。
- 前两轮 Apply + Review 盲测都只命中 9 个预置遗漏中的 6 个。复查 `reduce-cli-context-output` 后发现：Delta 30 个 Element 只有 6 条 Goal 引用，未命中或仅由 Reviewer 命中的遗漏几乎都落在没被引用的 Element 上（如 `config-projection`、`arch-validate`、`change-archive`），唯一由 Apply 自行修复的遗漏所在的 `validation-commands` 被 G4 引用。
- Apply 入口已从全部目标 Contract 列出承诺，Reviewer 已独立从 Contract 识别应交付内容；本 Change 补的是 Propose 形成的 tasks 与 Delta 之间的覆盖。
- 任务结构由同一个 `validateTaskStructure` 供 `validate`、`status`、Neovim 写回（`expected-model-writeback.ts`，只拦 error）和任务进度统计使用。
- `compileChangeDelta` 返回的 `delta` 含 Section 条目及其操作与 Declaration 的 REMOVED；`base` 是正式模型。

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

### D1 多引用格式

一个 Goal 重复写 `- Contract: `<identity>` / Section "<title>"` 行，至少一条；`Verify:` 仍为一条，覆盖所引用 Section 的行为、边界与可观察结果。每条引用都按现有规则检查存在于目标或 Formal Contract。单引用 tasks 无需迁移。
- 未采用：在一行内写引用列表——需要新的分隔语法，且与现有逐行字段的解析和阅读方式不一致。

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

基调：只改必要的句子，保留原有结构；每条规则只放一处（格式与覆盖要求在 tasks 写作指导，处理 WARNING 在 Propose 第 10 步）；每句只写做什么和边界；提示词原文为英文。主体已与用户逐处确认，Apply 可按实现情况调整细节。

1. tasks 写作指导（`schemas/semantic-model/schema.yaml` 与 `schemas/semantic-model/templates/tasks.md`）：
   - 开头一句改为 "references the Contract Sections it delivers"。
   - Required structure：
     - "Each goal MUST include one or more nested `Contract: `<identity>` / Section "<title>"` references and one `Verify: <behavior, boundary, observable result>` direction covering them."
     - 新增 "Every ADDED, MODIFIED or REMOVED Delta Section that needs implementation MUST be referenced by some goal."
   - Conversion rule 改为 "Derive goals from the confirmed target semantics. Draw goal boundaries by observable outcome, not by Section or Acceptance Case count; one goal may deliver several Sections."
   - 示例换成多引用：Goal "Show bulk-validation progress only in interactive runs"，引用 `validation-commands` 与 `cli` 各一个 Section（写入时换成模型中真实存在的 Section 标题），Verify 为 "Noninteractive runs emit no progress on either stream; interactive runs still show progress; validation results are unchanged."
   - 模板保留一条 Contract 行，Section 注释为 "section title; repeat this line for each Delta Section the goal delivers"。
2. `src/core/templates/workflows/propose.ts` 第 9 步："a Contract Section reference" 改为 "Contract Section references"。不在此重复覆盖要求；"do not split by component, module, directory, Section, or Acceptance Case count" 保留。
3. `propose.ts` 第 10 步：从 Delta 列出需实施 Section 的条件与可观察结果；能独立出错的结果分别列出，并反查哪个 Verify 会在该结果错误时判失败，没有则补齐。清单仅用于工作笔记，不新增制品或机械拆 Goal。每条覆盖 WARNING 按 tasks 指导补齐；审阅时可逐条说明剩余的未引用 Delta Section 为何无需实施。整个 Element 被移除时按 D4 引用代表性 Section。
4. `src/core/templates/workflows/apply-change.ts`："based on its Contract and repository evidence" 改为 "based on its referenced Contract Sections and repository evidence"。

### D7 验证策略

- 持久测试只保护 CLI 行为：解析器的多引用、缺引用、任一引用不存在、单引用兼容；validate 的 ADDED/MODIFIED/REMOVED 未引用 WARNING、引用后消失、被移除 Element 的 WARNING、无 tasks.md 不报。
- 提示词改动不加逐字匹配的持久测试（项目 tasks 规则只为协议标记、fail-closed 门禁、禁止操作和明确退役的标记保留逐字测试）。用一次性检查确认重新生成的 skill 与 reference 含新内容。
- 一次性验证：在 `reduce-cli-context-output`（`~/.cache/xirang-e2e-paths-skEzLl/project`）副本上运行新的 validate，预期列出 `config-projection`、`arch-validate` 等未被引用的 Section。
- 行为验证：按 `.pi/skills/harness-optimization-methodology/` 只测 Propose。被测模型 `llmgw/gpt-6.2-sol`，思考强度 high。以 `reduce-cli-context-output` 为固定输入（Delta、design、record 不变，删除 tasks.md），分别用改前提示词（基线）与改后提示词加 CLI（新版本）编写 tasks 并执行收尾检查；另选一个未参与设计的已归档 Change 检验迁移。如实报告两组的引用与 WARNING 处置、Verify 能否判出预设错误、Goal 是否按 Section 拆碎、Verify 长度、是否新造语义和成本。评估以报告实际行为和已知缺口为验收，不要求两组都识别全部预设错误。语义缺口与 Record 门禁分别报告；零警告不代表 Verify 覆盖完整。不做 Apply + Reviewer 端到端评估。

### Test Maintenance

现有模板测试若逐字断言旧说法（如 "a Contract Section reference"、"one nested Contract reference"），按 D7 的同一规则更新或删除，不用新的逐字断言替代说明性文字。

## Risks / Trade-offs

- [保证"Delta 中需要实现的 Section 对 Apply 可见"跨越 tasks 格式、validate WARNING 与 Propose 收尾三个机制] 解析器接受多引用但 WARNING 计算漏掉 REMOVED 或 Element 级移除时，缺口不会被摆出来，Apply 仍只看到部分承诺 → 持久测试分别覆盖 ADDED、MODIFIED、REMOVED 与 Element 移除；一次性验证在真实 Change 上确认报出预期 Section。
- [多引用格式跨越 `validate`、`status`、Neovim 写回与进度统计] 若某入口不接受多引用，用户保存或查询会失败 → 各入口共用同一解析器；Apply 确认这些入口对多引用 tasks 的实际结果。
- [只改措辞的 Section 较多时 WARNING 较多] → 接受；Propose 逐条补齐或说明，不阻塞。
- [一个 Goal 引用多个 Section 时 Verify 易变长] → 可按可观察结果拆 Goal，但不按 Section 数量拆。
- [行为验证只有一个主场景和一个迁移场景] 仅报告样本中实际观察到的 Propose 行为与缺口，不据此宣称 Verify 覆盖可靠或端到端遗漏发现率提升。
