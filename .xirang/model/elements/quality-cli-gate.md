---
entity: element-declaration
identity: quality-cli-gate
kind: capability-specification
parent: quality
title: Quality CLI Gate
definition: Quality CLI Gate 是 Quality 的确定性接口与门禁能力，独立负责单一记录中的 Review 意见、措辞澄清关联、Opt 处置及 Seal，校验 commit identity、共享写入序号、首次 Opt 起点、变更交付后的审查关联和失败状态。它提供状态诊断与 Archive Seal commit 检查；不执行测试、不比较工作区、不修改任务、不判断澄清是否只改措辞、不评价优化价值或选择 Review 范围。
---

## Specification

### Section: 统一输出与诊断结构

所有 xirang quality 子命令 SHALL 将请求的结果写入 stdout，将警告和错误写入 stderr。写入成功 SHALL 只返回供后续 CAS 使用的新 revision，不回显提交的完整 opinion、Opt 或 Seal，也不附 ok 或通用 allowedNextOperations。

门槛或关联不满足 SHALL 以 exit 1 退出；输入形状非法 SHALL 以 exit 2 退出并使用 INVALID_INPUT。失败诊断 SHALL 保留稳定 code；适用的字段诊断 SHALL 包含 path、expected、actual 与 fix。--json 时 stderr SHALL 使用结构化 JSON。成功状态查询的待办缺口 SHALL 作为所请求的状态数据返回；命令执行失败不得伪装成空成功。

缺少 Opt 后通过 Review、写入顺序不满足、Git 祖先关联不满足、Seal 受审提交不匹配，以及 clarification 的基准、QUESTION、祖先、路径边界或 Opt 处置条件不满足时，SHALL 返回稳定的具体门禁诊断；不能判定 Git 关联时报告失败，不当作满足。字段输入、CAS 或写入失败不推进 revision，不产生部分历史。

### Section: 协议说明的单一来源与投影

系统 SHALL 从实现使用的同一批协议常量和字段定义生成 Quality 命令帮助及 Apply 的 Quality 执行 references，覆盖 Review opinion、clarification、Opt disposition、Seal、commit 关联、最小合法 JSON 示例、CAS revision 和失败诊断。不维护平行手写 schema 或旧方向指令；CLI 只校验 JSON 结构、Git commit identity、声明的流程条件及关联，不运行测试或评分自然语言充分性。

Quality 命令帮助 SHALL 只说明调用方式与输入要求：子命令、选项、输入 JSON 形状及最小合法示例、CLI 校验的流程条件与 commit 关联、CAS revision、退出码与诊断 code；SHALL NOT 包含 Agent 何时发起 Review、如何处理裁定、并发冲突或失败后恢复等工作指导。Apply 的 Quality 执行 references SHALL 同时交付上述调用说明与工作指导。

此帮助的内容限制 SHALL NOT 改写实际失败时已有的诊断。例如已有 Opt 处置而拒绝澄清时，运行时诊断保留不要重置 Opt 历史、回到适用 Review 路径的提示；`--help` 只说明拒绝条件，不复述该提示。

Reviewer 工作面 SHALL 只投影 Reviewer 可交付的 reviewKind 与意见形状，不包含 clarification 或 basedOn。

Archive 工作面 SHALL NOT 投影 Apply 专属的 Quality 执行或恢复 references。默认交付时，Archive SHALL 仅通过归档 CLI 消费已记录的有效 Seal；Seal 被拒绝时转达具体诊断并交回 Apply，不在 Archive 中执行或恢复 Quality。

### Section: Scope and Non-goals

`xirang quality` 的 review、opt、seal、status 子命令 SHALL 以每个 Change 唯一的 v5 Quality JSON 记录 Review 意见、措辞澄清关联（clarification）、Opt 处置与 Seal，并对 commit identity、写入顺序、Git 祖先关联、路径边界和失败状态执行确定性门禁。

CLI 不执行测试、不比较 HEAD 或工作区、不修改 tasks、不保存进度、恢复位置或原始测试输出，不评价 findings 充分性、跳过理由或优化价值，不替代协调者合并质量维度，也不选择 Review 范围。CLI 不判断 Change 制品的改动是否只是措辞、是否改变承诺；这项判断由主 Agent 负责。

### Section: Business Logic

**写入事务。** 每次写入 SHALL 以调用方提供的 CAS revision 比对当前记录；成功时 revision 加一，并把新 revision 写入本次每条意见的 `recordedRevision`，调用方不提供 recordedRevision。同一次提交的多条 Opt 意见共享 revision 并保持数组顺序；Review 与 Opt 不共享 revision，不另设计数器或时间戳。写入 Review（含 clarification）或 Opt 处置时清除现有 Seal。字段非法、CAS 冲突或门禁失败时不推进 revision，原 JSON 保持不变，不写入部分意见。

