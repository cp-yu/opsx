## Context

`review-scope-boundary`（提交 `b244d1b1`）为“full-change PASS 附 QUESTION、用户采用较窄读法、只改写 Change 制品措辞”的情形加入了纯措辞例外：因为 `recordQualityOpt` 要求首条 Opt 的 baseCommit 等于最新 full-change PASS 的 commit（`expectedBase = last?.resultCommit ?? fullChange.commit`），Optimizer 在澄清提交 B 上的工作无法如实记录，于是改为跳过默认 Opt、记 `not_performed` 并 Seal B。A 与 B 的关联只存在于 Apply 指引和理由文字中；`xirang quality review` 也不区分写入者，主 Agent 直接给 B 写 full-change PASS 就等于伪造独立审查。

归档记录中尚未出现过 PASS 附 QUESTION 的情形，该例外来自设计推演；但一旦出现，现行做法会丢掉默认 Opt。确认来源：`wording-ruling-opt-delivery.md`。

## Goals / Non-Goals

**Goals:**
- 把“B 是对已通过审查的 A 的措辞澄清”作为审查链上的显式记录，并由 CLI 确定性检查其可检查的部分。
- 写入澄清后恢复默认 Opt，删除跳过 Opt 的特殊路径。
- 澄清记录在任何门禁中都不被当作独立审查。
- 把 `quality-cli-gate` 重构为 4+N 业务规格，保留其全部既有承诺。

**Non-Goals:**
- CLI 不判断 Change 制品的改动是否只是措辞或是否改变承诺。
- 不限制 Seal 绑定的 commit；没有变更 Opt 时 Seal 绑定哪个 commit 由主 Agent 自主判断（用户确认这是有意保留的自主性）。
- 不迁移已有 Quality 记录，不提升 schemaVersion。
- 不改变 Reviewer 的委派与输出协议。

## Decisions

### D1 关联放在审查链上，使用独立的 reviewKind

新增 `reviewKind: "clarification"`，载荷为 `{reviewKind, commit: B, basedOn: A, result: "PASS", summary, findings}`，经现有 `xirang quality review` 写入。

备选：
- 在首条 Opt opinion 上加 `clarifiedFrom`：主 Agent 不运行 Opt 而 Seal B 时仍无处记录关联，需要在两处各加字段。
- 仍记为 full-change 并加 `clarifiedFrom`：每个读取方都必须记得检查该字段，漏看时会把它当成真正的独立审查并放行；独立 kind 漏处理时的后果是“不认识”而拒绝，更安全。用户选择独立 kind。

### D2 写入条件与路径边界机制

写入 clarification 时依次检查：最新 full-change 为 PASS、commit 等于 basedOn、findings 中至少一条以 `QUESTION [` 开头；`git merge-base --is-ancestor A B` 成立且 A 不等于 B；A 到 B 的变化路径限于本 Change 目录与绑定当前 Change 的正式 Record 新增或更新；当前 `opt` 为 null。每项失败使用各自稳定的诊断 code。

路径边界的实现：从 Quality CLI 的项目目录运行 `git rev-parse --show-prefix`，拼接项目内按 Git `/` 格式表达的 Change 相对路径，再用 `git diff-tree -r --no-commit-id --raw --no-abbrev --no-renames --no-relative --ignore-submodules=none -z A B` 列出全部变化路径，逐条用 Git 原始字节比较完整路径前缀（前缀本身以 `/` 结尾，因此 `demo-old/` 不会匹配 `demo/`）。选择这一方式而非 `path.relative(toplevel, changeDir)`，是为了避免 macOS `/private` 软链接、Windows 盘符大小写和 8.3 短名导致的路径不一致；`--no-renames` 保证移入或移出目录的重命名同时报告新旧两个路径；`-z` 避免非 ASCII 文件名被转义。

活动 Record 位于 `.xirang/records/`，coverage 位于 Change 目录。对活动 Record 例外，使用 Git raw diff 的两侧模式和 blob ID 读取提交对象，复用正式 Record 文件名与文档解析；B 必须绑定当前 Change，若 A 有同路径则也必须绑定当前 Change。不使用工作区字节，不允许删除。

平台说明：Git 在 Windows 上同样输出 `/` 分隔的仓库相对路径，比较不经过 `path.sep`；在大小写不敏感的文件系统上，路径段以 Git 提交中记录的大小写比较，不折叠路径名。

### D3 Reviewer 工作面与 clarification 的 schema 分离

`command-schema.ts` 中保留 Reviewer 可交付的 reviewKind 枚举（`full-change`、`incremental`、`supplemental`）与 Reviewer 意见 schema；另建 clarification schema，`xirang quality review` 的输入为按 reviewKind 区分的两种互斥载荷形状。`reviewer.ts` 继续只使用 Reviewer 意见 schema 与原枚举，Reviewer 生成文本不出现 clarification 或 basedOn；Apply 的 Quality 执行 reference 与 help 从联合 schema 生成，因此包含 clarification。

备选：直接把 `clarification` 加进现有 `reviewKindSchema`。这会让 `reviewer.ts` 第 35 行的 reviewKind 检查和第 86 行投影的输出 schema 自动接受 clarification，违反 `reviewer-protocol` 的委派约束。

