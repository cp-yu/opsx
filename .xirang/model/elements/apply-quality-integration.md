---
entity: element-declaration
identity: apply-quality-integration
kind: capability-specification
parent: apply
title: Apply Quality Integration
definition: Apply Quality Integration 是 Apply 编排实现质量确认的能力，从已提交实现的独立审查，到修正、受托优化、验证恢复和 Seal 交接。它负责将实际受审状态与有效意见对应起来，不替代独立评估或用户的范围裁决。
---

## Specification

### Section: Scope and Non-goals

主 Agent SHALL 对送审前的保证自查、提交、适用测试、质量维度分配、结果收齐、修正、优化授权和最终验证范围负责，并决定是否发起可选的提前部分审查。Reviewer 对已提交状态及测试充分性作独立判断，保持只读；不以专属工具白名单或硬只读权限定义该职责。主 Agent 和 Optimizer 均不能替代必要的独立审查。任务状态由主 Agent 维护，不由 Quality/CLI 自动回写。

### Section: Business Logic

**基线审查。** 每次必要 Review 前，主 Agent SHALL 完成送审前的保证自查并在对话中展示清单，提交实现并确认所需测试已通过。委派 fresh-context Reviewer 时提供 `changeName`、实际 checkout 的绝对 `projectRoot`、`reviewKind` 和选定的质量维度，不传递自查清单。Pi Reviewer 在后台运行以取得环境扩展；Optimizer 的调用方式不随之改变。同一提交的必需维度均已取得有效意见：主 Agent 按 Quality CLI 提供的 schema 合并 findings 和简明摘要，通过 `xirang quality review` 只记录一条包含 `reviewKind`、`commit`、`result`、`summary`、`findings` 的 v5 full-change opinion。仅当全部通过才记 PASS，否则记 FAIL。

**范围问题。** Reviewer 对存在多种合理读法的措辞以 QUESTION 报告；只有 QUESTION 的意见可以 PASS。主 Agent SHALL 在修正、Opt 或 Seal 前把一轮意见的全部 QUESTION 一次交用户裁定，说明各读法、后果与推荐，不自行定夺；partial 意见同样适用。恢复时若上下文中没有完整的正式意见，主 Agent 从 Quality 历史取回 findings，与既有裁定和当前修订证据核对；不得用 PASS 或刷新意见替代裁定。裁定写进规范原文：本 Change 的 Delta Section 或 design 决定直接改写，未修改的现有 Contract Section 作为 MODIFIED 加入 Delta。同轮裁定一次修订，不逐条改写和重新提交覆盖；以合并后的改动判定是否适用定点修订。改动局限于点名 Section 时，主 Agent 以 Propose 职责完成定点修订后继续 Apply，用户的裁定即授权本次修订与继续实施；否则转入正常 Propose。采用较宽读法时，新增承诺情况按 Required Corrections 修正并重新审查；采用 Reviewer 已据以判定的较窄读法且只改写措辞时，不强制重新 Review，一致性核对若改变验收结果、验证方向或其他承诺，不能采用措辞澄清路径，首次 Opt 前须对修订提交取得 full-change PASS。

**提前部分审查。** 提前部分审查是可选的，只在以下三点同时成立时由主 Agent 发起：一组已完成并提交的目标建立了列于 `design.md` Risks 的保证，或主 Agent 判断其风险相当；这组目标的行为不依赖其余目标即可在该提交上验证；仍有大量目标未完成，尤其是将复用同一机制的目标。只剩最后一部分工作时直接进入 full-change Review。发起前先完成这组目标的保证自查；随后以 `git worktree add --detach` 在该提交上建立独立检出，委派 Reviewer 以 `reviewKind=partial` 审查指定目标及其影响的行为，主 Agent 在原 checkout 继续其余目标。partial 意见只作提示，SHALL NOT 写入 Quality，也不满足任何 Review、Opt 或 Seal 门禁；意见返回后删除该检出。若委派结束且没有有效意见，主 Agent 在重试不再需要该检出时删除它。主 Agent 在对话中按受审提交及其送审清单追踪 partial 的发现；后续同一保证仍失守时由主 Agent 核对先前修正。partial 发现的问题在实施循环内核实、修正并重新验证，修正后可再发起 partial，但不强制；全部目标完成后的 full-change Review 照常必需。不设目标数量阈值。