**Review 意见。** `xirang quality review` SHALL 接受 reviewKind 为 `full-change`、`incremental` 或 `supplemental` 的 Reviewer 意见：真实 Git commit、PASS/FAIL、非空 summary 与 findings。结果只适用于实际受审 commit 及范围，不保存 reviewId/scope，不自动修改 tasks。同类 FAIL 只有在不同修正 commit 上取得同类 PASS 后才解决；无效委派和 HEAD 变化不记录为 FAIL。

**措辞澄清关联。** 同一命令 SHALL 接受主 Agent 写入的 `{reviewKind: "clarification", commit: B, basedOn: A, result: "PASS", summary, findings}`，表示 B 只是对已通过审查的 A 做措辞澄清。`basedOn` 只允许出现在 clarification 中且必须提供；clarification 的 result 只能为 PASS。写入时 CLI SHALL 逐条检查，任一条件不满足即拒绝写入：

1. `basedOn` 等于写入顺序中最新一条 full-change 意见的 commit，该意见为 PASS，且其 findings 中至少一条以 `QUESTION [` 开头；
2. A 是 B 的 Git 祖先，且 A 不等于 B；
3. A 到 B 的提交树差异只允许本 Change 的 `.xirang/changes/<name>/` 目录内的改动，以及 `.xirang/records/<filename>` 下绑定当前 Change 的正式 Record 的新增或更新；重命名按删除旧路径与新增新路径分别判定；
4. 当前记录尚无任何 Opt 处置（delivered 或 not_performed）。

同一 A 上 MAY 写入多条 clarification。recordedRevision 大于最新 full-change 的 clarification 为有效 clarification；记录新的 full-change 后，此前的 clarification 全部失效。clarification 不是独立审查：它不能满足任何 Review 门禁或 Opt 后补审，也不能解决任何类别的 FAIL。

**活动 Record 例外。** CLI SHALL 读取 A、B 的提交树，不使用工作区内容。B 中的例外路径必须是有效文件名、普通 Git 文件且内容为绑定当前 Change 的有效 Design Record；同路径在 A 中若存在也必须满足这些条件。删除 Record、改动其他 Change 或未绑定的 Record SHALL 被拒绝。

**路径边界判定。** 路径检查 SHALL 以 Git 报告的仓库相对路径为准：从项目目录取得当前 Change 的仓库相对前缀（POSIX `/` 分隔），对 A 到 B 的每个变化路径按完整路径段比较是否位于该前缀之下，不以子串包含判断。Windows 与 POSIX 上对同一提交差异得出相同结论；与 Change 目录同名前缀的其他目录（如 `<name>-old/`）不属于本 Change。

**Opt 处置与起点。** `xirang quality opt` SHALL 在最新 full-change 为 PASS 时，记录至少一条真实 delivered opinion，或确未运行时带简短非空理由的 not_performed。每条 opinion 保留 opinionId、baseCommit、resultCommit、summary、findings，CLI 校验 opinionId 唯一与 commit 对象存在。实际完成的只读检查或无改动工作 SHALL 使用 delivered；not_performed 仅表示 Opt 确实未运行。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由。已有 delivered 历史 SHALL NOT 被 not_performed 替换；无变更意见继续追加而不覆盖历史。

baseCommit SHALL 按以下规则承接：

| 状态 | 期望的 baseCommit |
|---|---|
| 无既有交付，存在有效 clarification | 最新一条有效 clarification 的 commit；以 A 为起点被拒绝 |
| 无既有交付，无有效 clarification | 最新 full-change PASS 的 commit |
| 有既有交付 | 最近交付的 resultCommit；该交付之后若有基于其结果或后继提交的通过 Review，可承接该最新受审提交 |
| 同批多条意见 | 逐条承接前一条的 resultCommit |

承接后续受审提交仅确定起点，不能以 supplemental PASS 抹去累计优化审查义务。结果提交由协调者核对并提交；相等提交不代表过程只读，不同提交形成新交付状态，无需 readonly 字段或提交树比较。

