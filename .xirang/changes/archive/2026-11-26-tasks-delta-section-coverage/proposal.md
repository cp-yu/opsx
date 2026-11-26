## Why

`tasks.md` 的每个 Goal 只能写一条 Contract 引用，但一个 Goal 实际常常兑现多个 Section。只写一个时，Apply 主要盯着这一个，其余承诺只能靠 Review 碰运气发现。实验 `reduce-cli-context-output` 的 Delta 有 30 个 Element，tasks 只有 6 条引用；9 个预置遗漏中有 7 个所在的 Element 没有被任何 Goal 引用，唯一由 Apply 自行发现并修复的一项，所在 Element 恰好被引用了。

## What Changes

- 一个 Goal 可以写一条或多条 `- Contract:` 引用；现有单引用 tasks 继续有效。Goal 的验收依据是所引 Section 加一条 Verify：Verify 不重述 Contract，只写 Contract 回答不了的内容（该 Goal 负责的部分、本次变化本身的结果、组合结果或验证环境），且不比 Contract 更窄、更宽或与之矛盾。
- `xirang validate --change` 对未被任何 Goal 引用的 ADDED、MODIFIED、REMOVED Delta Section 逐条报 WARNING；整个 Element 被移除、其正式 Contract 没有任何 Section 被引用时，按 Element 报一条 WARNING。没有 tasks.md 时不检查；WARNING 不阻塞就绪。
- Propose 编写 tasks 前先确定每个需实施的 Delta Section 由哪个 Goal 交付；收尾核对归属与 Verify 和 Contract 的一致性，把这类 WARNING 当作 tasks 覆盖缺口，要么补齐，要么向用户说明该 Section 为何无需实现。不再要求逐项假设单个结果出错、反查 Verify 能否单独判出。
- 覆盖检查只针对本 Change 的 Semantic Delta，前提是当前 Semantic Model 健康；Delta 之外的回归风险仍由 Apply 的影响分析和 Reviewer 负责。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `tasks-document`: Goal 可引用多个 Section；Delta 中需要实现的每个 Section（含 REMOVED）都须被交付它的 Goal 引用；Goal 的验收依据是所引 Section 加 Verify，Verify 只写 Contract 回答不了的内容。
- `validation-commands`: 任务校验接受多条引用并逐条检查存在性；新增未引用 Delta Section 与被移除 Element 的 WARNING；没有 tasks.md 时跳过。
- `post-propose-validation`: 计划一致性复核的第二段改为核对 Delta Section 的 Goal 归属与 Verify 和 Contract 的一致性，并规定未引用 WARNING 的处理方式。
- `propose-workflow`: Propose 编写 tasks 前确定每个需实施 Section 的交付目标，目标引用它交付的 Section 并按新定位写 Verify。

### Architecture Source

#### Added Elements

None

#### Modified Elements

None

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- CLI：`src/core/parsers/task-structure.ts`（多条 Contract 引用）、`src/commands/validate.ts` 与 `src/core/change-compiler.ts` 提供的 Delta 信息（未引用 WARNING）。
- 生成面：`schemas/semantic-model/schema.yaml` 的 tasks 写作指导与 `schemas/semantic-model/templates/tasks.md`（生成 `.xirang/references/xirang-artifact-tasks.md`）；`src/core/templates/workflows/propose.ts` 第 9、10 步；`src/core/templates/workflows/apply-change.ts` 一处措辞；以及由它们重新生成的受管 skill 与 reference。
- 读取任务结构的其他入口（`xirang status`、Neovim 写回、任务进度统计）须继续接受多引用格式；Neovim 写回只拦 error，不受新 WARNING 影响。
