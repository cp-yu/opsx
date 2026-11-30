---
entity: element-declaration
identity: apply-quality-integration
kind: capability-specification
parent: apply
title: Apply Quality Integration
definition: Apply Quality Integration 是 Apply 编排实现质量确认的能力，从已提交实现的独立审查，到修正、受托优化、验证恢复和 Seal 交接。它负责将实际受审状态与有效意见对应起来，不替代独立评估或用户的范围裁决。
---

## MODIFIED Sections

### Section: Edge Cases and Exception Handling

- 必需意见缺失或无效：不计为 PASS 或 FAIL。checkout 错误时用正确的 `projectRoot` 补审；HEAD 在审查中变化时，对已提交的目标版本重新取得所需意见，不合并不同提交的结果。错误的 full-change 委派同样需要重新委派。
- 正式完整审查的有效 FAIL：主 Agent 把 findings 当作证据而非处方，逐条对照送审前的保证清单，说明漏检属于未列出、证据未测出、后来的改动破坏、需求变化或覆盖范围无边界中的哪一种；不同归因须能解释原故障。属于覆盖范围无边界时，先把范围问题连同有界读法交用户裁定，裁定结果须是写入规范原文的明确边界，再按该边界确定修正范围。finding 标注的保证此前已失守过时，先按恢复纪律处理。意见同时含 QUESTION 时，先取得用户裁定再确定修正范围。主 Agent 按需更新目标和 Required Corrections，完成修正并对受影响的保证重新自查后提交，再请求对该提交的一次独立完整审查。
- 定点修订前立即绑定适用 Record（包括首份），绑定成功前不修改 Change 制品。绑定后在保存有效覆盖前中断：覆盖缺失或过期，重新进入 Apply 时按入口核对回到 Propose；不另设恢复路径。
- partial 审查检出不合法（HEAD 不是 `baseCommit` 的后代，或不是本 Change 分支的祖先）：Reviewer 报告委派错误，不返回意见。主 Agent 清理已用毕的独立检出，不把委派错误计作 FAIL。partial 意见无论 PASS 或 FAIL 都不写入 Quality。
- Opt 尝试失败：主 Agent SHALL 依据实际 Git 状态优先局部修正或撤销，验证并保留可靠工作；无法确认局部恢复时恢复到可确认基线，仍不能确认则停止。可选尝试在 opinion 中说明实际尝试、原因、处置、遗留问题，并最终告知用户；中断未交付不构成 opinion。已确认的基线缺陷不得作为已放弃的优化处理。
- 缺少当前格式的 Quality 记录时不可从旧日志、快照或证据推断 PASS。无记录时取得独立基线 Review；已有不支持的 v4 或更旧格式时保留原样、报告诊断，等待用户决定。用户明确要求活动 Change 从头重验时，通过共享 Git recovery 指导，在旧流程停止后针对当前 checkout HEAD 重新委派 full-change Review，不传目标 commit 或新 `reviewId`，不重置 v5 Quality 历史。默认归档因 Seal 被拒时，由 Archive 报告诊断并交回 Apply，不自行恢复或重验。

### Section: Key Acceptance Cases

以下案例 SHALL 以实际 checkout、受审 commit、意见记录、送审前清单和后续审查义务为准。

#### Acceptance Case: 选错 checkout 后在实际路径补审

在 Windows 或 POSIX 上，若委派的 `projectRoot` 不指向本次实际 checkout，Reviewer 返回输入错误而非 opinion。主 Agent 使用该平台上实际 checkout 的绝对路径补审；不能把这次委派错误计为实现 FAIL。

#### Acceptance Case: 不能将 A 的通过与 B 的意见合并

两个维度均为必需。维度一对提交 A 返回 PASS；维度二审查期间 HEAD 从 A 变成 B。维度二不产生有效意见，不计作 FAIL；此时对 B 没有完整意见。若交付 B，须取得针对 B 的两个有效维度结果，再合并一次。不能把 A 的 PASS 挪给 B。

#### Acceptance Case: 修正后重新完整审查

两个必需维度均审查 A，一个 PASS、一个有效 FAIL。主 Agent 只记录一条绑定 A 的 FAIL。逐条对照清单说明漏检原因，完成并验证整批必要修正、对受影响保证重新自查、提交 B 后，请求对 B 的独立 full-change Review，不自行把 A 的意见改为 PASS。

#### Acceptance Case: 同一保证再次失守时重新列出完整清单

第 14 轮 finding 标注 `[candidate-commands / Business Logic: 来源路径不经过符号链接]`，指出恢复中的 Build 会经过快照路径上的符号链接。主 Agent 修正前为这项保证重新列出覆盖、复制、校验、提升四个入口及路径每一级目录，并评估让所有入口共用同一路径校验。只修补快照路径、在下一轮又被报出祖先目录是符号链接，不满足要求。

#### Acceptance Case: 覆盖范围无边界先划定边界再修正