**Seal。** `xirang quality seal` SHALL 要求最新 full-change 为 PASS、每类最新 Review 无未解决 FAIL、已有 Opt 处置及合法 Seal 声明：commit 存在，canRun 与 testsExpectedToPass 为 true，testScope 与 assessment 非空。存在 baseCommit 不等于 resultCommit 的 Opt 时，取写入顺序中最后一条此类交付 O（同事务按数组顺序）；必须存在当前通过的 full-change 或 incremental 意见 R，满足 R.recordedRevision > O.recordedRevision，且 R.commit 等于 O.resultCommit 或 O.resultCommit 是 R.commit 的 Git 祖先，Seal.commit 必须等于 R.commit。supplemental 与 clarification 都不能满足这项后审义务。

没有变更 Opt 时不新增后审义务，之后的无变更意见不改变 O；此时 CLI 不限制 Seal 绑定哪个存在的 commit，由主 Agent 判断。后续变更交付使旧 PASS 不再满足顺序条件；未解决的 FAIL 仍按原类别处理，其他类别的 PASS 不能掩盖它。CLI 记录主 Agent 对最终验证范围的声明及其与实际必需 Review 的 reviewKind 和 commit 关联，不决定风险范围，不存储或评分测试输出与自然语言依据。主 Agent 可认为未受后续改动影响的原测试证据仍适用，但不能把它冒充新测试或 Reviewer PASS；失败、缺失或已确认受影响却未验证的证据不能支撑正向 Seal 声明。CLI 不要求 Quality JSON 单独提交。

**Status。** `xirang quality status` SHALL 只读解析 v5 Quality JSON，按 reviewKind 报告当前结论与 commit 关联（仅展示当前有效的 clarification，同时报告 basedOn）、未解决 FAIL、Opt 处置、累计审查缺口与 Seal。缺少通过的 full-change、存在未解决 FAIL，或最后一次变更 Opt 缺少满足写入顺序及祖先关联的 full-change/incremental PASS 时为 needs_review；Review 门禁满足但缺少 Opt 处置或 Seal 时为 needs_optimize；所有门禁满足且 Seal 的提交关联及 commit 对象有效时为 all_done。只读 Opt 不单独造成 needs_review；clarification 不改变状态判定。默认输出当前 revision、门禁与具体缺口，不展开历史正文；`--history` 返回完整记录，包括意见 recordedRevision。缺少记录时报告缺失与 revision 0。

### Section: Edge Cases and Exception Handling

下列异常 SHALL 按所列结果处理；门禁失败不推进 revision，原记录保持不变。

| 情况 | 结果 |
|---|---|
| clarification 的 basedOn 不是最新 full-change 的 commit、该 full-change 不是 PASS 或没有 `QUESTION [` 开头的 finding | 拒绝写入，返回对应的稳定诊断，记录不变 |
| B 不是 A 的后代，或 A 等于 B | 拒绝写入 |
| A 到 B 有任一变化路径既不位于本 Change 目录内，也不符合活动 Record 例外 | 拒绝写入 |
| 已记录 delivered 或 not_performed 后再写 clarification | 拒绝写入；主 Agent 改走对 B 的 full-change Review |
| clarification 带 result FAIL、缺少 basedOn，或其他 reviewKind 带 basedOn | 输入形状非法 |
| 存在有效 clarification 时首条 Opt 以 A 或更早的 clarification 为 baseCommit | 以提交顺序不合法拒绝 |
| 无法判定 Git 祖先关系或提交差异 | 报告失败，不当作满足 |
| commit 不是完整 Git object ID 或不存在 | 拒绝写入 |
| B 经历史重写变为与原交付无祖先关系的 C | 该 Review 不能沿用原交付关联；拒绝 Seal，不自动补造 Opt 或迁移历史 |
| 已按旧纯措辞例外记录 not_performed 并 Seal 的 v5 记录 | 保持有效，不迁移，不要求补写 clarification |
| 记录不可解析、序号非法 | status 非零退出并诊断，原记录保持不变 |
| v4 及更早的 Quality JSON | 返回 UNSUPPORTED_QUALITY_VERSION 并保留原文件；不迁移、不补造意见顺序、不重写或删除；历史 snapshot、event log、evidence 不解释为新协议结果，不提供活动旧 Change 的升级路径或历史顺序恢复，既有忽略规则和归档保持原样 |

### Section: Key Acceptance Cases

下列案例 SHALL 以真实 Git 提交与 Quality JSON 写入顺序判定，并在 Windows 与 POSIX 上得出相同结果。

#### Acceptance Case: 变更 Opt 缺少后审时拒绝 Seal

Review①→Opt 修改②：缺少后审，拒绝 Seal。Review①→Opt 修改②→Review 通过③且提交关联正确：其他门禁满足时允许 Seal。

#### Acceptance Case: 只读交付不新增也不抹去后审义务