**受托优化。** 主 Agent 在实际首次 Opt 基线提交上取得 full-change PASS 后，或按下述措辞澄清写入有效 clarification 后，默认先委托干净上下文的 Optimizer 只读 inspection，无需预先指定改法。主 Agent 根据目标、约束、证据、预期收益、成本和风险决定授权一组改进或说明停止理由。Optimizer 只在 implementation 委托范围内修改、验证和报告；缺少对应行为测试时先补测试再修改，结果由主 Agent 核验并提交。每批交付后按实际进展与价值选择继续当前委托、启动新上下文检查或停止，不要求逐方向重启、每次编辑都提交、固定轮数或逐方向台账。

**措辞澄清。** 若 full-change Review 对 A 为 PASS 并含 QUESTION，用户裁定采用 Reviewer 已据以判定的读法，B 相对 A 只澄清相应 Change 制品措辞并更新必要的 Record/coverage，不改变实现、测试、验证方向或其他语义承诺，没有未裁定 QUESTION 或其他尚待满足的 Review 义务，且尚未记录 Opt 处置，则主 Agent 在制品校验和覆盖完成后将该批改动提交为 B，核实 B 的差异与当前验证证据，再通过 `xirang quality review` 写入 `basedOn` 为 A 的 clarification，不因 B 本身重新 Review。此后按普通流程以 B 为首次 Opt 基线默认 inspection；决定不运行 Opt 时如实记录 `not_performed` 及理由，Seal 绑定 B 依据该 clarification。CLI 只确定性保证 A 到 B 的差异限于本 Change 目录及绑定当前 Change 的正式 Record 新增或更新；是否只改措辞由主 Agent 判断。B 改变了实现、测试、验证方向、验收结果或其他承诺时 SHALL NOT 写入 clarification，而须对 B 取得 full-change PASS 后以 B 为普通首次 Opt 基线。已运行的 Opt 不得记为未运行。恢复时以 Quality 中已记录的 clarification 与 Git 中的 B 为准；尚未写入时重新核实 B 后再写入；不能确定核验对象时不改绑 A，回到验证或审查门禁。

**交付与 Seal。** 实际运行的检查或实施均以 delivered 记录真实 opinion 和 `baseCommit`、`resultCommit`；`not_performed` 仅指确实没有运行，并附理由。无值得实施的机会和发现机会但决定不实施分别报告。没有保留改动时复用原提交，不造空提交；相同 commit 仅表示交付状态不变，不证明过程只读。不同提交产生后续审查义务，不以内容等价豁免。Seal 前所有尚未独立审查的累计保留改动须通过 full-change 或 incremental Review；按累计影响选择范围，允许多批一起审或提前审，风险不免审。后续改动须重新审查，无改动交付不新增、也不抹除既有义务。基线漏掉的本 Change 缺陷修复须形成新提交并接受针对修复及影响的 supplemental Review。

**恢复与证据。** Apply 读取现有 Quality JSON 的 Review、clarification、Opt 处置及意见、Seal 和具体诊断判断下一步。共享优化指导要求修改前保有可恢复基线，按需保存中间提交；最终 successful checkpoint 仅在主 Agent 所需验证通过后成立。Reviewer 不写项目、不创建或恢复 checkpoint。恢复以 Git 中可复现的代码、提交和测试/检查结果为据，当前与历史记录保持可用。Quality JSON 仅存 Review/Opt 意见、clarification、Opt 处置和 Seal，不存测试输出、manifest 或恢复快照；CLI 不运行测试、不比较工作区。CLI 的 commit 关联、JSON 原子 CAS 与门禁有持久测试保护；路径使用 Node.js path API，覆盖 Windows 与 POSIX。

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