意见对提交 A 为 FAIL，一条 CRITICAL 指出：损坏 YAML 中仍可确定的旧引用，在别名与合并的某种组合下未被诊断。主 Agent 判定覆盖该保证需要组合 YAML 特性、范围无边界，归因为覆盖范围无边界；修正前把范围问题与有界读法“损坏时只报告 `CONFIG_UNREADABLE`，不推断引用”交用户，不先补这一组合。用户裁定采用该边界后，裁定写入 Contract，主 Agent 按该边界修正、提交 B 并请求 full-change Review；对 B 的 Review 按该边界判定，不再就同一覆盖提问，也不再把损坏 YAML 的组合实例报告为失守。

#### Acceptance Case: 先裁定范围问题再修正

意见对提交 A 为 FAIL，含一条 CRITICAL 与两条 QUESTION。主 Agent 先把两条 QUESTION 一次交用户，说明各读法、后果与推荐；取得裁定后才确定 CRITICAL 的修正范围，不逐条往返，也不自行选定读法。

#### Acceptance Case: 同轮符合条件的裁定一次修订

一轮意见有两条 QUESTION，用户一次裁定并点名同一 Element 的两个 Section，不改变结构或目标。主 Agent 在同一修订中改写两处，再校验合并后的 Change 并对每份受影响的绑定 Record 一次重存覆盖；不会改完第一处就恢复 Apply。两处合并后如超出定点修订范围，则转正常 Propose，而非拆成两次定点修订。

#### Acceptance Case: 恢复后仍先裁定范围问题

full-change PASS 含 QUESTION，写入 Quality 后会话在呈交前中断。恢复时普通状态只报告 PASS；主 Agent 从历史取得 QUESTION 并交用户裁定，裁定及其修订完成前不派 Opt 或记录 Seal。若既有裁定及修订可核实，不重复询问。

#### Acceptance Case: 较窄读法裁定后写入澄清并默认优化

full-change Review 对提交 A 返回 PASS 并附一条 QUESTION。用户裁定采用 Reviewer 已据以判定的较窄读法；主 Agent 以定点修订只改写该 Section 措辞，校验 Change 并重存覆盖后将该批制品提交为 B。B 只含该措辞澄清及必要的 Record/coverage 更新，没有其他 Review 义务，且尚无 Opt 处置。核实 B 的差异与当前验证证据后，主 Agent 写入 `basedOn` 为 A 的 clarification，不对 B 再做 full-change Review，并以 B 为基线默认委托 Optimizer 只读 inspection。inspection 没有保留改动时记录 B→B 的 delivered 交付，Seal 绑定 B。

#### Acceptance Case: 恢复时沿用已记录的澄清

clarification(B, basedOn A) 已写入，默认 inspection 启动前会话中断。恢复时主 Agent 从 Quality 状态取得该 clarification，并核实 Git 中的 B 与当前证据，继续以 B 为基线默认 inspection，不重复询问裁定、不改以 A 为基线。若中断发生在提交 B 之后、写入 clarification 之前，主 Agent 重新核实 B 后再写入；无法确定 B 或恢复后出现未验证的改动时，停止并回到验证或审查门禁，不绑定 A。

#### Acceptance Case: 较窄读法裁定不豁免其他改动的审查

同一裁定下，B 还改变了 `tasks.md` 的验证方向。B 的改动仍全部位于 Change 目录内，CLI 会接受 clarification，但主 Agent 不得写入 clarification，也不得记 `not_performed` 后以措辞澄清为由 Seal B。若将 B 作为首次 Opt 基线，主 Agent 必须先对 B 取得 full-change PASS；单独对 B 取得 supplemental 或 incremental PASS 不足以启动首次 Opt。

#### Acceptance Case: 较宽读法裁定按修正处理

同一 QUESTION 下用户裁定采用较宽读法。定点修订写入新增承诺后，新增情况作为 Required Corrections 修正，提交后重新请求 full-change Review。

#### Acceptance Case: 提前部分审查不计入 Quality

G1、G2 建立的保证列于 `design.md` Risks，可单独验证，G3、G4 将复用同一机制。主 Agent 自查并提交 C1 后，在 C1 的独立检出上发起 partial Review，同时在原 checkout 继续 G3。若主 Agent 在 G3 为 C2 的清单补记了新情况，C1 的 partial FAIL 仍与 C1 当时的清单核对。主 Agent 修正，不写入 Quality；验证后继续 G3/G4；仅有这条 advisory 历史时，后续 Reviewer 不标 `Recurs:`，主 Agent 追踪该保证。全部目标完成后仍须 full-change Review；若此前 partial 返回 PASS，也不能代替它或满足 Opt 与 Seal 门禁。

#### Acceptance Case: 最后一部分工作不发起 partial

只剩 G4 未完成。G4 完成后主 Agent 直接请求 full-change Review，不先发起 partial。

#### Acceptance Case: 无改动交付不抵消之前的优化改动

一次 implementation 的保留改动由主 Agent 提交为 B，下一批 inspection 没有改动、仍交付 B。第二批记录 delivered，不能记作未运行或创建空提交；在 Seal 前，第一批尚未审查的保留改动仍需 full-change 或 incremental Review。