Review①→Opt 只读检查②：不新增后审义务。Review①→Opt 修改②→Opt 只读检查③：仍须审查②。

#### Acceptance Case: 后审失败修正后 Seal 修正提交

基线 Review(A) 通过→Opt 交付 B→Review(B) 失败→协调者提交修正 C→Review(C) 通过：B 是 C 的祖先、同类 FAIL 已解决且其他门禁满足，允许 Seal(C)。晚写的旧 A 的 Review 不能覆盖 B。B 经重写历史变为与 B 无祖先关系的 C 时，该 Review 不能沿用 B 的关联，拒绝 Seal。

#### Acceptance Case: Seal 必须绑定后审提交

Review(C) 通过后声明 Seal(D)：即使 D 存在，也不满足本次后审提交匹配，拒绝 Seal。仅 Quality 记录推进 HEAD 不要求把 Seal 改绑到新 HEAD。

#### Acceptance Case: 措辞澄清后从澄清提交开始首次 Opt

full-change 对 A 为 PASS，findings 含 `QUESTION [quality / Business Logic: "交互调用"]`。B 是 A 的子提交，只改动 `.xirang/changes/demo/elements/quality.md` 与 `.xirang/changes/demo/records/demo.coverage.json`。写入 `{reviewKind: "clarification", commit: B, basedOn: A, result: "PASS"}` 被接受；随后 baseCommit 为 A 的首条 Opt 被拒绝，baseCommit 与 resultCommit 均为 B 的无改动交付被接受；Seal(B) 在其他门禁满足时被接受，不要求对 B 另做 full-change Review。

#### Acceptance Case: 多次澄清以最新澄清提交为起点

A 的 full-change PASS 含 QUESTION。依次写入 clarification(B, basedOn A) 与 clarification(C, basedOn A)，C 是 B 的后代且 A 到 C 只改动本 Change 目录。首条 Opt 以 B 为 baseCommit 被拒绝，以 C 为 baseCommit 被接受。

#### Acceptance Case: 不满足条件的澄清被拒绝

以下每种情况单独发生时，clarification 写入都被拒绝且 revision 不变：A 的 full-change PASS 没有 QUESTION；B 改动了 `src/core/quality/engine.ts`；B 改动了 `.xirang/changes/demo-old/tasks.md`；B 等于 A；B 不是 A 的后代；已记录 not_performed；A 之后又记录了对 D 的 full-change，而 basedOn 仍为 A。

#### Acceptance Case: 只接受提交树中绑定当前 Change 的 Record

对 Change `demo`，B 新增绑定 `demo` 的有效 Record，或更新 A 中已绑定 `demo` 的 Record，其他改动只在本 Change 目录内时可以写入澄清。若 B 改动了另一个 Change 的 Record、未绑定 Record、删除了 Record，或把 A 中属于他处的 Record 改绑为 `demo`，则拒绝且不写入；即使工作区另有同名且正确绑定的文件，结果仍不变。

#### Acceptance Case: 新的完整审查使旧澄清失效

clarification(B, basedOn A) 已记录，之后对 D 记录 full-change PASS。首条 Opt 必须以 D 为 baseCommit；以 B 为 baseCommit 被拒绝。

#### Acceptance Case: 澄清不能替代 Opt 后补审

clarification(B, basedOn A) 后，Opt 交付 B→C 且 C 不等于 B。只有 clarification 时 Seal(C) 被拒绝；对 C 取得 incremental 或 full-change PASS 后，Seal(C) 在其他门禁满足时被接受。

#### Acceptance Case: 不同平台对 Change 目录边界判定一致

Change 名为 `demo`。在 Windows 上 Change 目录为 `.xirang\changes\demo`，Git 报告变化路径 `.xirang/changes/demo/tasks.md`：判定为本 Change 内；报告 `.xirang/changes/demo-old/tasks.md`：判定为本 Change 外。POSIX 上对同一提交差异得出相同结论。

#### Acceptance Case: Status 报告门禁与历史

基线 PASS、变更 Opt、无后审：needs_review。后审顺序有效但审查的是旧基线提交：仍为 needs_review。只读 Opt 且基线有效、Seal 缺失：needs_optimize。clarification(B, basedOn A) 已记录、无 Opt：仍为 needs_optimize，并报告 clarification 的 commit 与 basedOn。默认查询只给当前概况，`--history` 返回全部历史意见和写入序号。

#### Acceptance Case: 旧版本记录保持原样

Change 目录中存在 schemaVersion 为 4 的 Quality JSON：任一 quality 子命令返回 UNSUPPORTED_QUALITY_VERSION，文件内容逐字节不变。
