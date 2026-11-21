---
operation: MODIFIED
entity: element-declaration
identity: apply-quality-integration
kind: capability-specification
parent: apply
title: Apply Quality Integration
definition: Apply Quality Integration 是 Apply 编排实现质量确认的能力，从已提交实现的独立审查，到修正、受托优化、验证恢复和 Seal 交接。它负责将实际受审状态与有效意见对应起来，不替代独立评估或用户的范围裁决。
---

## ADDED Sections

### Section: Scope and Non-goals

主 Agent SHALL 对提交、适用测试、质量维度分配、结果收齐、修正、优化授权和最终验证范围负责。Reviewer 对已提交状态及测试充分性作独立判断，保持只读；不以专属工具白名单或硬只读权限定义该职责。主 Agent 和 Optimizer 均不能替代必要的独立审查。任务状态由主 Agent 维护，不由 Quality/CLI 自动回写。

### Section: Business Logic

**基线审查。** 每次必要 Review 前，主 Agent SHALL 提交实现并确认所需测试已通过。委派 fresh-context Reviewer 时提供 `changeName`、实际 checkout 的绝对 `projectRoot`、`reviewKind` 和选定的质量维度。Pi Reviewer 在后台运行以取得环境扩展；Optimizer 的调用方式不随之改变。同一提交的必需维度均已取得有效意见：主 Agent 按 Quality CLI 提供的 schema 合并 findings 和简明摘要，通过 `xirang quality review` 只记录一条包含 `reviewKind`、`commit`、`result`、`summary`、`findings` 的 v5 full-change opinion。仅当全部通过才记 PASS，否则记 FAIL。

**受托优化。** 基线 full-change Review 通过后，主 Agent 默认先委托干净上下文的 Optimizer 只读 inspection，无需预先指定改法。主 Agent 根据目标、约束、证据、预期收益、成本和风险决定授权一组改进或说明停止理由。Optimizer 只在 implementation 委托范围内修改、验证和报告；缺少对应行为测试时先补测试再修改，结果由主 Agent 核验并提交。每批交付后按实际进展与价值选择继续当前委托、启动新上下文检查或停止，不要求逐方向重启、每次编辑都提交、固定轮数或逐方向台账。

**交付与 Seal。** 实际运行的检查或实施均以 delivered 记录真实 opinion 和 `baseCommit`、`resultCommit`；`not_performed` 仅指确实没有运行，并附理由。无值得实施的机会和发现机会但决定不实施分别报告。没有保留改动时复用原提交，不造空提交；相同 commit 仅表示交付状态不变，不证明过程只读。不同提交产生后续审查义务，不以内容等价豁免。Seal 前所有尚未独立审查的累计保留改动须通过 full-change 或 incremental Review；按累计影响选择范围，允许多批一起审或提前审，风险不免审。后续改动须重新审查，无改动交付不新增、也不抹除既有义务。基线漏掉的本 Change 缺陷修复须形成新提交并接受针对修复及影响的 supplemental Review。

**恢复与证据。** Apply 读取现有 Quality JSON 的 Review、Opt 处置及意见、Seal 和具体诊断判断下一步。共享优化指导要求修改前保有可恢复基线，按需保存中间提交；最终 successful checkpoint 仅在主 Agent 所需验证通过后成立。Reviewer 不写项目、不创建或恢复 checkpoint。恢复以 Git 中可复现的代码、提交和测试/检查结果为据，当前与历史记录保持可用。Quality JSON 仅存 Review/Opt 意见、Opt 处置和 Seal，不存测试输出、manifest 或恢复快照；CLI 不运行测试、不比较工作区。CLI 的 commit 关联、JSON 原子 CAS 与门禁有持久测试保护；路径使用 Node.js path API，覆盖 Windows 与 POSIX。

### Section: Edge Cases and Exception Handling

- 必需意见缺失或无效：不计为 PASS 或 FAIL。checkout 错误时用正确的 `projectRoot` 补审；HEAD 在审查中变化时，对已提交的目标版本重新取得所需意见，不合并不同提交的结果。错误的 full-change 委派同样需要重新委派。
- 有效 FAIL：主 Agent 把 findings 当作证据而非处方，核实原因并查找报告未点名的受影响路径，分别验证各自结果。不同归因须能解释原故障。主 Agent 按需更新目标和 Required Corrections，完成并验证全部必要修正后提交，再请求对该提交的一次独立完整审查。
- Opt 尝试失败：主 Agent SHALL 依据实际 Git 状态优先局部修正或撤销，验证并保留可靠工作；无法确认局部恢复时恢复到可确认基线，仍不能确认则停止。可选尝试在 opinion 中说明实际尝试、原因、处置、遗留问题，并最终告知用户；中断未交付不构成 opinion。已确认的基线缺陷不得作为已放弃的优化处理。
- 缺少当前格式的 Quality 记录时不可从旧日志、快照或证据推断 PASS。无记录时取得独立基线 Review；已有不支持的 v4 或更旧格式时保留原样、报告诊断，等待用户决定。用户明确要求活动 Change 从头重验时，通过共享 Git recovery 指导，在旧流程停止后针对当前 checkout HEAD 重新委派 full-change Review，不传目标 commit 或新 `reviewId`，不重置 v5 Quality 历史。默认归档因 Seal 被拒时，由 Archive 报告诊断并交回 Apply，不自行恢复或重验。

### Section: Key Acceptance Cases

以下案例 SHALL 以实际 checkout、受审 commit、意见记录和后续审查义务为准。

#### Acceptance Case: 选错 checkout 后在实际路径补审

在 Windows 或 POSIX 上，若委派的 `projectRoot` 不指向本次实际 checkout，Reviewer 返回输入错误而非 opinion。主 Agent 使用该平台上实际 checkout 的绝对路径补审；不能把这次委派错误计为实现 FAIL。

#### Acceptance Case: 不能将 A 的通过与 B 的意见合并

两个维度均为必需。维度一对提交 A 返回 PASS；维度二审查期间 HEAD 从 A 变成 B。维度二不产生有效意见，不计作 FAIL；此时对 B 没有完整意见。若交付 B，须取得针对 B 的两个有效维度结果，再合并一次。不能把 A 的 PASS 挪给 B。

#### Acceptance Case: 修正后重新完整审查

两个必需维度均审查 A，一个 PASS、一个有效 FAIL。主 Agent 只记录一条绑定 A 的 FAIL。完成并验证整批必要修正、提交 B 后，请求对 B 的独立 full-change Review，不自行把 A 的意见改为 PASS。

#### Acceptance Case: 无改动交付不抵消之前的优化改动

一次 implementation 的保留改动由主 Agent 提交为 B，下一批 inspection 没有改动、仍交付 B。第二批记录 delivered，不能记作未运行或创建空提交；在 Seal 前，第一批尚未审查的保留改动仍需 full-change 或 incremental Review。

## REMOVED Sections

### Section: Review 记录先写回再持久化

### Section: 主 agent 和 subagent 角色分工

### Section: Apply 读取 Quality 诊断信息

### Section: Apply reference 拥有 checkpoint 编排

### Section: 共享恢复 reference 编排重验

### Section: 恢复交付的验证证据

### Section: 以委托交付推进优化

### Section: 记录失败尝试并告知