### D4 首次 Opt 起点

无既有交付时，有效 clarification 为写入顺序中 `recordedRevision` 大于最新 full-change 的 clarification；存在时期望 baseCommit 为其中最新一条的 commit，否则仍为最新 full-change PASS 的 commit。有既有交付后的承接规则不变；由于 clarification 只能在尚无 Opt 处置时写入，它不会出现在交付之后的承接计算中。

### D5 门禁排除

`postOptReviewGap` 只认 full-change 与 incremental，显式排除 supplemental 与 clarification；Seal 的“每类最新 Review 无 FAIL”检查不受影响（clarification 恒为 PASS）。FAIL 的解决规则只看同类意见，clarification 不能解决任何 FAIL。`quality status` 在 reviews 概况中加入 clarification 的 commit 与 basedOn，状态判定不变；`list --json` 在有效时单独投影 `qualityClarification`，不改变 `qualityStatus`。

### D6 Apply 指引

删除 Step 4 中“Use the exception only when … record Opt as `not_performed` … go directly to Step 5”及其恢复说明、Step 5 中按旧例外绑定 B 与恢复核实的段落。改为：裁定修订通过校验与覆盖后提交 B，核实 B 的完整差异与当前证据，写入 clarification，然后走普通 Opt；同时写明 CLI 只检查路径，是否改变承诺仍由主 Agent 判断，改变验证方向、验收结果或其他承诺时不写 clarification 而对 B 取得 full-change PASS。普通 Opt 段落中“require the latest full-change Review to be PASS on the actual committed Opt baseline”补充“或该 baseline 已有有效 clarification”。

### D7 `quality-cli-gate` 4+N 重构

用户确认本次一并重构。原 Section 的承诺按以下方式迁移，不删除承诺：Review/Opt/Seal/Status 与 Seal 声明记录并入 Business Logic；原 Seal 与 Status 的示例序列改写为 Key Acceptance Cases；拒绝退役协议并入 Edge Cases and Exception Handling；“统一输出与诊断结构”与“协议说明的单一来源与投影”具有独立维护边界，作为 +N Section 保留原标题。

### D8 局部去重

`quality` 的「按阶段与证据缺口推进」中与同一 Element「仅以最新成功状态完成」逐字重复的 Seal 前累计审查段落被删除，承诺仍由后者承载；跨层级的重复（如 `quality-orchestration` 与 `quality-cli-gate` 中的 delivered/not_performed 规则）属于各层自身完整表达，保留。

## Test Maintenance

- `test/core/quality/engine.test.ts` 中 “keeps the passing Review on A when a wording-only successor B is sealed without Opt” 断言 B 上首条 Opt 被拒绝、只能 `not_performed`，与新目标冲突，改写为 clarification 后从 B 开始 Opt 的用例。
- 同文件 “requires a full-change PASS at the revised first Opt base, not supplemental or incremental PASS” 仍成立（无 clarification 时），保留。
- 从生成指引的同一张动作路由表核对措辞澄清决策，覆盖验证→写入→从 B inspection、已完成 Opt 不重复、承诺变化转 full-change Review 及证据不适用时停止。动作路由表是唯一分流定义，避免与平行说明互相矛盾。用户确认不单独测试主 Agent 如何判断承诺变化或证据充分性；这两项仍由主 Agent 按指引判断，路由测试不证明 Agent 的实际行为。

## Risks / Trade-offs

- [保证：clarification 永不计作独立审查；跨越 CLI Opt/Seal 门禁、Status 与 Reviewer 工作面投影] 任一读取方把它当作 Review，都会让未经审查的改动通过 Seal，或让 Reviewer 被要求交付 clarification。→ D3 分离 schema，D5 显式排除，并为“只有 clarification 时 Seal 变更 Opt 结果被拒绝”与 Reviewer 的委派校验与输出 schema 不接受 clarification 设置验证；该组目标适合在实现后提前 partial Review。
- [保证：只有措辞澄清才能写 clarification；跨越 CLI 路径检查与 Apply 指引判断] CLI 只能保证代码和测试没变；若主 Agent 在裁定时顺手改了 tasks 的验证方向或验收结果，CLI 仍会接受，导致语义变化跳过审查。→ Apply 指引明确这一层由主 Agent 判断，并保留“改了验证方向不得写 clarification”的反例；这是已向用户披露并接受的残余风险。
- [路径边界在不同平台的一致性] 若实现改用文件系统路径拼接，Windows 反斜杠或软链接会造成误判。→ D2 只比较 Git 输出的路径，在本次适用环境验证边界，不单设 Windows CI 任务。
- [4+N 重构遗漏原承诺] 整份 Contract 改写可能丢失细节。→ 收尾对照原 8 个 Section 逐条核对承诺去向（见 D7）。

## Migration Plan

schemaVersion 仍为 5；已有记录（包括按旧例外 `not_performed` 并 Seal 的记录）无需迁移，继续有效。回滚只需撤回代码与指引改动；已写入 clarification 的活动记录在回滚后会因未知 reviewKind 无法解析，因此仅在无活动 Change 使用 clarification 时回滚。
