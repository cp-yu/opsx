---
entity: confirmed-design-record
change: apply-step-guidance-placement
semanticModelFingerprint: e4cedc9ca2570b3f048e0f731df0dfc4df744bb2429f7ed814f6394a974ac10c
---
schemaVersion: 4
context: change
relatedIdentities:
  - explore-brainstorming
  - design-exploration
  - apply-workflow
  - optimization-execution
  - apply
  - skill-generation
  - task-decomposition
  - agent-prompt-guidance
  - tool-invocation-references
  - references-home
  - agent-workbench-projection
entries:
  - identity: explore-continue-after-record
    nature: normative
    decision: accepted
    content: |
      Explore 在用户确认一个设计点并按 Design Record 协议记录后，SHALL 在同一回复中主动引出下一个未决决策点；没有未决点时，直接进入自查与 Design Summary。只报告记录变化不构成一轮回复的结尾。仍保持一次只问一个问题。
      源码位置：guidance/skills/explore.md Design loop 第 3 步末尾（原 :56）。
      原文：...Reassess the approach and its assumptions, then recheck dependent decisions after any revision. Apply the Design Record protocol immediately to each confirmation.
      改后：...Apply the Design Record protocol immediately to each confirmation, then, in the same reply, raise the next open decision; when none remain, proceed to self-review and the Design Summary. A record report alone does not end a reply.
      不修改共享的 records/use.md（Build 与 Propose 共用，不在那里加入 Explore 的推进规则）。
      用户确认原话：看样子是ok的。 这个确实是提示词本身的缺陷，我之前没有遇到这个问题，应该是模型自己引出下一个。
      反例（会话 2026-12-02T09-09-17-329Z_01a23603）：10:25 记录"偶发故障"后回复止于"本次仅更新设计，未修改框架指引"，用户需说"继续推进讨论"；11:16 止于"至此已对齐"，用户说 go on 后才输出 Summary。改后这两处都应在同一回复内分别提出下一个决策点、进入 Summary。
  - identity: observed-stall-evidence
    nature: informative
    decision: accepted
    content: |
      会话证据：Apply 在 12:50（会话 01a23603）无阻塞时汇报"尚未提交，也未进入正式 Review 或 Seal"后停止，用户 go on 后才继续；会话 2026-12-01T07-47-15-691Z_01a23092 中 Optimizer 只读 inspection（run 5d76dbcd）报告两项机会（update 复用已加载模板、setup 私有结果删除未读计数字段），Apply 输出只写"只读优化检查没有改动代码"，Archive 时才一行披露；会话 01a23603 中 Opt 未委派 inspection 即记录 not_performed，用户需追问"可选优化有什么"。
  - identity: apply-continue-through-flow
    nature: normative
    decision: accepted
    content: |
      Apply 获得实现授权后 SHALL 将流程推进到 Step 6 Output，包括完成用户要求的中途调整之后。进度汇报与下一步动作一起发出，不单独作为回复；不含工具调用的回复会结束本轮。仅在以下情况结束本轮：需要用户决策、门禁阻塞、正在等待会自动恢复本会话的受托子代理、或 Step 6 输出完成。该规则不放宽实现授权或 Archive 交接表。
      源码位置：最初确认为 Flow Outline 第 7 项之后新增一段（d4885e6e 交付）；5bb3aff2 因测试要求大纲仅含步骤行而移入 Implementation Discipline 首条；当前目标位置以 apply-continue-rule-location 为准（Preparation 第 5 项，授权句之后）。
      改后原文：Once implementation is authorized, carry the flow through Step 6, including after completing a user-requested adjustment. Report progress alongside your next action, not as a standalone reply; a reply without a tool call ends your turn. End the turn only when a user decision is required, a gate blocks, you are waiting for a delegated child that will resume this session, or Step 6 output is complete.
      背景：用户指出 pi 在回复无工具调用时结束本轮；会话 01a23603 中 92 条回复以"汇报+工具调用"继续推进，而 12:50 的停顿是 phase final_answer、0 个工具调用，属模型自行收尾，故措辞直接点明该机制。
      正例：12:24、12:30 需要用户裁定范围时停止；13:31 等待异步 Reviewer 时停止且 13:39 自动恢复；13:40 Step 6 收尾。反例：12:50 完成用户认可的提示词调整、无阻塞，止于"尚未提交，也未进入正式 Review 或 Seal"。
      用户确认原话：ok
  - identity: apply-continue-verification
    nature: normative
    decision: excluded
    content: |
      用户裁定：本次只交付措辞，不运行行为验证，也无需新旧对照（原话：本次直接修改对应的措辞就可以了）。此前 pending 的 12:50 场景重放方案不再执行；如以后需要行为证据，可按记录中的场景表用 harness-optimization-methodology 重放。
  - identity: output-unimplemented-opportunities
    nature: normative
    decision: accepted
    content: |
      Apply Step 6 Output SHALL 列出 Optimizer 报告但未实施的每个机会，附预期收益与主 Agent 不实施的理由，即使 Opt 未保留任何改动；Opt 未执行时说明原因。optimization.md 中"拒绝已识别机会时保留发现与理由"的 Quality 持久化要求保持不变。
      源码位置：guidance/references/apply/output.md 第 6 行 Summarize 句之后、"Do not present an unperformed Review as PASS" 之前。
      改后原文：List each opportunity the Optimizer reported but you did not implement, with its expected benefit and your reason, even when Opt retained no changes. When Opt was not performed, state why.
      模型影响：optimization-execution 中"放弃记录…最终告知用户"现仅覆盖已尝试并放弃的优化，Propose 需扩展到已报告但未实施的机会。
      反例：会话 01a23092 中 inspection 报告"update 复用已加载模板""setup 私有结果删除三个未读计数字段"，Apply 输出只写"只读优化检查没有改动代码"；会话 01a23603 输出只写"未执行可选优化"而无原因，用户追问"可选优化有什么"。
      用户确认原话：ook
  - identity: opt-skip-reason-independent-of-inspection
    nature: normative
    decision: accepted
    content: |
      主 Agent 仍可决定不执行 Opt 并记录 not_performed，但跳过 inspection 的理由 SHALL 不依赖 inspection 会发现什么，因为机会正是由 inspection 发现的。不增加 CLI 校验，不取消主 Agent 的决定权（采用方案 B；未采用 A 保持现状、C 强制每次检查）。
      源码位置：guidance/references/quality/optimization.md 第 18 行 "Use `not_performed` only when Opt did not run." 之后。
      改后原文：Skipping inspection needs a reason that does not depend on what inspection would find, because inspection is how opportunities are found.
      措辞约束：用户不希望在提示词中放例子或反例，认为会影响判断，倾向用解释表达机制；因此不加入 "such as …" 合理理由示例，也不加入点名错误理由的反例。
      对齐用例（不写入提示词）：会话 01a23603 以"没有已识别的收益足以支持额外优化和复审"跳过 inspection，依赖检查结果，不合格；用户明确要求不做 Opt 不依赖检查结果，可以跳过。
      用户确认原话：such as 这个反例，ok吗？ 我其实不喜欢放例子到 提示词中，我感觉会影响判断。 想对于反例，我好像更倾向解释。（对只保留解释的版本）ok
  - identity: direct-delivery-without-change
    nature: informative
    decision: accepted
    content: |
      用户授权不经 Change 直接交付（原话：直接修改，不用走change。）。已交付五处：
      guidance/skills/explore.md（确认后同一回复引出下一点）；guidance/skills/apply-change.md（Flow Outline 后新增推进段）；guidance/references/apply/output.md（列出已报告未实施机会、未执行 Opt 说明原因）；guidance/references/quality/optimization.md（跳过 inspection 的理由不得依赖检查结果）；.xirang/model/elements/optimization-execution.md 失败尝试与正确性缺陷分流 Section 句末追加收尾汇报 SHALL（用户确认的 Element 修改）。
      经 node bin/xirang.js setup --tools pi 刷新 Pi 工作面；xirang validate --contracts 无新增问题（"最优性检验执行"超长 INFO 为既有告警，本次未改该 Section）；skill-templates-parity 与 optimizer-template 聚焦测试 11/11 通过。设计记录保留为已确认设计依据，不绑定 Change。
      交付时工作区另有并发会话对 test/helpers/partial-review-inputs.ts 与 test/helpers/run-cli.ts 的调试注入，与本交付无关，未纳入。
  - identity: apply-skill-length-diagnosis
    nature: informative
    decision: accepted
    content: |
      Apply Skill 长度现状（5bb3aff2）：生成后的 Pi SKILL.md 为 20,206 字符；20,000 是仓库测试预算（test/helpers/guidance-length.ts，41fc67ae 引入），非宿主截断限制；5bb3aff2 将其放宽至 20,300。源模板 11-27 为 11,255、11-28 为 16,270（2b0c429e 把原 references/apply-step-1-preparation.md 约 4,800 字的 Preparation 移回 Skill 正文，非新增内容），12-03 为 19,040。冗余约 10–12%，集中于 Quality Coordinator（约 1,500 字，大多与 Step 3–5 references 重复）；Preparation 与 Implementation Discipline 基本为独有内容。单纯压缩不能应对持续增量。
  - identity: apply-skill-dedup-quality-coordinator
    nature: normative
    decision: accepted
    content: |
      Quality Coordinator 去重，整段替换为（约 1,500 → 600 字）：
      Main owns Review scope and consolidation, Opt authorization and follow-up, boundary decisions and final verification, judged from actual code and evidence. `xirang-reviewer` independently assesses committed checkout HEAD in a fresh context; its instructions stay read-only though its tool permissions match yours. `xirang-optimizer` discovers, implements and tests only within its delegation. The CLI records and validates Quality data; it does not choose work or judge quality. Wait for complete child responses; a slow child has not failed, and terminating one requires asking the user.
      删除依据：Review 委派与合并由 quality/review.md 承载；Opt 基线、授权、提交、累计 Review 与 Seal 由 quality/optimization.md、quality/seal.md 承载；Optimizer 报告内容由其自身指令承载；Step 3/4/5 归属由 Flow Outline 承载；中断 Opt 恢复由 Flow Outline 第 1 步与 quality/recovery.md 承载；CLI 具体字段由 quality/cli.md 承载。保留内容为 Review/Opt/Seal 共用、仅此处存在的规则，满足 skill-generation "Apply 从 Seal 续做" 验收案例。
      用户确认原话：1.可以；（措辞）ok
  - identity: apply-skill-on-demand-repeated-failure
    nature: normative
    decision: accepted
    content: |
      "同一保证修正后再次失守"的处理（反例重建、共同原因与整类修正、覆盖是否有界与投入是否相称、向用户给出收窄/换方案/继续投入三选项、开放覆盖须先记录边界、复测同一反例与相邻案例、失败次数不是询问理由）移出 Apply 实施纪律，单独成文件 `references/apply/repeated-failure.md`（方案 B）。`references/apply/implementation.md` 只保留触发：自查或 Review 发现同一保证在修正后再次失守时读取该文件。未采用并入 debugging/diagnosis.md（Apply/Reviewer 共用、Reviewer 不做修正）或作为 implementation.md 一节（每次实施多读约 1.5K）。
      用户确认原话：2.按需读取ok；（承载文件）B
  - identity: skill-placement-rule
    nature: normative
    decision: accepted
    content: |
      Skill 内容放置规则（经用户修订）：Skill 正文只放进入该阶段即需要的内容；同一阶段内到某一步骤或某一条件才需要的内容放 reference，即使该步骤是固定线性、每次必经，也在该步骤触发处读取，以减少无关内容对模型注意力的占用。Skill 中只保留触发条件与读取哪份 reference。拆分以"何时需要"为依据，不按长度切分。完成调整后长度测试上限恢复为 20,000。
      该规则与 Semantic Model skill-generation「阶段指导渐进开放」一致（"只有进入该阶段即需要…并入正文…同一阶段内后续步骤或特定条件才需要的内容拆为 reference"）。
      用户原话：3.正确的。（修订）每次都执行的需要放到正文， 但是如果是 step步骤化的， 到了某个条件才触发，虽然是固定线性的，这个时候仍然放到reference，这样还能优化模型的注意力。
  - identity: apply-implementation-reference
    nature: normative
    decision: accepted
    content: |
      Apply 的 Implementation Discipline 连同 {{contract-behavior-guidance}} 保证检查片段（约 10,300 字）移出 Skill 正文，新建按需 reference `references/apply/implementation.md`（reference 支持片段展开）。触发读取点：Flow Outline 的 Implementation loop 在首次编辑前；处理 Required Corrections 前；Step 3 送审前的保证检查（quality/review.md 中 "Complete the guarantee check in Implementation Discipline" 改为指向该文件）。从 Review、Opt 或 Seal 续做而不实施时不读取。
      Skill 正文保留：开头、Flow Outline（含授权后推进到 Step 6 的规则）、Preparation、去重后的 Quality Coordinator（Review/Opt/Seal 共用，任一续做入口需要）。Stage handoff 决策表只在 Step 6 使用，移入 apply/output.md（output.md 原引用 xirang-apply-change#stage-handoff 相应改为本地内容）。
      连带：Semantic Model skill-generation「阶段指导渐进开放」分配表 Apply 行改为按上述划分；task-decomposition "skill SHALL 用 Implementation Discipline 提供指导" 放宽为由 skill 及其 reference 提供；agent-prompt-guidance "Apply 在 Implementation Discipline 前取得它" 随片段位置核对措辞。apply-change.test "keeps implementation discipline directly in the apply skill" 与 skill-templates-parity 中正文含该标题的断言随之调整。预计 Skill 正文约 8.5K、实施 reference 约 10K。
      用户确认原话：同意的。
  - identity: apply-implementation-trigger-flow-outline
    nature: normative
    decision: accepted
    content: |
      Flow Outline 第 3 项 Implementation loop 开头新增触发句："before the first edit or correction, read `.xirang/references/apply/implementation.md`." 其余原文不变。一句覆盖"首次编辑前"与"处理 Required Corrections 前"两个触发点（Review FAIL 后修正也回到该循环）；同一上下文内按 common 复用规则不重复读取；写法与 Step 3–6 的"到该步读取"一致。
      用户确认原话：没有问题
  - identity: apply-continue-rule-location
    nature: normative
    decision: accepted
    content: |
      授权后推进到 Step 6 的续跑规则（apply-continue-through-flow 已确认措辞，逐字保留）从实施纪律移到 Skill 正文 Preparation 第 5 项，紧接 "Selecting Apply or confirming the design is not implementation authorization." 之后、"Stop when the status is `blocked`…" 之前。理由：规则跨 Review/Opt/Seal，续做不读 implementation.md 时仍须生效；Preparation 每次进入都执行；不放回 Flow Outline（测试要求大纲仅含步骤行）。
      用户确认原话：ok
  - identity: review-guarantee-check-pointer
    nature: normative
    decision: accepted
    content: |
      guidance/references/quality/review.md 第 12 行 "Complete the guarantee check in Implementation Discipline before delegating." 改为 "Complete the guarantee check in `.xirang/references/apply/implementation.md` before delegating."，后句不变。正常流程从实施循环到 Step 3 时复用已读内容；直接从 Step 3 进入（如 recovery.md 的明确重新验证）时读取整份文件。不单独拆分保证检查文件：其条目分散于实施纪律且实施时也需要，直接从 Step 3 进入的情况少。
      用户确认原话：yes
  - identity: repeated-failure-trigger
    nature: normative
    decision: accepted
    content: |
      references/apply/implementation.md 中保留触发句："If your own check or a Review finds the same guarantee broken after a correction, read `.xirang/references/apply/repeated-failure.md` before editing again." 原实施纪律中"再次失守"三段搬入 repeated-failure.md，内容逐字保留，唯一例外：原文 "…before making another change." 改为 "…before editing again."。
      理由：本 Skill 中小写 "change" 同时指 Xirang Change（如 "Select the change"），"making another change" 可被读作新建 Change；实施纪律描述代码修改一贯用 "edit"。诊断与再次失守两份 reference 条件同时满足时都读取，分工不同（缺陷应修在哪里 / 修正方法本身是否有问题）。
      用户确认原话：before making another change. 这里的change用词是否会冲突？ …… OK 的 OK 的
  - identity: change-wording-disambiguation
    nature: normative
    decision: accepted
    content: |
      只修改小写 "change" 作"修改"义、但在语境中可能被读作 Xirang Change 的名词用法（第一类），统一改用 "edit"：
      - guidance/references/quality/review-findings.md:14 "a later change broke it" → "a later edit broke it"
      - guidance/agents/optimizer.md:21 "Structural signals alone do not justify a change." → "…do not justify an edit."（Optimizer 存在"改变目标语义的建议应形成新的 Change"规则，冲突最明显）
      - guidance/references/quality/optimization.md:22 "even if a change reverted earlier work" → "even if an edit reverted earlier work"
      - apply 原实施纪律 "before making another change" → "before editing again"（见 repeated-failure-trigger）
      动词用法与协议词（full-change、--change、<change-name>）不改。
      第二类（小写 "change" 实指 Xirang Change、约 30 处跨 5 个 Skill 与若干 reference 的大小写统一）本次不做，另行处理。
      用户确认原话：第一类修改一下就行
  - identity: placement-batch-verification
    nature: normative
    decision: accepted
    content: |
      本批（实施纪律外移、Quality Coordinator 去重、Stage handoff 移入 output.md、repeated-failure 拆分、触发句与 change 用词）验证采用方案 B：
      1. 确定性检查：MAX_SKILL_CHARACTERS 恢复为 20,000 且所有 Skill 变体通过；改写锁定"实施纪律留在 Skill 正文"的断言（apply-change.test "keeps implementation discipline directly in the apply skill"、skill-templates-parity 正文含 "## Implementation Discipline"）为检查 implementation.md 承载这些规则；Apply referenceFiles 数量 16 → 18、完整工具工作面共享 reference 43 → 45 的断言随之更新；Pi 投影与源一致；全量测试通过。
      2. 行为检查：使用 .pi/skills/harness-optimization-methodology/，模型 llmgw/gpt-6.2-sol，只跑新版两个场景，按实际文件读取判定：① 新开 Apply 实施一个小目标，首次编辑前读取 references/apply/implementation.md；② 从 Seal 续做（Review 与 Opt 已完成），不读取 implementation.md。模型不可用时报告证据缺口，不换模型。
      理由：漏读实施纪律不会令测试失败也不易察觉，是本批最大风险；两个场景覆盖"该读时读、不该读时不读"。
      用户确认原话：b

      复审后的有限补验裁定：保留已通过的两条候选轨迹，不重跑；仍用 llmgw/gpt-6.2-sol，最多补四个隔离场景：仅 Opt 续做、首次修正及再次失守、直接送审、已授权归档。验收观察实际读取与动作，不穷举客户端或模型，不跑旧版或 CI。用户确认原话：可以的。

      第三轮复审后的验收裁定：字符上限按真实交付文件计量，计入实际版本、托管标记和完整内容。模型行为验收仅限已批准的六条实际轨迹，不追加试跑。保留全部行为规则；同会话第二次修正时的指导复用、首次 Review 失败不读重复失守指引、实施中自查再次失守、未验证的交付改动下阻止直接 Seal 均不声称已实际观察。用户确认原话：可以。
  - identity: references-home-inventory-impact
    nature: informative
    decision: accepted
    content: |
      新增 references/apply/implementation.md 与 references/apply/repeated-failure.md 后，Semantic Model references-home 的 `apply/` 组清单需加入 implementation、repeated-failure，验收案例"至少配置一种 Agent 工具时交付全部 43 份分组 reference"相应变为 45 份；无工具工作区 15 份公共参考不变（两份均为 Apply 专属）。属已确认拆分决定的必然推导。
  - identity: apply-handoff-table-in-output
    nature: normative
    decision: accepted
    content: |
      Apply 的 Stage handoff 交接决策表移入 `references/apply/output.md`，并修改 Semantic Model tool-invocation-references：Apply 以 `apply/output.md` 中的交接决策表为唯一规则来源，其他交付指令引用该表；Propose 仍以其阶段 skill 的交接决策表为唯一规则来源，不变。决策表各行规则（missing/invalid Seal 停止默认交付；valid Seal + 仅授权 Apply 时提示可请求归档不自行执行；valid Seal + 已授权归档时按 Archive 门禁进入不再询问）不变。测试中 `xirang-apply-change#stage-handoff` 定位相应改为 output.md 中的表。
      背景：Propose 准备时发现 tool-invocation-references 规定"Apply 与 Propose SHALL 各自以阶段 skill 的交接决策表为唯一规则来源"（来自 7e387f73），与已确认的移表设计冲突；Apply 决策表仅被 output.md 引用、仅在 Step 6 使用，移入后仍保持唯一规则来源。未采用方案 A（表留在 Skill 正文）。
      用户确认原话：b
  - identity: apply-handoff-neutral-invocation
    nature: normative
    decision: accepted
    content: "Apply Step 6 在 Seal 有效且用户仅授权 Apply 时，输出只需给出工具中立的标准 Archive skill 调用入口：使用名为 xirang-archive-change 的已安装 skill，并标出对应的 Change 名；不列 /、$、/skill: 等工具专属快捷命令。用户仍可通过自然语言发起 Archive，但不要求输出额外提示这条路径。指引与交接决策表均在 apply/output.md。没有有效 Seal 不走默认交付，已有归档授权时按 Archive 自身门禁进入，不改变这些规则。其他工作流和 CLI 引导的工具专属转换保持不变。用户最新裁定原话：输出给出标准的  调用 archive skill路径即可。"
  - identity: apply-seal-resume-guidance-bound
    nature: normative
    decision: accepted
    content: Apply 恢复时若实现、Review 和 Opt 已完成而尚无 Seal，先完成准备检查（包括当前 Change、Record 覆盖、制品和语义就绪、隔离与证据适用性），再读取 quality/seal.md 并继续 Seal 和输出。准备期间可读取必需的通用指导，进入当前步骤后可按需读取其依赖（例如 Quality CLI schema），完成 Seal 后读取输出指引；不读取本次不执行的实施、Review 或 Opt 指引。只有准备完成并选定相应步骤后才读该步骤的指导；若重新发现未验证的改动，不拿原证据直接 Seal。
structure:
  elements: []
  relationships: []
  elementKinds: []
  relationshipKinds: []
<!-- XIRANG:SEMANTIC_MODEL_BASELINE
modelState: present
objects:
  element-kind:browser-specification:
    identity: browser-specification
    contract: required
    contractFormat: business-specification
    body: "`browser-specification` SHALL 标识浏览器与视觉呈现能力的规范性规格 Element，承载明确的范围、机制、异常结果与可观察验收承诺。其每个实例 SHALL 具有符合 business-specification 4+N 形式的 Contract；层级按语义精化组织，不按实现文件分解。该 Kind 不自动适用于项目中其他概念或组织性 Elements。"
  element-kind:capability-specification:
    identity: capability-specification
    contract: required
    contractFormat: business-specification
    body: |-
      `capability-specification` SHALL 标识具有明确职责边界、处理机制、异常结果和可观察验收承诺的能力规格。每个实例 SHALL 具有完整的 4+N Contract，包含 Scope and Non-goals、Business Logic、Edge Cases and Exception Handling、Key Acceptance Cases 四个固定 Section，以及有独立维护价值时的附加 Section；关键验收 Section SHALL 包含非空 Acceptance Case。

      父能力 SHALL 在自身抽象层级独立表达完整承诺，子能力进一步精化。层级由语义精化关系决定，不按实现文件或固定深度划分。概念定义、工作身份和规范指导不因具有 Contract 而适用此 Kind。
  element-kind:element:
    identity: element
    contract: optional
    body: "`element` 标识 Semantic Model 中承载规范性语义的普通 Element。层级位置与细化关系由 parent/children 决定，不因 Element Kind 受限；任何 Element 都可以在任意抽象层级出现。"
  element-kind:perspective:
    identity: perspective
    contract: optional
    nodePresentation:
      shape: document
      color: indigo
      border: solid
    body: "`perspective` 标识从一个独立分解角度组织 descendants 的 Element。Perspective 本身表达该分解角度的概念边界，children 构成该角度下的抽象或进一步 Perspectives；它不是 View，也不以颜色、形状或布局定义语义。Perspective 的层级位置与其 children 的 Element Kind 不受 Metamodel 白名单限制，由抽象与细化关系决定。"
  element-kind:project:
    identity: project
    contract: required
    root: true
    body: The single Project Root of the Semantic Model.
  element:agent:
    declaration:
      identity: agent
      kind: element
      parent: agents
      title: Agent
      definition: Agent 是与用户交互、并端到端编排 Realization 的默认执行身份。它可写入项目与 Change 制品，消费 CLI 的查询与投影，在需要时委托 Internal Agents；不得替代用户作出需明确授权的决策，也不得自行重做 CLI 已提供的确定性操作。
    sections:
      - name: 写入获授权制品
        body: |-
          Agent SHALL 在授权范围内写入项目与 Change 制品。

          - **Apply 获准修改项目**
            - Change 已进入 Implementation
            - Agent 写入实现所需项目文件
        acceptanceCases: []
      - name: 消费 CLI 查询与投影
        body: |-
          Agent SHALL 消费 CLI 提供的查询与投影结果推进编排。

          - **需要模型上下文**
            - Agent 需要确定性模型信息
            - 它使用 CLI 查询结果
        acceptanceCases: []
      - name: 按需委托 Internal Agents
        body: Agent SHALL 按角色委托 Internal Agents：独立正确性评估交给 Reviewer，优化执行交给 Opt，实验交给 Experimenter；主 Agent 不以自身判断或 Opt 自测代替必需的独立 Review。
        acceptanceCases: []
      - name: 不替代用户授权
        body: |-
          Agent SHALL NOT 替代用户作出需要明确授权的决策。

          - **Candidate 等待确认**
            - CLI 返回有效 review digest
            - Agent 请求用户确认而不自行 promotion
        acceptanceCases: []
      - name: 不重做确定性操作
        body: |-
          Agent SHALL NOT 自行重做 CLI 已提供的确定性操作。

          - **CLI 提供原子转换**
            - Realization 需要 promotion、sync 或 archive
            - Agent 调用 CLI 而不手工模拟转换
        acceptanceCases: []
      - name: 负责优化范围与最终验证
        body: |-
          主 Agent SHALL 在必需 Review 前确认受托实现已提交、适用测试已运行通过，委派 Reviewer 审查 checkout 的当前 HEAD；可以按非冲突质量维度并行委派，并在取得全部有效结论后合并为一条 Review opinion。主 Agent SHALL 确定 Opt 委托范围、处理越界和契约问题，依据实际代码、证据、收益、成本与风险判断继续投入；优化前实现须通过 `full-change` Review。主 Agent SHALL 根据累计优化改动、行为保持与测试覆盖决定最终所需测试；保留改动必须独立 Review，按影响选择 full-change 或 incremental，全量测试不自动要求。已确认的当前 Change 原有正确性缺陷 SHALL 修复并对缺陷及影响执行 `supplemental` Review。必需的验证全部通过、证据适用、交付完整且无未解决的正确性或恢复问题后才可保存最终成功状态并完成；旧 Review 不证明后续改动，后续代码变化重新判断受影响验证。

          主 Agent SHALL 在收尾告知放弃优化的事项、原因及处理结果；中断更换写入者前确认旧 Opt 停止，无法确认归属或恢复可靠时不继续完成。Reviewer 输入或 HEAD 变化导致无法形成意见时修正委派、重新审查，不把该错误当作实现 FAIL。

          通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。
        acceptanceCases: []
      - name: 按用户意图修改项目配置
        body: |-
          Agent SHALL 将用户明确提出的长期配置要求或上下文明确的配置修改写入当前项目对应配置项，不重复请求同一内容的保存授权；仅本次要求不得升级为长期设置，范围不明时先澄清。模型自行提出或推断的习惯未经用户确认不得持久化。

          修改前 SHALL 按 common 入口读取项目根 reference `.xirang/references/configuration/edit.md`，先查字段定义与说明，优先更新已有项，不另存同义个人偏好。没有对应能力时说明限制，不造无效键。修改 SHALL 保留无关用户内容，不通过直接改 configVersion 跳过迁移；配置修改须符合当前角色授权，Reviewer 保持只读。

          修改后 SHALL 重新读取适用有效配置并核对，完成必要配置校验，简短报告字段、前后值、影响操作与生效时机；不必展示整份 check。用户可直接编辑，也可委托 Agent 处理缺失文件或按完整项目配置模板修复损坏的原文件，并在修复后运行 `xirang config check`。CLI 不承担恢复；不为修复另设命令、文档或工作流程。context 读取出错不得被冒充为成功，也不得成为无法获取诊断/编辑指导的循环门禁。无文件监听或自动 session 刷新。

          - 在 Definition 加载深度配置语境中，“以后默认展开三层”：更新 definitionDepth 为 3；“这次展开三层”：仅本次读取；“改成三层”且正在讨论配置：更新对应字段。此处“展开”不表示裁剪树或浏览器状态。
          - 已有隔离配置项时，用户提出默认 worktree：更新 apply.defaultIsolation，不另写同义个人偏好。
        acceptanceCases: []
  element:agent-prompt-guidance:
    declaration:
      identity: agent-prompt-guidance
      kind: element
      parent: references-home
      title: 质量协作指导
      definition: 质量协作指导是 Apply、Quality 与 Archive 共用的工作协议表达。它独立承载基于证据的角色委派、Review/Opt/Seal 交付、诊断消费及 Git 恢复指引，使主 Agent 和内部角色按各自职责协作；角色完整定义由内部 Agent 制品承担，CLI 记录格式由确定性操作约束。
    sections:
      - name: 共享 quality gate 指引片段
        body: |-
          质量协作指导 SHALL 从统一协议源交付 Review、Opt 与 Seal 的 schema、委派及持久化边界。通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

          Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          Reviewer、Optimizer 的完整角色与判断标准由内部 Agent 制品承担。Apply 进行质量委派时 SHALL 委派独立角色、提供真实依据并等待完整结果，不以内联或主 Agent 自评代替独立委派。工具 API 语法由适配承担；示例与实际 schema 一致。

          - 用户不执行 Opt：如实记录未运行理由，仍满足基线、适用后续 Review、验证与 Seal 门禁；默认流程不得以实现者自评省略独立发现。
          - 交付仍有未解决问题：协调者处理修正或恢复，不推断已完成。
          - 默认交付的 Archive 只确认有效 Quality 记录中 Seal commit 对象存在；其他归档门禁独立。明确 quick 时不伪造证据，放弃时不进入此质量流程。
        acceptanceCases: []
      - name: Archive 模板未收口恢复路径
        body: 普通归档缺少 Seal 或其 commit 不可解析时，Archive SHALL 给出具体诊断并指引主 Agent 返回 Apply，不能代做质量审查或推断中断的 Opt 已完成。显式 quick 或放弃不以缺少 Seal 阻塞，结果不得声称 Quality 通过。
        acceptanceCases: []
      - name: Quality 模板 CLI 错误恢复指南
        body: 提示词 SHALL 根据 CLI code 与诊断修正输入或补齐真实 Review/Opt opinion 与 Seal commit，不伪造意见或删除历史。Reviewer 从实际 checkout 的 HEAD 确定审查 commit；CLI 写入时 commit identity 无效不得猜测另一提交替代已评估状态，应交回重新委派。v4 及更旧 `.quality.json` 与旧质量格式不迁移或重写，文件原样保留并明确报不支持；Seal commit 存在不表示当前 HEAD/工作区与之相同。
        acceptanceCases: []
      - name: 提供可选失败诊断 reference
        body: 系统 SHALL 提供共享的优化失败诊断 reference，供主 Agent 与 Opt 依据 Git history 和实际证据定位问题。局部原因明确时可修正或撤销并验证；合并问题无法定位时可拆分或采用更合适方法；恢复不可靠时停止并交回主 Agent。Reference 不要求 Quality checkpoint、整批 reset/clean 或持久化方向队列，并经显式生成清单管理。
        acceptanceCases: []
      - name: 从契约出发的行为检查
        body: |-
          Apply 与 Reviewer SHALL 从首次实现、首次修正和首次审查起使用同一套保证检查标准：

          - 以每项契约保证从用户起点出发的可观察结果为准；契约对不同情况要求不同结果时，分别核对各自的区分条件与结果。
          - 分析实现实际采用的机制，在 Contract、design 决定与项目声明的支持环境所覆盖的范围内，逐项列出可能使该保证失败的情况，覆盖四个维度：依赖该保证的每个入口；所接受输入的每种来源与形式；中断、部分完成或重复执行的操作可能留下的每种状态；每个受支持的运行环境。覆盖范围外的情况不要求证据，也不逐条写排除理由；design 中只有设计决定是情况来源，实现策略、背景、否决方案与风险说明不是。
          - 覆盖某项保证需要对外部格式或自然语言的特性做组合枚举、而不能落到有限的入口、输入形式、状态与环境上时，其覆盖范围无边界，无法被完整处理：不逐例枚举，而是提出有界读法作为范围问题交用户裁定，裁定前按有界读法判定。入口多、环境多不构成无边界，仍须逐项列全。
          - 措辞存在多种合理读法时，按其明确承诺的读法判定，较宽读法作为范围问题交用户裁定，不自行取最严读法。
          - 纳入的每种情况都须有证据，且该证据在这种情况被破坏时会失败。只验证顺利路径、只验证触发本次检查的路径，或以各步骤分别通过代替连续结果，都不满足本标准。

          同一提示词片段 SHALL 仅供 Apply 和 Reviewer 使用。Apply 在 Implementation Discipline 前取得它，Reviewer 在输入与 HEAD 检查后、独立审查前取得它。片段只给出上述维度、覆盖范围与完成标准，不列举具体领域示例，避免把检查限定在示例类别内。两个工作面按预期行为、区分条件和可观察结果判断是否满足契约，不以提示词是否逐字相同判定。

          无边界覆盖的判据 SHALL 另作一个共享片段，由上述保证检查片段引用，并同时供 Propose 约束其写出的保证范围；Apply、Reviewer 与 Propose 使用同一判据，各自只追加本处的处理动作。该判据片段同样不列举具体领域示例。

          - **默认配置须连续可用**
            - 新项目生成默认配置，配置检查也单独通过
            - 只有把实际生成的配置作为配置检查的输入并通过，才证明该保证成立；两个孤立成功不满足标准

          - **共享同一保证的入口一起核对**
            - 保证为“来源路径不经过符号链接”，覆盖、复制、校验与提升四个入口都依赖它
            - 清单列出四个入口及路径的每一级目录；只修复快照路径上的符号链接、未核对祖先目录，不满足标准

          - **未声明的环境不是必查情况**
            - 保证为“partial 独立检出可复现自查依据”，项目上下文只声明 macOS、Linux、Windows 三个平台
            - `core.filemode=false`、`.git/info/attributes` 覆盖与 POSIX 非 UTF-8 文件名不在 Contract、design 决定或声明的支持环境中，不是必查情况；“可复现”是否包含它们若存在多种合理读法，作为范围问题交用户，而不是判为缺陷

          - **无边界覆盖**
            - 保证要求从任意损坏的 YAML 中诊断仍可确定的旧引用，或要求静态测试拦住提示词的任意同义改写
            - 覆盖需要组合锚点、别名、合并与标签等 YAML 特性，或组合自然语言的表达方式，无法列完；检查提出有界读法（如“损坏时只报告 `CONFIG_UNREADABLE`”）交用户裁定并据此判定，不逐个枚举组合反例

          - **有界覆盖照常列全**
            - 保证为合法的 v1 配置升级到 v2、损坏时只报告 `CONFIG_UNREADABLE`，或 `update` 刷新全部 24 种已配置工具的受管工作面
            - 输入形式与入口有限，即使数量多也逐项列出每种情况，不作为无边界覆盖交用户
        acceptanceCases: []
  element:agent-tool-integration:
    declaration:
      identity: agent-tool-integration
      kind: element
      parent: project-tooling-configuration
      title: Agent 工具集成选择与维护
      definition: Agent 工具集成选择与维护是 CLI 中为所选 Agent 工具选择、安装、刷新与同步生成制品的元数据能力。它维护各工具的 skillsDir/agentsDir/agentFormat 路径元数据与 workflow 引用的显式工具表面调用语法，使生成与更新行为在支持平台上保持一致。
    sections:
      - name: 声明工具路径元数据
        body: |-
          Agent 工具集成 SHALL 为每个受支持工具声明 skills 生成路径、subagent artifact 路径与格式等元数据。

          - **查询工具元数据**

            - 系统按 tool ID 查找工具条目
            - 支持 skills 的工具暴露 `skillsDir`，支持 tool-native subagent artifact 的工具暴露 `agentsDir` 与 `agentFormat`

          - **不支持的工具**

            - 工具未声明所需元数据
            - 对应生成行为明确失败或跳过，不使用回退猜测
        acceptanceCases: []
      - name: 使用显式工具表面调用语法
        body: |-
          工作流调用提示 SHALL 只介绍全新安装后实际提供的 skill 入口。按 `workflowId` 识别已登记的阶段，从同一条目显式读取 `skillDirName`；不从阶段名拼接或猜测 skill 名称。

          Codex 使用 `$<skillDirName>`、Claude Code 使用 `/<skillDirName>`、Pi 使用 `/skill:<skillDirName>`。这些是工具调用 skill 的原生写法，不代表 Xirang 安装独立命令文件。没有已确认原生快捷语法时（包括 OpenCode），提示使用具名 skill，不依赖旧安装留下的 command 文件。

          通用工作流文档 SHALL 使用实际 skill 名称或自然语言请求；工具安装说明列出交付路径，不将旧命令目录列作安装目标。
        acceptanceCases: []
      - name: 跨平台路径处理
        body: |-
          Agent 工具集成生成的路径 SHALL 使用 Node.js path APIs 构造，不硬编码路径分隔符。

          - **Windows 路径**

            - 在 Windows 上构造 skills 或 agents 路径
            - 使用 `path.join()` 且结果与 Unix 平台逻辑一致
        acceptanceCases: []
  element:agent-workbench-projection:
    declaration:
      identity: agent-workbench-projection
      kind: capability-specification
      parent: project-tooling-configuration
      title: Agent 工作面投影与同步
      definition: Agent 工作面投影与同步是息壤按工具能力交付可用工作指导的能力。它按交付对象区分公共与阶段 skills、内部 Agent 制品和共享 references，并承担跨对象的登记、工具适配、确定性生成、受管同步与一致性验证；具体角色执行和用户语义决策由对应 Agent 承担。
    sections:
      - name: Scope and Non-goals
        body: Agent 工作面投影与同步 SHALL 按 tools 能力交付公共/阶段 skills、内部 Agent 制品和共享 references，并承担跨制品的登记、确定性生成、受管同步及一致性验证。具体角色执行、用户设计判断和项目实现由对应 Agent 承担。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          工作面 SHALL 从统一登记按工具能力生成各类指导，并在同步中保持内容一致性、用户边界及文件长度约束。

          #### 统一登记与交付

          setup/update SHALL 使用同一清单和共享生成流程交付 common、六个阶段 skills、适用内部 Agent 制品及 references。阶段 ID 与 skill 名称/目录对应为 propose→xirang-propose、explore→xirang-explore、apply→xirang-apply-change、archive→xirang-archive-change、build→xirang-build、snack→xirang-snack，每个阶段登记一次。common 是公共入口，Reviewer/Optimizer/Experimenter 是内部角色，不形成额外阶段；成员不由 profile 选子集，不生成平行 command 工作面。

          受管新增、覆盖、替换和删除 SHALL 按显式登记名称及受管依据定位，保留用户文件，不按前缀、glob 或名称模式猜所有权。工具能力、安装路径和格式由显式元数据提供；跨平台通过路径 API 定位逻辑等价的文件。

          工具特有改写 SHALL 在共享管线按制品类型、适用条件、阶段和优先级确定性执行。支持 skills 的工具直接生成 skills，skill 变换不调用 command adapter；生成入口不独立实现隐式改写。

          #### 内容分工与一致性

          common SHALL 提供 Philosophy、统一语义依据、identity 基本约束、阶段选择、加载复用、配置使用规则及 context 查询。用户可从 common 选择阶段，也可直接进入阶段并补齐 common；保留已选阶段，不循环加载。阶段 skills 承担各自入口和推进，内部角色制品承担完整角色定义，references 承担完整专项指导。

          内置 references SHALL 唯一交付于项目根 `.xirang/references/<组>/<名>.md`，各工具目录不复制内容。配置 Agent 工具的工作面使 Apply 与适用的 Reviewer 制品按工作条件指向同一项目根的诊断和代码退役 reference；受管交付不表示在阶段或角色入口预读。语义写作、默认分解方法、方法编写、测试质量、配置修改、Design Record 和 Quality 指导各有唯一来源。动态数据分别通过 config project、status --change、quality status 查询；静态复用不取消模型、Record、配置、Git 或 Quality 的适用状态检查。

          同 Agent、同项目、当前仍有效可用的指导可复用，新 Agent、上下文丢失或指导变化时重读，不无条件预加载全部指导。配置修改 reference 为 `.xirang/references/configuration/edit.md`，common 在用户修改请求时引导加载。更新保留项目方法、用户文件及显式 decomposition 值。

          同一规范内容的工具投影 SHALL 行为等价，源模板与生成面同步。验证检查工作流登记、目录、导出、入口、公共依赖、读取路由、停止条件、权限和交接；普通散文或标题顺序不替代行为依据。

          #### 文件长度

          生成的每个 workflow SKILL.md SHALL 不超过 20,000 个字符，每个 reference 不超过 12,500 个字符。字符按 Unicode 码点计数，逐文件计算、覆盖所有已定义工具变体。超限诊断按文件与变体报告实际字符数、限值和超出量，按字符数降序；同文件同长度变体合并，不同长度分别列出。拆分/精简保持协议及可达入口，长度通过不证明行为改善。

          公共和阶段工作面 SHALL 从同一阶段登记交付 stageRules 的作用域与当前阶段查询入口；只查询本阶段，不把规则复制进内部角色或模型。受管生成继续按显式名称登记替换，在 Windows、macOS、Linux 上保持相同阶段规则语义。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: 生成与同步 SHALL 对工具配置和能力定义不匹配给出可操作错误。未支持内部 Agent 制品的工具不生成该类型，但仍交付支持的 skills/references，Project Build 不因缺少 subagent 制品受阻。未登记或缺少受管依据的用户文件不得删除或覆盖；同名不构成所有权。不可用或失效指导不能凭已加载的历史记录替代，应重新取得所需内容。超限文件须明确报告，不能以目录总字符数掩盖单文件问题。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。
        acceptanceCases:
          - name: 统一固定工作面
            body: 对同一工具配置执行 setup/update，得到 common 和六个精确 skill 名称，包括 xirang-apply-change、xirang-archive-change；支持内部 Agent 的工具另有三个角色，入口均可解析。
          - name: 工具变换与用户文件
            body: 同输入及工具定义生成同内容；匹配变换不影响其他工具。目录中同名非受管用户文件保持原样，自定义 decomposition 值不变。
          - name: Reference 唯一与按需加载
            body: 普通读取配置直接使用 common；用户要求修改时加载项目根 edit reference。各工具均定位同一个可读 reference，不产生目录内副本。
          - name: 独立文件限值
            body: skill 为 20,000 个字符，reference 为一行 12,500 个字符时均通过；在该 reference 末尾再加一个字符，只报告 reference 超限 1 个字符，不把两文件相加。
          - name: 变体分组
            body: Explore 的 default/claude/codex 均为 20,341 个字符时合并报告，超限 341 个字符；Propose 的 claude/codex 为 20,404、default 为 20,380 个字符时分别报告超限 404 与 380 个字符。
          - name: 不支持内部 Agent 的工具
            body: 工具只支持 skills：仍交付公共和阶段指导，Build 可通过 Candidate 编写、校验、确认与提升推进。
          - name: 跨平台阶段规则入口
            body: Windows 与 POSIX 的工具目录分隔符不同，但生成的六个阶段均查询各自 stageRules.<阶段>；工作面按平台路径 API 定位，用户自定义未登记文件不受修改。
      - name: 指导源文件与组装
        body: |-
          息壤交付的静态指导正文 SHALL 以随安装包发布的 Markdown + YAML frontmatter 源文件维护，代码只负责读取与组装，不内嵌正文。源文件位于安装包 `guidance/` 下：`skills/<skill>.md` 对应 common 与各阶段 SKILL.md，`agents/<agent>.md` 对应内部 Agent 制品，`references/<组>/<名>.md` 一一对应交付的 `.xirang/references/<组>/<名>.md`（含 `artifacts/` 下各制品写作指导），`fragments.md` 集中多处复用的短片段并按名称区分。一份交付文件对应一份源文件；只用一次的内容直接写入使用它的源文件；frontmatter 承载名称、描述等结构化信息。

          正文 SHALL 以单独成行的命名占位（如 `{{model-context-entry}}`）引入共享片段或程序生成内容，名称经代码中的显式清单解析为 `fragments.md` 中的片段或生成函数；不使用 HTML 注释或路径 include 表示引用。必须与代码保持一致的内容（如 Quality 命令的参数与输入形状、阶段表）SHALL 由程序生成，不另建源文件。源文件 SHALL 以 Node.js path API 相对安装包根定位，在 Windows、macOS、Linux 上一致。

          - 源文件引用清单中不存在的占位名：生成失败，报告源文件与占位名，不交付含未解析占位的内容。
          - 清单中某条目未被任何源文件使用：一致性验证报告该条目。
          - 交付正文引用的 `.xirang/references/` 路径不在交付集合中，或某份交付 reference 未被任何 skill、内部 Agent 制品或 reference 引用：一致性验证报告该路径或 reference。
          - 源文件缺失或不可读：报告该源文件路径，不以空内容代替。
        acceptanceCases: []
  element:agents:
    declaration:
      identity: agents
      kind: element
      parent: participants
      title: Agents
      definition: Agents 是可代表息壤推进 Realization 的执行主体。它们理解 Semantic Model 与项目证据，形成或调和 Change，实现 Change，组织独立评估，并在用户授权下推进模型构建与 Change 收束；Agents 分为 Agent 与 Internal Agents。
    sections:
      - name: 理解语义与项目证据
        body: |-
          Agents SHALL 理解 Semantic Model、Change、用户决策与项目证据，并以其作为推进依据。

          - **判断下一步行动**
            - Agent 接手 Realization
            - 它先读取适用语义与证据
        acceptanceCases: []
      - name: 形成或调和 Change
        body: |-
          Agents SHALL 按适用 Formation Path 形成或调和 Change。

          - **Change 尚未形成**
            - 用户意图或已有实现需要规范化
            - Agent 使用 Intent-first 或 Implementation-first Path
        acceptanceCases: []
      - name: 实现 Change
        body: |-
          Agents SHALL 将已形成 Change 落实到项目。

          - **Change 进入 Implementation**
            - Change 已完成 Formation
            - Agent 依据 Expected Semantic Model 修改项目
        acceptanceCases: []
      - name: 组织独立评估
        body: |-
          Agents SHALL 组织对项目结果的独立评估。

          - **Apply 产生项目状态**
            - 当前实现可供验证
            - Agent 委托适用 Internal Agent 评估
        acceptanceCases: []
      - name: 经授权推进构建与收束
        body: |-
          Agents SHALL 仅在用户授权下推进 Semantic Model Build 与需要授权的 Change 收束事项。

          - **授权尚未获得**
            - 下一状态转换需要用户确认
            - Agent 暂停推进并请求授权
        acceptanceCases: []
      - name: 分为两类协作身份
        body: |-
          Agents SHALL 分为 Agent 与 Internal Agents。

          - **分配执行与判断**
            - Realization 同时需要编排和独立评估
            - 分别由 Agent 与 Internal Agent 承担
        acceptanceCases: []
  element:apply:
    declaration:
      identity: apply
      kind: element
      parent: change-implementation
      title: Apply
      definition: Apply 是 Change Implementation 中落实 Change 项目改动的活动，独立承载按 Expected Semantic Model、Change Plan 与当前状态实施普通项目工作及处理相应修正。存在 tasks.md 时按执行与验证安排推进，并将结果交给 Verify；优化阶段集成受托 Opt 的实施与主 Agent 的最终验证编排，不承担逐方向选择协议或模型同步归档。
    sections:
      - name: 以 Expected Semantic Model 为目标
        body: |-
          Apply SHALL 以 Expected Semantic Model 为项目目标状态。

          - **开始 Change Implementation**
            - 当前模型与 Delta 可推导 Expected Model
            - Apply 依据该目标判断实现工作

          Apply SHALL 从首次实现和首次修正起，按完整用户承诺而非已有实现或测试确定预期。从用户起点追到可观察结果；对契约要求不同结果的入口，分别核对区分条件及其结果。
        acceptanceCases: []
      - name: 落实全部项目改动
        body: |-
          Apply SHALL 结合 Change Plan 与当前项目状态落实 Change 要求的全部项目改动。

          - **Change 含多个影响面**
            - 实现尚未覆盖全部目标语义
            - Apply 继续直到完整落实
        acceptanceCases: []
      - name: 遵循现有 Tasks 安排
        body: |-
          当 `tasks.md` 存在时，Apply SHALL 以其中与用户对齐的目标和验证方向推进，遵守用户明确要求的先后次序；对未指定顺序的目标 SHALL 根据当前代码与测试现状安排实施顺序、文件、测试动作、层级、命令和具体操作。Apply SHALL 不以这些现场判断修改已确认的目标语义或业务时序。

          - **Change 具有目标任务**
            - Apply 开始执行
            - 先读取目标 Contract 与 Plan，再确定实际实施与验证方法

          - **用户指定目标顺序**
            - 任务排列及 Plan 明确目标 A 须先于 B
            - Apply SHALL 在 A 完成后推进 B
        acceptanceCases: []
      - name: 处理 Required Corrections
        body: |-
          收到任一 Review 意见时，Apply SHALL 先把该轮全部未裁定的范围问题（QUESTION）一次交用户裁定，说明各读法、后果与推荐，不自行定夺；恢复时若当前上下文不含完整意见，则从 Quality 历史还原其 findings，结合已确认裁定和修订结果核对，未完成前不开始修正、Opt 或 Seal；裁定作为设计变更处理，采用较宽读法时新增的承诺情况并入 Required Corrections。

          收到 Required Corrections 时，Apply SHALL 把 findings 当作证据而非处方：对每条 finding 写出受影响的用户可观察结果，在该保证的覆盖范围内找出其他条件成立时单独出错仍导致错误结果的条件，以这些反例核对送审前的保证清单与现有证据，再确定修正范围；并说明该保证为何没守住：清单未列出该情况、列出的证据没有测出、后来的改动破坏了它、需求本身变化，或该保证的覆盖范围无边界；属于覆盖范围无边界时，先按共享保证检查把范围问题连同有界读法交用户裁定，再确定修正。与 finding 归因不同时，须证明新的归因能解释原故障。修正范围由契约和已证实的原因界定，而非以 findings 清单为限。完成修正后，对修正影响的每项保证重新自查，形成新提交，才交付完整独立 Review。同一保证再次失守时按恢复纪律处理；仅需裁决意图或范围时才交回用户。目标和修正进度由主 Agent 按需更新，Reviewer 与 Quality CLI 不自动修改任务文件。Opt 引入的问题按证据修正或撤销；基线漏掉的本 Change 缺陷经修复后须独立针对性审查。
        acceptanceCases: []
      - name: 产出可独立评估的项目状态
        body: |-
          Apply SHALL 产出可交由 Verify 独立评估的项目状态。

          - **一轮 Apply 完成**
            - 当前修改已完成
            - 项目状态可供 clean-context Review
        acceptanceCases: []
      - name: 提供可复现证据
        body: |-
          Apply SHALL 为当前项目状态提供可复现证据。

          - **状态交给 Verify**
            - Apply 声明当前实现可评估
            - Verify 可取得证明目标行为的证据
        acceptanceCases: []
      - name: 集成受托优化执行
        body: |-
          通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。

          Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

          优化修改不自动重复普通 Apply 任务循环；代码历史和恢复由 Git 承载，Quality SHALL NOT 创建代码 checkpoint。
        acceptanceCases: []
      - name: 实现取舍与维护质量
        body: |-
          Apply SHALL 选择使职责与控制流清晰、使修改集中于相关位置的抽象与代码组织，避免增加对当前实现没有具体收益的结构。合理的提取、增加、合并或删除抽象均可；不以文件、函数、层数或代码行数直接判断优劣，也不为假想未来扩展增加结构。

          实现纪律 SHALL 保留对删除不必要代码、使用标准库或平台能力及直接表达的偏好。

          Apply SHALL 选择能完整兑现目标的高效实现，不以改动量最小为目标。缺陷修复须定位并消除原因，重跑暴露故障的检查，并验证契约要求的受影响行为；原反例转绿本身不能证明修正完整。

          Apply SHALL 在诊断缺陷或意外失败时核对契约、区分故障暴露处与应修复处；偶发失败的单次成功重跑不作为已修复的结论。目标移除行为或替换实现而需检查旧路径职责时，在选择方案前区分应退役的专用实现和仍需保留的职责。已移除承诺的专用实现必须在本次 Change 内退役；既有用户数据未获明确处置授权时保持不动。
        acceptanceCases: []
      - name: 进入前确认绑定记录已落实
        body: |-
          Apply SHALL 以整个 Change 为单位开工：Change 中仍有影响目标的未决决策时不开始实现，不支持先实现已就绪的局部目标而其余目标继续设计。每次进入 Apply，包括首次开始与中途暂停后恢复，SHALL 读取 CLI 报告的每份绑定记录覆盖状态，不重做覆盖检查。覆盖缺失或过期时 SHALL 在实现前停止并返回 Propose；相关范围发生 drift 时 SHALL 停止并先与用户解决设计；全部为当前且无相关 drift 时才继续实现。实现后、交给 Review 前不再重复该核对。Apply 中用户要求或裁定设计修改时，SHALL 先更新记录；改动局限于其点名的 Section 时，以 Propose 职责完成定点修订后直接继续 Apply，否则由 Propose 更新 Change 与覆盖后再重新进入 Apply。

          - **记录在暂停期间被修订**

            - Apply 暂停后用户在 Explore 修订了绑定记录 r1，恢复 Apply
            - status 报告 r1 过期，Apply 不继续实现，先回 Propose 更新 Change 并重新记录覆盖。

          - **无关归档不阻塞**

            - 暂停期间另一个 Change 归档，只修改了与 r1 相关范围无关的 Element
            - 恢复时 r1 仍为当前，Apply 继续。

          - **相关范围被修改**

            - 暂停期间另一个 Change 归档修改了 r1 覆盖位置所在的 Section
            - Apply 停止并先与用户确认设计前提是否仍成立。

          - **没有绑定记录**

            - Change 没有绑定记录
            - 入口核对不阻塞，按既有准备流程继续。
        acceptanceCases: []
      - name: 送审前按保证自查
        body: |-
          首次进场时，Apply SHALL 从目标 Contract 及其 Acceptance Cases 独立列出本次 Change 的承诺，包括未被 Goal 或修正项点名的承诺。每项写明条件、入口及预期可观察结果；实现可满足一个结果却违反另一个时分别列出。主题名可用于分组，但不能充当承诺。恢复时对照当前目标核对同一清单，只补遗漏或更新已变化的项。关联已有证据；缺证据时写明应检查的入口与结果，不据此断言缺陷。

          动手前独立识别可能遗漏的情况；修后用原先暴露问题的案例验证修复，并检查原行为应保持的相邻情况。追踪依赖同一承诺的其他入口、调用方和工作流；不同实现路径分别验证，已有证据只有覆盖同一路径和结果才可复用。分别说明发现的问题与已验证的修复。交审前回看目标 Contract 查漏，再按清单核对累计实现。

          每次请求 Review（包括可选的提前部分审查）前，Apply SHALL 按共享的保证检查标准分析实现机制，在对话中展示受审工作建立或影响的每项保证、Contract、design 决定和项目声明的支持环境所覆盖的失败情况及其证据；每项证据应能检出该情况失守，范围外情况不列、不要求逐项说明理由。清单只出现在对话中，不写入 `tasks.md`、`design.md` 或其他文件；不规定表格等呈现格式。自查发现确有问题的情况时，Apply SHALL 先自行修补并再次自查，直到自己看不到问题才送审，不依赖 Reviewer 逐轮发现。

          - **自查发现问题先修补**
            - 清单中“受管祖先目录是符号链接”这一情况没有能失败的证据，补测后确认实现会经过该链接
            - Apply 修复并重新自查，验证范围内的情况均有能检出失守的证据才送审
        acceptanceCases: []
  element:apply-role:
    declaration:
      identity: apply-role
      kind: element
      parent: agent
      title: Apply Role
      definition: Apply 是 Agent 落实 Change 所描述项目改动的工作身份，独立表达写入普通实现、遵循任务安排与处理修正的责任。它以 Expected Semantic Model 为目标，结合 Change Plan 和当前状态推进；在优化集成中由主 Agent 委托 Opt 执行、判断后续投入与最终验证，不替代独立 Reviewer 或执行模型同步归档。
    sections:
      - name: 写入项目实现
        body: |-
          Apply Role SHALL 在 Change Implementation 范围内修改项目文件。

          - **Apply 识别待落实改动**
            - 当前状态不符合 Expected Semantic Model
            - Agent 写入实现所需修改

          Apply Role SHALL 对实现与验证范围负责：采用能兑现完整目标的高效方案；修正缺陷时定位原因并验证实际影响，不以通过单个反例代替交付。

          Apply Role SHALL 按需使用共享诊断和退役指导，依契约确定修复位置，不凭报错位置或绿灯认定原因。它负责使已移除职责不再由项目实现提供，同时保留有效职责；不将退役授权扩展到用户数据，遇需用户裁决的兼容或数据处置缺口时说明影响。
        acceptanceCases: []
      - name: 接收 Verify 返回事项
        body: |-
          Apply Role SHALL 接收普通实现 Required Corrections 并再次执行 Apply。优化中由主 Agent 安排范围和修正，Opt 受托执行优化与局部验证；主 Agent 可委托 Opt 或自行修复当前 Change 基线缺陷，修复后安排针对问题及其影响的独立 Review。

          主 Agent SHALL 对归因、修法、验证范围和提交负责；可以不同意 Reviewer 的归因，但须以证据解释原故障，不能自行推翻 FAIL。意图或范围需要裁决时交回用户，单纯更换实现方案由主 Agent 决定。
        acceptanceCases: []
      - name: 交付状态与证据
        body: Apply Role SHALL 将普通实现及可复现证据交付独立 Review；通过后默认委托干净上下文 Opt 只读发现，再决定授权组实施、重新独立检查或停止。协调者检查每批实际结果并提交保留改动，记录真实交付；累计未审改动必须独立 Review，按影响选择全量或增量，风险不免审。所需验证通过且证据适用后才完成 Seal。
        acceptanceCases: []
  element:apply-workflow:
    declaration:
      identity: apply-workflow
      kind: element
      parent: apply
      title: Apply Workflow
      definition: Apply Workflow 定义 `xirang-apply-change` 如何处理 Apply 的任务执行状态、task-level TDD 与 Quality 阶段门禁。它包含 pending Checks 的证据处理、`needs_review` 与 `needs_optimize` 状态分支，以及全部任务完成后的 clean-context 验证入口；它不定义 Phase 0 的执行主体、任务编排方式或临时实现材料。
    sections:
      - name: Apply 模板 SHALL 处理中间验证状态
        body: |-
          `xirang-apply-change` 技能模板 SHALL 对 `needs_review` 和 `needs_optimize` 状态提供正确分支，无缝进入相应 Quality 阶段。

          - **needs_review 状态进入 Review**

            - `status --change <name>` 返回 `state: 'needs_review'`
            - 模板 SHALL 指示 Agent 委托 clean-context Reviewer，并保存 commit-bound opinion
            - SHALL NOT 中断流程或要求用户手动触发

          - **needs_optimize 状态进入 Opt 处置与 Seal**

            - `status --change <name>` 返回 `state: 'needs_optimize'`
            - 协调者 SHALL 默认委托独立只读 Opt 发现机会，再决定授权实施或停止，记录真实交付并在满足累计独立 Review 后完成 Seal
            - SHALL NOT 强制 Opt 产生改动，也 SHALL NOT 中断流程或要求用户手动触发

          - **Dashboard 分类标签不声称完成**

            - Dashboard 展示 task 全部完成的 change
            - 分类标签 SHALL 显示为 "Tasks Done" 而非 "Completed Changes"
        acceptanceCases: []
      - name: Apply Phase 0 SHALL 执行 pending Checks
        body: |-
          每个目标或 Required Correction 均 SHALL 先对照适用 Contract 检查当前行为和已有测试，再依据目标级验证方向、代码和现有证据选择具体动作。行为或代码改变时，适用时在修改前取得行为未满足的可信证据，实施后重跑同一行为检查，不制造假 RED（如语法错误、错误路径或损坏 fixture）。修正缺陷时，除重跑触发检查，还须按契约验证受影响行为。只通过原检查不能作为完成依据。

          工作流按行为风险选择复用、修改、增加、删除或一次性验证。非运行时制品需要最终状态证据，不人为制造失败；配置、schema、生成模板、工作流和 Agent 指令模板默认有行为消费者，除非已有无消费者证据。适用验证通过后才更新目标或 Required Correction 的 checkbox，不把文件清单、命令和执行输出写回任务。
        acceptanceCases: []
      - name: Apply 完成时输出 archive 指引
        body: Apply 阶段在所有 task 完成且 Seal 通过后，SHALL 显式输出下一步操作指引，引导用户进入归档。Seal 返回有效且绑定 commit 对象存在时，apply SHALL 在汇总输出末尾给出 archive-ready call-to-action；指引 SHALL 引用 archive workflow 的工具适配 invocation，不在 workflow 模板 source text 中硬编码特定工具的 archive 调用语法。
        acceptanceCases: []
      - name: Apply 完成全部 Tasks 后统一进入 Change 级 Review
        body: |-
          `xirang-apply-change` workflow SHALL 将每个目标作为实施与验证闭环；单个目标完成 SHALL NOT 触发 Change-level Review、Optimization 或 workflow handoff。一组已完成目标满足提前部分审查条件时，主 Agent 可发起可选的 `partial` Review；它不是 Change-level Review，不切换阶段、不写入 Quality，也不替代全部完成后的 Change-level Review。全部未完成目标与 Required Corrections 完成后 SHALL 进入 Change-level Review；普通实现与基线 Review 产生的修正 SHALL 在 recovery 完成后重新接受 Change-level Review；Optimization 的累计保留改动 SHALL 在 Seal 前独立 Review，按影响选择全量或增量，允许累计多批后审查；Seal 证据缺口须补齐，基线缺陷修复必须针对性独立 Review，不强制每项优化重做整 Change Review。

          - **普通目标完成不提前切换阶段**
            - 一个目标的实际验证已通过并勾选
            - Apply SHALL 保持 Phase 0，直到全部目标与 Required Corrections 完成

          - **提前部分审查不改变阶段**
            - 一组高风险目标完成并提交，主 Agent 在独立检出上发起 partial Review
            - Apply SHALL 继续其余目标并保持 Phase 0；partial 意见不进入 Quality

          - **全部完成后统一 Review**
            - 所有目标与 Required Corrections 已完成
            - Apply SHALL 进入一次 Change-level Review

          - **修正后重新 Review**
            - 普通实现的 Review 或 Seal 失败产生 Required Corrections
            - recovery 完成
            - 修改后的 Change 状态 SHALL 重新接受 Change-level Review
        acceptanceCases: []
      - name: Apply 准备阶段按覆盖状态分流
        body: |-
          `xirang-apply-change` 的准备步骤 SHALL 在每次进入时（含恢复）从 `xirang status --change "<name>" --json` 读取每份绑定记录的覆盖状态，并在任何实现编辑前分流：覆盖为 missing 或 stale 时停止并返回 Propose；报告相关 drift 时停止并先与用户解决设计；全部为 current 且无相关 drift 时继续。模板 SHALL 指示用户在 Apply 中要求或裁定的设计修改先更新记录；改动局限于其点名的 Section 时，按 `.xirang/references/apply/design-revision.md` reference 完成定点修订后继续 Apply，否则由 Propose 更新 Change 与覆盖，然后重新进入 Apply。模板 SHALL NOT 在入口核对中自行重做覆盖检查，也 SHALL NOT 在交给 Review 前追加该核对；定点修订按 Propose 职责重新保存覆盖，不属于入口核对。

          - **恢复时覆盖过期**

            - 恢复 Apply，status 报告某绑定记录为 stale
            - 模板停止在实现前，指示回到 Propose

          - **覆盖均为当前**

            - status 报告全部绑定记录为 current 且无相关 drift
            - 模板继续既有准备与实现流程

          - **局部裁定走定点修订**

            - Apply 中用户对一个 QUESTION 裁定采用较窄读法，修改只涉及一个 Section
            - 模板记录裁定，按定点修订 reference 改写该 Section 并重新保存覆盖，随后继续 Apply，不进入 Propose 整份流程
        acceptanceCases: []
      - name: Worktree 隔离保留绑定记录
        body: |-
          首次选择 Worktree 隔离时，SHALL 将源工作区 status 列出的每份绑定 Record 纳入 Change 传递集合，不依赖 Git 是否将其列为变更或忽略。只复制属于目标 Change 的活动 Records。SHA-256 与状态验证 SHALL 覆盖这些文件；清理源工作区或开始实现前，重新查询源与 Worktree，逐项比较与源快照中的绑定文件名、覆盖及 drift 状态。不同则停止；目标没有 `records` 字段只表示空集合，不等于已验证。根据 Git 识别基准提交或源暂存区已跟踪、目前不存在的旧路径时，SHALL 优先用源暂存区对应条目的绑定判定归属，仅在没有该暂存条目时回查基准提交。确认为本 Change 的旧路径删除 SHALL 纳入传递与校验；可能相关但无法确立归属时先向用户询问。适用的 Record 路径变更 SHALL 在清理源或开始实施前提交至 Worktree，并确认旧路径已从提交树移除、参与提交的 Record 的暂存及提交 blob 和分别按待提交树与实际提交树属性得到的检出字节均与已核验来源一致，不使用当前工作区属性替代，提交后重新核对 Worktree 绑定集合、覆盖及 drift。若 Git 过滤使已跟踪路径没有暂存差异，仍以现有 HEAD blob 核对原始和检出字节；即使不需新提交也执行上述状态核对。不符时保留源工作区，不继续实施。`baseCommit` 保持原值；只在确认有可提交的 Record 路径变更时提交，排除在源工作区被忽略的未跟踪 Record 和无关改动；即使目标工作区未忽略这些 Record，也只复制并核对工作区字节，不暂存、不提交。按源基准、暂存条目、工作区字节及忽略状态建立快照，清理前再次核对。验证完成后，将本次已安全传递且在源基准或暂存区跟踪的路径在源暂存区与工作区恢复到源 HEAD（只在源暂存区的新增也须清理，目标已无的路径不必在 Worktree 重复暂存删除）。与源 HEAD 已一致的条目不修改；源基准和暂存区均无条目的文件，只删除已安全传递且未变的工作区副本。

          - **仅传递 Change 制品而漏传 Record**

            - 源有一份已绑定且 current 的 Record，Worktree 只有 Change 制品及其覆盖凭据
            - 两边的绑定集合不同，停止，不清理源也不开始实现；复制该 Record 后重新检查。


          - **隔离前已改名的跟踪 Record**

            - 源 HEAD 跟踪绑定的 `old.md`，隔离前用户改为 `new.md` 并重新记录覆盖
            - Worktree 传递 `new.md` 与 `old.md` 的删除，验证绑定集合后在源清理前提交路径变化。归档并合并后两个名称均不出现在活动目录，归档保存 `new.md` 的完整文本。

          - **隔离前改名、原绑定仅存在于暂存区**

            - 源 HEAD 跟踪未绑定的 `old.md`；用户暂存 C 的绑定后将其改为 `new.md` 并重新记录覆盖
            - Worktree 根据源暂存区的绑定确定旧路径归属，即使绑定状态差异不能暴露残留的 `old.md`，也传递并提交它的删除；源清理恢复其暂存区与工作区到原 HEAD，归档并合并后两个名称均不活动。

          - **源暂存区中的新增 Record**

            - 源 HEAD 不含 `r.md`，源暂存区及工作区都有该绑定 Record
            - Worktree 提交并核对 `r.md` 后，源暂存区和工作区中的 `r.md` 均被移除；归档与合并后没有活动副本。

          - **仅源工作区忽略的 Record**

            - 绑定 Record 被源 `.gitignore` 的未提交改动忽略，Worktree 的基准并不忽略它
            - 原始字节仍传递并核对，但任何实施提交都不暂存该 Record，也不携带无关的 `.gitignore` 改动。
        acceptanceCases: []
  element:archive-role:
    declaration:
      identity: archive-role
      kind: element
      parent: agent
      title: Archive Role
      definition: Archive 是 Agent 按用户决定编排 Change 交付或放弃留档的工作身份。它协调 CLI 消费门禁并执行状态转换，按实际结果报告；它不重判目标语义或替 CLI 写模型。
    sections:
      - name: 通过 CLI 编排 Closure
        body: Archive Role SHALL 在用户选择的模式下调用一次 archive，由 CLI 完成对应状态转换。交付前通过 `xirang status --no-quality` 查询制品，不提前读取或评估 Quality；默认 Seal 只由 Archive CLI 校验，quick 不声称 Quality 已通过。放弃时不因质量、制品或实现进度阻塞，提示实际文件进度并遵守确认；未指定目标时若有交互终端，由 Archive CLI 选择，否则向用户询问确切名称。不得手动写模型。
        acceptanceCases: []
      - name: 限定 Closure 制品处理范围
        body: Archive Role SHALL 原样保留被选 Change 及其已有证据。放弃后只报告留档位置与已知进度，不进入交付后的 Git 提交、合并或清理；已交付后的业务修改走新 Change。
        acceptanceCases: []
      - name: 不重新判定目标语义
        body: |-
          Archive Role SHALL NOT 重新判定 Change 的目标语义。

          - **Agent 编排已验证 Change**
            - Closure 消费 Semantic Delta
            - Agent 使用既有目标而不改写意图
        acceptanceCases: []
      - name: 不替代 CLI 原子转换
        body: |-
          Archive Role SHALL NOT 手工重做 CLI 提供的原子状态转换。

          - **Closure 需要改变规范状态**
            - CLI 提供对应确定性操作
            - Agent 使用 CLI 而不直接模拟转换
        acceptanceCases: []
  element:change:
    declaration:
      identity: change
      kind: element
      parent: semantic-objects
      title: Change
      definition: Change 是承载一次项目演进意图的语义对象，独立建模以使目标变化能够相对于当前 Semantic Model 被形成、实现、验证和收束。它包含规范性的 Semantic Delta 与辅助性的 Change Plan，不包含应用后的稳定 Semantic Model 或负责落实变更的 Realization 过程。
    sections:
      - name: 由 Delta 与 Plan 共同组成
        body: |-
          每个 Change SHALL 包含规范性的 Semantic Delta 与解释意图和路径的 Change Plan；Semantic Delta SHALL 与当前 Semantic Model 共同唯一确定 Expected Semantic Model。

          - **编译 Change**

            - Agent 或 CLI 评估一个活动 Change
            - 系统从当前模型和 Semantic Delta 推导唯一目标状态，并用 Change Plan 辅助执行
        acceptanceCases: []
      - name: 以 Delta 为规范依据
        body: |-
          当 Change Plan 与 Semantic Delta 冲突时，系统 SHALL 以 Semantic Delta 为目标语义依据。

          - **Plan 与 Delta 不一致**

            - Change Plan 描述的目标与 Semantic Delta 不同
            - Agent 与 CLI 以 Semantic Delta 为目标语义且不使用 Plan 覆盖 Delta
        acceptanceCases: []
  element:change-closure:
    declaration:
      identity: change-closure
      kind: element
      parent: change-realization
      title: Change Closure
      definition: Change Closure 是结束活动 Change 的阶段：默认验证或显式免 Seal 的交付将 Delta 应用到正式模型并封存，放弃则保留未交付方案而不应用 Delta。它协调同一次调用的失败回滚，不替代质量评估或提供历史撤销。
    sections:
      - name: 原样归档 Change 制品
        body: |-
          Archive SHALL 在适用门禁通过后原样移动 active Change directory，SHALL NOT 创建、重算、校验或覆盖任何 View presentation artifact。绑定到该 Change 的 Record SHALL 在默认交付、`--quick` 与 `--abandon` 中随 Change 一起原样封存并离开活动记录；Archive SHALL NOT 检查这些 Record 的覆盖或落实情况，Record 落实由 Formation 与 Apply 入口保证。

          - **Change 不含持久化呈现结果**

            - 一个通过归档门禁的 active Change 不含 View presentation artifact
            - Archive 成功移动该 Change 且不创建额外呈现文件

          - **Change 含已有 legacy 文件**

            - 一个通过归档门禁的 active Change 含已有 legacy presentation file
            - Archive 随目录移动该文件并保持其内容字节不变

          - **绑定 Record 随 Change 封存**

            - Change 绑定 r1，r1 的覆盖结果已过期
            - 任一归档模式都将 r1 随 Change 原样封存，不因覆盖过期而拒绝或提示
        acceptanceCases: []
      - name: 收束模式与授权
        body: Change Closure SHALL 通过同一个 archive 入口结束活动 Change。默认交付要求有效 Seal；显式 quick 仅豁免 Seal，不被报告为 Quality 通过。两种交付均完整校验 Delta、目标模型与写入基线，保留未完成任务的继续确认；放弃则在任何进度下均可确认留档，只提示文件证明的已勾选进度，默认确认一次；回车或拒绝保持活动，--yes 代替交互而不隐藏提示。放弃不应用 Delta，也不触发实现回退、合并或清理。交付位于 archive 日期目录，放弃位于 archive/abandoned 日期目录，均原样保存，无需改写制品标记结果。
        acceptanceCases: []
      - name: 交付与失败边界
        body: |-
          默认交付和显式 `--quick` 交付（仅豁免 Quality Seal）SHALL 在同一次调用内应用 Delta 并原样归档，模型写入后移动失败则撤回本次写入，使 Change 保持活动。不维护跨进程恢复日志；强杀后的重试不保证修复此前遗留的改动。已成功交付后，后续修改从当前正式模型发起新的 Change；即使恢复旧行为，也以新差量保留期间其他 Change 的修改及归档历史。用户侧不提供撤销归档命令。

          两种交付 SHALL 与只读预览使用相同的 Section 解释，只对本次新增和修改的目标 Section 检查正文关键词；非法操作在写入前拒绝，不改 Formal、不移动活动目录。成功后 Formal 正文保留作者的 Markdown，归档仍原样保留 Delta。
        acceptanceCases: []
  element:change-formation:
    declaration:
      identity: change-formation
      kind: element
      parent: change-realization
      title: Change Formation
      definition: Change Formation 是 Change Realization 中形成完整 Change 的阶段。它在阶段内完成必要的审查与确认，并产出完整的 Semantic Delta 与 Change Plan；它可以通过 Intent-first Path 或 Implementation-first Path 完成。
    sections:
      - name: 产出完整 Semantic Delta
        body: |-
          Change Formation SHALL 产出完整 Semantic Delta。

          - **目标语义已明确**
            - Formation 完成
            - Delta 完整表达该 Change 的目标语义
        acceptanceCases: []
      - name: 产出适用的完整 Change Plan
        body: |-
          Change Formation SHALL 产出对所选形成路径完整且适用的 Change Plan。

          - **Intent-first Formation**
            - 实现尚未发生
            - Plan 包含意图、决策、执行与验证安排

          - **Implementation-first Formation**
            - 实现已经发生
            - Plan 包含意图与决策说明且不虚构 tasks
        acceptanceCases: []
      - name: 完成 Formation 审查与确认
        body: |-
          Change Formation SHALL 在本阶段内完成必要审查与确认。

          - **Change 存在未决目标语义**
            - 关键语义尚未确认
            - Formation 不得完成
        acceptanceCases: []
      - name: 选择 Formation Path
        body: |-
          Change Formation SHALL 通过 Intent-first Path 或 Implementation-first Path 完成。

          - **选择形成路径**
            - Agent 判断实现是否已经发生
            - 使用与事实相符的 Formation Path
        acceptanceCases: []
      - name: 形成可进入实现的 Change
        body: Formation 完成后，完整 Change SHALL 具备进入 Change Implementation 的语义依据，不授予实现权限。Intent-first Path SHALL 在用户明确授权实施且满足 Apply 入口门禁后落实 Change，不要求另行接受完整 Change。
        acceptanceCases: []
  element:change-implementation:
    declaration:
      identity: change-implementation
      kind: element
      parent: change-realization
      title: Change Implementation
      definition: Change Implementation 是 Change Realization 中落实 Change 并确认其结果的阶段。Agent 依据 Semantic Model、Semantic Delta 与 Change Plan 实施项目，并以独立 Review、Opt 机会检查及获授权的改进、主 Agent 的 Seal 声明形成进入 Closure 的质量依据。本阶段负责实现与验证，不更新正式 Semantic Model 或关闭 Change。
    sections:
      - name: 实现并独立验证目标状态
        body: |-
          Change Implementation SHALL 由 Apply 依据 Expected Semantic Model 落实项目，并由 Verify 使用独立判断与可复现项目证据确认完整性、正确性和一致性。普通实现完成后取得绑定已提交代码的独立 full-change Review，通过后默认由独立干净上下文 Opt 只读发现机会，协调者再授权行为保持的改进或停止；纯措辞裁定按 Quality 写入 clarification 后，以澄清提交为首次 Opt 基线并照常默认检查。每批保留改动由协调者提交并记录真实交付；无改动检查也记录 delivered，not_performed 只用于确未运行。Seal 前，累计保留的 Opt 改动须通过独立全量或增量 Review，风险只决定范围；通过后继续改动须重新审查，既有缺陷修复仍须针对性 Review。

          Quality SHALL 使用共享写入序号与 commit 关联检查 Opt 后 Review；允许受审提交为最后一次变更 Opt 的结果或其 Git 后继，Seal 绑定该通过审查的提交。clarification 只关联已通过审查的原提交与其措辞澄清提交，不构成独立 Review；基线 Review 仍关联原受审提交。主 Agent 声明 Seal 所绑定的版本可运行且预期通过适用测试。Quality 不保存代码快照、测试输出或工作区 fingerprint，不要求 Seal commit 匹配 HEAD 或工作区。只有基线 Review、适用后续 Review、明确 Opt 处置和 Seal 均满足时才具备默认交付归档的质量资格；quick 免 Seal 而不豁免模型与任务门禁。放弃留档不以完成实现为条件。
        acceptanceCases: []
      - name: 不在本阶段更新正式模型
        body: |-
          Change Implementation SHALL NOT 将 Semantic Delta 应用于正式 Semantic Model，也 SHALL NOT 关闭 Change。

          - **Verify 完成**：基线及累计改动所需独立 Review 已通过，Opt 已记录真实交付或确未运行的理由，Seal 已记录主 Agent 对按 Quality 规则确定的提交的声明；Change 获得进入 Closure 的资格，尚未同步或归档。
        acceptanceCases: []
  element:change-realization:
    declaration:
      identity: change-realization
      kind: element
      parent: realization-process
      title: Change Realization
      definition: Change Realization 是形成、落实并结束单次 Change 的过程。它通过形成和实现推进目标交付，以归档完成模型应用与收束；也允许用户在不继续推进时封存活动 Change，而不把未交付意图写入正式模型。
    sections:
      - name: 按形成、实现、收束推进
        body: Change Realization SHALL 在正常交付时推进形成、实现与质量评估，由一次归档完成同步与收束。显式 quick 免除交付的 Seal 门禁；任意阶段用户可放弃活动 Change，仅留档，不以此宣称实现或验证完成。
        acceptanceCases: []
      - name: 保持实现与模型一致
        body: 正常交付 SHALL 使语义模型表达已验证实现的目标状态。quick 应用通过模型校验的目标但不证明实现已验证；放弃不改变正式模型、不回退已有实现。
        acceptanceCases: []
  element:cli:
    declaration:
      identity: cli
      kind: element
      parent: interaction-surfaces
      title: CLI
      definition: CLI 是息壤的配置与确定性操作界面。它建立和维护息壤工作区、项目配置与所选 Agent 工具集成，提供模型与 Change 查询、状态管理、程序化校验、验证证据持久化及原子状态转换，并投影供 Agent 按需读取的工作指导、模板与 references。它负责可复现的操作和明确的结果与诊断，不替代用户授权或 Agent 的语义判断。
    sections:
      - name: 提供一致可复现的操作
        body: |-
          CLI SHALL 管理工作区、项目配置与 Agent 工具集成，并为 Realization 提供结构化查询、状态管理、静态工作指导与模板的文件投影、程序化校验、验证证据持久化和原子状态转换。有效配置、Change 制品及推进状态、Quality 详情 SHALL 分别可由 config project、status --change 与 quality status 查询；静态写作与推进指导 SHALL 由按需读取的 skill/reference 承载。

          Agent 需要查询、校验、同步、提升或归档时，CLI SHALL 对相同有效输入产生一致结果，并以明确失败语义拒绝无效操作。
        acceptanceCases: []
      - name: 保持 Agent 与 CLI 职责分离
        body: |-
          CLI SHALL 负责可确定性复现的操作，SHALL NOT 替代用户授权或 Agent、Reviewer、Optimizer 的语义判断。

          - **操作需要目标语义决策**

            - 输入不足以唯一决定目标层级或行为
            - CLI 报告问题而不创作或规范化语义
        acceptanceCases: []
      - name: 从已安装运行时启动嵌入式 LikeC4
        body: |-
          `xirang view` SHALL 在缺少 LikeC4 workspace 源码的部署安装中从随包发布的 LikeC4 dist 启动嵌入式浏览器服务，且 SHALL NOT 因缺少 workspace 源码或 tsx 而失败；在包含 LikeC4 workspace 源码的开发环境中，CLI SHALL 在任一 CLI runtime 包的源码新于其 dist 产物时以 tsx 从源码运行，否则 SHALL 使用 dist。

          - **生产安装后启动浏览器服务**

            - 用户通过 `scripts/build_and_install.sh` 全局安装 xirang 后运行 `xirang view`
            - CLI 从随包部署的 LikeC4 dist 启动嵌入式浏览器服务
            - 不因缺少 workspace 源码或 tsx 而失败

          - **开发环境 dist 陈旧回退源码**

            - 开发环境中任一 CLI runtime 包的源码新于其 dist 产物
            - CLI 以 tsx 从源码运行
            - 输出重建生产构建的提示

          - **开发环境 dist 同步使用构建产物**

            - 开发环境中所有 CLI runtime 包的 dist 产物均不陈旧
            - CLI 使用 dist 运行
        acceptanceCases: []
      - name: 配置 Web 监听地址
        body: |-
          `xirang view` SHALL 接受可选 `--listen <address>` 并将该地址传递给嵌入式 LikeC4 服务；未提供该参数时 SHALL 保持 LikeC4 的默认本地监听策略。

          - **从 Windows 访问 WSL 浏览服务**

            - 用户在 WSL 中运行 `xirang view --listen 0.0.0.0 --port 61000`
            - CLI 在启动前重新生成 LikeC4 缓存，并使服务监听 `0.0.0.0:61000` 以供 Windows 通过转发地址访问

          - **未显式开放网络接口**

            - 用户运行 `xirang view` 且未提供 `--listen`
            - CLI 不注入监听地址并保留 LikeC4 默认绑定行为

          - **自定义端口**

            - 用户运行 `xirang view --port 8080`
            - CLI 在端口 8080 启动浏览器服务
            - 输出服务器地址 `http://localhost:8080`
        acceptanceCases: []
      - name: 提供 Neovim Change 审阅投影
        body: |-
          `xirang show <change> --review --json` SHALL 只读编译当前 Semantic Model 与指定活动 Change，返回供 Neovim 审阅的结构化投影。有效 Change 的投影 SHALL 包含该 Change 四分区中实际存在的全部 Delta 源文件；每个源文件 SHALL 恰有一份对应的完整当前模型文件文本与一份完整 Expected Semantic Model 文件文本，并保留该模型文件中未参与变化的内容。源文件条目 SHALL 保留 entity、identity 与 operation 信息。投影 SHALL 包含 Change 中实际存在的 `proposal.md`、`design.md`、`tasks.md` 文本。模型两侧文本 SHALL 使用同一确定性序列化方式；Relationship Delta 文件对应完整关系容器。该模式 SHALL 返回有效性，警告与错误进入 stderr，且 SHALL NOT 写入模型、Change 或临时文件。

          - **读取有效 Change 投影**

            - 用户或插件运行 `xirang show sample --review --json`
            - JSON 按 Delta 源文件返回一组 source，每组包含该文件的 entries、单份完整 `before` 文本与单份完整 `after` 文本，以及存在的 Plan 文件内容、valid 状态；警告和错误进入 stderr
            - 同一 Delta 源文件中有多个 entries 时，仍只返回一份 `before` 与一份 `after`
            - 未变更的 Section 与其它文件内容继续包含在完整模型文件文本中
            - ADDED 对象在当前侧以空内容表示，REMOVED 对象在目标侧以空内容表示
            - 不存在的 Plan 文件不出现在 Plan 文件集合中

          - **Relationship Delta 文件含多条操作**

            - 一个 `relationships/<kind>.yaml` 包含同一关系容器中的多条 Delta 操作
            - 当前侧与目标侧分别返回完整关系容器内容，不只返回 Delta 中的关系条目

          - **Change 无效**

            - Change 编译不能形成有效 Expected Semantic Model
            - 以非零退出码和 stderr 诊断报告无效，且 SHALL NOT 将部分模型内容作为可审阅的有效目标返回

          - **保持普通 Show 输出不变**

            - 用户运行 `xirang show sample --json` 而未指定 `--review`
            - CLI 保留普通 Show 的请求数据与含义，警告和错误遵循统一 stderr 通道

          - **审阅投影不改变持久状态**

            - 用户或插件请求审阅投影
            - Semantic Model、Change 与 Plan 文件保持不变
            - CLI 不创建审阅 artifact 或临时文件
        acceptanceCases: []
      - name: 写回 Neovim 的目标模型微调
        body: |-
          CLI SHALL 提供独立的结构化操作，将 Neovim 提交的完整 Expected Semantic Model 文件文本转换为对应 Change Delta。该操作 SHALL 只应用 Element Declaration 的 `definition` 与其 Contract Sections 的变化；其它 Declaration 字段及其它实体的编辑 SHALL 被忽略，并在结构化结果中列出被忽略字段。CLI SHALL 保留同一 Delta 源文件中未受支持编辑影响的既有 entries，不得将模型投影原文直接覆盖 Delta 文件，也不得修改 Formal Semantic Model。

          写回 SHALL 在内存中生成候选 Delta 并编译、完整校验 Change；只有目标内容通过校验后才可原子替换对应 Delta 源文件。输入、解析、语义校验或写入失败时，原 Delta 文件 SHALL 保持不变，并返回结构化诊断。操作 SHALL 不执行并发版本冲突检查；多个成功写入以最后一次写入的受支持目标内容为准。

          - **写入 Element Definition**

            - Neovim 提交一个 Element 的 Expected 文件，且只改变 `definition`
            - CLI 写入携带完整目标 Declaration 的 `MODIFIED` Entry
            - 用户提交的 `identity`、`title`、`kind`、`parent` 等不支持字段 SHALL NOT 覆盖既有 Expected 值

          - **微调、增加或移除 Section**

            - Section 名称不变而正文或 Acceptance Cases 改变，包括删除其中一部分内容
            - CLI 写入该 Section 的 `MODIFIED` Entry
            - 用户新增一个 Section
            - CLI 写入 `ADDED` Section Entry
            - 用户删除整个 Section
            - CLI 写入 `REMOVED` Section Entry
            - 用户修改 Section 标题
            - CLI 写入旧标题的 `REMOVED` 与新标题的完整 `ADDED` Section Entries

          - **忽略不支持字段并保留受支持编辑**

            - 同一次提交同时修改 `definition` 或 Contract Sections，以及 `identity`、`title`、`kind`、`parent` 或其它不支持内容
            - CLI 只应用受支持的修改，并在 JSON 结果中报告被忽略的字段；不支持字段对应的 Expected 值保持原样
            - 若没有受支持的语义变化，Delta 保持不变且结果仍报告被忽略内容

          - **拒绝无效目标**

            - 候选 Delta 无法形成完整有效的 Expected Semantic Model
            - CLI 返回错误诊断且原 Delta 文件逐字节保持不变

          - **避免部分写入**

            - 候选通过完整 Change 校验后执行 Delta 文件替换
            - 替换失败或过程中发生写入错误
            - 原 Delta 文件保持完整，且不留下可被解析为活动 Delta 的部分内容

          - **跨平台定位与写入源文件**

            - Neovim 回传审阅投影给出的 Delta 源文件标识
            - CLI 通过 Node.js path API 将其解析到指定 Change 目录下的受控源文件；Windows、macOS 与 Linux 均不得因路径分隔符差异改变 containment 或定位结果

          写回成功且没有被忽略内容时，stdout SHALL 为空，退出码为 0；有被忽略内容时 stdout SHALL 返回 {"ignoredChanges":[...]}，不附 ok、changed 或空 diagnostics。失败 SHALL 非零退出并将结构化诊断写入 stderr，原有原子写入及无效输入保护保持。
        acceptanceCases: []
      - name: 统一结果与诊断通道
        body: |-
          整个 CLI SHALL 将 stdout 限于请求的数据或必须交付的结果，将警告与错误写入 stderr；成功以退出码 0 表达，失败以非零退出码及具体诊断表达。无返回数据且无警告的成功操作 SHALL 使 stdout 与 stderr 均为空，默认和 --json 模式均不得输出仅为确认成功的消息、{"ok":true} 或 {}。--json SHALL 决定有数据时的编码，诊断也 SHALL 使用结构化 JSON，不重复输出成功/失败 envelope。

          查询 SHALL 返回所请求的数据，包括有效的空查询结果；已知缺口作为状态查询的结果表达，不冒充命令执行失败。调用方需要继续引用的新身份、Quality revision 与 Candidate reviewDigest SHALL 作为必要结果返回。完整 Contract、snapshot 与 review projection 的请求范围 SHALL 完整保留，不自动摘要或截断。导出位置、completion script、反馈提交 URL 及必要的手工提交材料 SHALL 按其实际交付职责返回。

          CLI SHALL 保留 Semantic Model 的 identity 引用语义、Quality revision 的 CAS 语义及 Candidate reviewDigest 的精确内容绑定，不以输出精简移除这些机制。

          - 一次配置写入成功且无警告：文件完成写入，默认与 --json 的两条输出流均为空，退出码 0。
          - 查询没有活动 Change：返回可识别的空集合，退出码 0，不以空 stdout 代替查询结果。
          - 查询返回有效配置但发现被忽略的非法配置项：stdout 返回配置，stderr 返回对应警告，退出码仍为 0。
          - 写入输入非法：退出码非零，stderr 包含具体原因及适用定位；不在 stdout 再输出错误对象。
          - Quality 写入成功：返回新 revision，不回显刚提交的完整 opinion 或 success envelope。
        acceptanceCases: []
      - name: 保持非交互输出简洁
        body: 非交互调用 SHALL 不输出 spinner、加载进度、颜色装饰或成功装饰文本。真实警告、错误、必要后续凭据及显式请求的完整数据 SHALL 保留。显式请求详细信息时，输出 SHALL 仅展开该命令请求的范围，不因 --json 自动增加额外内容。
        acceptanceCases: []
      - name: 配置发现与只读检查
        body: |-
          CLI SHALL 从 setup 完成引导、顶层 help 及 config 命令提供项目配置入口；config 说明可独立于已初始化项目使用，config project 返回有效值，config check 详细检查并解释配置来源和作用范围。配置检查 SHALL 支持 JSON、聚合独立问题，错误返回 1，仅忽略字段警告返回 0；不修改文件，也不证明 Agent 已执行自然语言要求。

          只有 setup 创建项目配置。update SHALL 按有版本的完整迁移链演进已有文件，最近 10 次迁移操作支持范围外提示旧 CLI 分段迁移；缺失/损坏/非法版本或迁移失败不修复、猜测或部分写回。成功迁移原子提交内容与版本，明确清单清理陈旧项并提示，保留仍适用用户内容。必要配置引导与迁移改动提示属于使用结果，不作为泛化成功装饰；stdout SHALL 交付请求数据，stderr SHALL 交付警告、错误及必要引导。
        acceptanceCases: []
      - name: Semantic Delta 制品身份
        body: CLI SHALL 以 semantic-delta 统一标识内置 Change 制品定义中的四分区语义差量制品；状态、依赖与项目规则选择使用同一身份。config project --artifact semantic-delta SHALL 取得 rules.semantic-delta；只读查询不改写模型、Change 或配置。
        acceptanceCases: []
      - name: 命令帮助
        body: |-
          CLI SHALL 统一通过目标命令的 `--help` 提供命令帮助：`xirang --help` 显示顶层命令，命令组的 `--help` 显示其子命令，具体命令的 `--help` 显示用法、选项与输入要求。顶层与各命令组 SHALL NOT 注册 `help` 子命令，也不提供 authoring 等专用帮助入口。

          命令帮助 SHALL 只说明如何调用命令及其接受的输入，包括 CLI 会校验的条件；SHALL NOT 包含 Agent 何时执行某项工作、如何处理用户裁定或失败后恢复等工作流程指导，这些由 skill 与 reference 交付。

          - 用户运行 `xirang help` 或 `xirang help authoring semantic-delta`：报告未知命令，非零退出。
          - 用户运行 `xirang arch --help`：列出 arch 的子命令，不含 `help` 子命令。
          - 用户运行 `xirang quality review --help`：显示用法、选项与输入 JSON 要求，不含何时发起 Review 或如何处理 QUESTION 的指导。
        acceptanceCases: []
  element:collaboration-structure:
    declaration:
      identity: collaboration-structure
      kind: perspective
      parent: realization
      title: 协作结构
      definition: 协作结构是按谁授权、判断、编排和操作的协作角度组织 Participants 与 Interaction Surfaces 的 Perspective。它包含用户、Agents 及其使用的界面结构，不包含落实工作的阶段顺序、入口或过程结果。
    sections:
      - name: 协作结构维度组织
        body: |-
          collaboration-structure SHALL 从协作角度组织 Realization 的主体与界面：Participants 承担授权、判断与编排，Interaction Surfaces 提供配置、呈现与确定性操作。两个维度在自身层级完整描述，跨维度语义覆盖是允许的。

          - **协作结构容纳主体与界面**

            - 浏览 collaboration-structure 的 descendants
            - 呈现 Participants（用户、Agents 与 Internal Agents）与 Interaction Surfaces（CLI、Web）

          - **工作身份描述所承担活动**

            - Agent 工作身份描述其所承担 Activity 的相关语义
            - 该跨维度语义覆盖是允许的
            - 推进过程与协作结构两个维度都不作为另一个维度的差量表达
        acceptanceCases: []
  element:confirmed-design-record:
    declaration:
      identity: confirmed-design-record
      kind: element
      parent: design-record
      title: 中间设计记录
      definition: 中间设计记录是 Design Record 维护的当前设计制品，独立承载形成过程所需的设计状态与依据。它包含具有内容性质和决策状态的自由文本条目、已确认结构目标及相关模型基准；不等同于完整模型、Semantic Delta 或执行计划，也不独立确定 Expected Semantic Model。
    sections:
      - name: 以条目与结构两部分表达确认内容
        body: |-
          记录 SHALL 包含条目与结构两部分。每条条目具有稳定 identity、nature（normative 或 informative）、decision（pending、accepted 或 excluded）及自由文本 content，可用多行文本保留条件、例外、具体例子和必要依据，不设 examples、counterexamples、timing 等固定细节子字段。nature 表达内容性质，decision 表达用户决策，二者相互独立；有条目不等于已确认，更不等于实现义务。

          结构部分按 Semantic Model 的形状，以语义 identity 表达 Element Declarations、Relationships、Element Kinds、Relationship Kinds；Relationship 使用 source、kind、target。纳入结构部分即表示用户已确认该对象及出现的字段，只保存已确认结构目标。未确认方案留在 pending 自由文本中，不要求先结构化，不引入第二套 identity，也不要求完整目标模型。Build 与 Change 形成共享格式，使用独立实例。

          - 只确认一个行为条件即可保存 accepted 条目，不要求先补全 hierarchy。
          - 待确认 Element parent 记入 pending 自由文本；用户确认后才纳入结构部分。
          - informative 实验依据不因实验成功成为 accepted normative 设计。
        acceptanceCases: []
      - name: 结构部分表达目标状态
        body: |-
          结构部分的每个对象 SHALL 表达用户确认后的目标状态；删除 SHALL 以 `removed: true` 显式标出。未出现在结构部分的对象只表示尚未确认，SHALL NOT 解释为删除。记录 SHALL NOT 保存 ADDED / MODIFIED / REMOVED 操作；新增或修改由 CLI 对照当前模型推导并报告，编译时再生成带 operation 的 Delta。Element Declaration MAY 只含已确认的字段；后续字段确定时若需修改已确认字段，SHALL 经用户裁决。

          - **未提及不等于删除**

            - 记录结构部分只含 Element A，而当前模型还有 Element B
            - B 视为尚未确认，不生成删除。

          - **显式删除**

            - 用户确认删除 Element C
            - 结构部分以 identity C 加 `removed: true` 表达，编译为 REMOVED Delta 条目。

          - **部分确认的 Declaration**

            - 用户只确认 Element D 的 parent 与 kind，definition 未定
            - 记录只含这两个字段；之后 definition 确定时发现 parent 需调整，经用户裁决后修改，并标为修改已确认字段。

          - **模型变化后重新推导**

            - 记录对象时当前模型不含该对象，之后另一 Change 已加入同一对象
            - CLI 按新模型重新推导为修改或一致，不保留过时的操作标签。
        acceptanceCases: []
      - name: 保持稳定身份与最新状态
        body: |-
          Record SHALL 以文件名称作为唯一标识符，条目与结构对象保留各自稳定语义 identity。记录 SHALL 表达最新设计与决策状态，局部更新保留无关内容，不累积相互冲突的对话版本，不要求 revision history 或整体 readiness，不引入记录或条目修订号。

          重命名后使用新文件名，未变条目身份不变。获用户允许修订已采纳条目时保存最新内容，不并列保留冲突版本，也不通过降为 pending 绕过确认。记录内容指纹 SHALL 由 coverage 与覆盖状态核对内部计算并校验，不要求用户或 Agent 抄传。
        acceptanceCases: []
      - name: 保存相关 Semantic Model 基准快照
        body: |-
          记录 SHALL 保存 相关 Semantic Model 上下文基准，以区分捕获时不存在的 formal model、存在且有效的模型及之后上下文变化。相关语义身份包括结构部分的对象及显式关联的 identity，SHALL NOT 以自然语言猜测完整依赖范围；CLI 比较能确定的上下文变化，其结果不是语义覆盖证明。

          - **首次 Build 无正式模型**

            - 合法 Build 上下文中尚不存在 formal model
            - 基准明确记录缺失状态，允许保存已确认设计。

          - **模型损坏不等于缺失**

            - formal source 存在但解析或校验失败
            - 返回错误，不以不存在的基准继续写入。

          - **上下文变化可见**

            - 记录捕获后关联的模型上下文发生变化
            - 报告变化与可用差异，消费者重查相关结论，不宣称自动判断语义冲突。
        acceptanceCases: []
      - name: 仅作为形成来源与历史记录
        body: |-
          记录 SHALL 为 Build 或 Propose 提供形成依据，形成历史仅便于后续审计。Change 的绑定 Record 与覆盖结果 SHALL NOT 参与 Expected Semantic Model、sync 或 Closure 的规范语义计算；归档后随 Change 保存为形成历史。Candidate 的来源快照与覆盖结果可绑定 review digest 并进入 Build history，但 SHALL NOT 提升进 formal partitions。

          - **Change 记录随归档留存**

            - 绑定 Record 的 Change 被交付或放弃
            - Record 与覆盖结果随 Change 留存为形成历史，目标语义仍仅由 Semantic Model 与 Semantic Delta 决定。

          - **Build 来源保留而不提升**

            - 带来源快照与覆盖结果的 Candidate 被确认并成功提升
            - 二者进入 Build history，不进入正式模型四分区。
        acceptanceCases: []
      - name: 按 Change 绑定并随归档封存
        body: |-
          Change-context Record SHALL 至多绑定一个 Change；一个 Change MAY 绑定多份 Record。绑定由 Propose 在开始处理目标 Change 时建立；Snack 不绑定 Record，也不承担其覆盖检查。绑定只确定归属，不表示接受、覆盖完成或封存；绑定后 Record 仍是活动记录，Explore、Propose 可按确认规则继续更新，阶段切换不改变绑定或活动状态。除非用户明确授权通过 `record discard` 丢弃，绑定的 Record SHALL 保持活动直至其 Change 归档。丢弃会从活动集合移除该 Record，使其不再属于任何 Change，不形成归档副本。默认交付、`--quick` 与 `--abandon` 均随 Change 原样封存当时仍绑定且活动的 Record，不检查覆盖，也不解绑或放回活动记录。Build Record 不绑定 Change；Build 将其原样复制为 Candidate 来源快照，活动 Record 仅在 Candidate 成功提升且其字节与已审快照完全一致时清理，提升失败或活动 Record 在复制后发生变化时保留。

          - **一个 Change 绑定两份记录**

            - Change C 先后绑定 r1 与 r2
            - 两份均属于 C；之后用户回到 Explore 修改 r1，r1 仍绑定 C 且保持活动。

          - **放弃时直接封存**

            - 绑定 r1 的 Change C 以 `--abandon` 归档
            - r1 随 C 原样封存，不再出现在活动记录中；之后重做需新建 Record。

          - **显式丢弃已绑定记录**

            - 用户明确授权丢弃已绑定的 r1，`record discard` 成功
            - r1 不再是活动记录或 C 的绑定记录；之后归档 C 不创建 r1 的归档副本。

          - **Build 复制后又修改**

            - Build 已复制 Record b 为 Candidate 来源快照，用户随后又修订 b
            - 提升成功后 b 与快照字节不同，b 保留为活动记录。
        acceptanceCases: []
  element:delivery-validation:
    declaration:
      identity: delivery-validation
      kind: element
      parent: realization-process
      title: Delivery Validation
      definition: Delivery Validation 定义仓库当前维护的可执行交付面：Nix 打包/开发环境与 GitHub 跨平台验证工作流。它是项目自身的交付契约，作为 Project Root 的细化 Element 独立演进。
    sections:
      - name: 版本化 Nix 交付面
        body: |-
          Nix flake SHALL 声明用于构建息壤和进入其开发 shell 的 Node.js 与 pnpm 包。

          - **Nix 包或开发 shell 被求值**

            - 贡献者求值 package 或进入默认开发 shell
            - flake SHALL 提供其固定的 Node.js 与 pnpm 工具链
            - SHALL 从锁定的 pnpm dependency closure 构建当前 package.json 版本
        acceptanceCases: []
      - name: 跨平台 GitHub 验证
        body: |-
          GitHub workflow SHALL 在 Linux、macOS 与 Windows 上、以其固定的 Node.js 与 pnpm 版本运行声明的 root 与 vendored 验证命令。

          - **跨平台工作流运行**

            - pull request 或 main-branch push 触发验证
            - root install、identity audit、lint、build、tests 与 browser tests SHALL 在每个声明的操作系统上运行
            - vendored install、typecheck、tests 与 build SHALL 在每个声明的操作系统上运行
        acceptanceCases: []
      - name: 交付声明跟随可执行配置
        body: |-
          交付文档与契约 SHALL 只描述 versioned flake 或 workflow 配置中存在的 job、命令、操作系统与工具版本。

          - **交付配置变化**

            - Nix package、workflow job、命令、操作系统或固定工具版本被增删或改变
            - 相应交付契约 SHALL 在同一 Change 中调和
        acceptanceCases: []
  element:design-exploration:
    declaration:
      identity: design-exploration
      kind: element
      parent: explore
      title: Design Exploration
      definition: Design Exploration 是 Explore 中澄清和确认设计的阶段。它基于 Semantic Model 与项目证据，通过一次一问和方案比较推进设计；复杂变更分段确认适用的行为、Element Contracts、Authored Views、implementation approach、data flow、technology、testing 与 risks，窄变更至少确认 problem、impact scope、approach 与 verification method，最终形成不持久化的 Design Summary。
    sections:
      - name: 处理确定性影响
        body: |-
          Design Exploration SHALL 将 CLI 返回的格式、版本与显式上下文变化纳入设计复核；CLI 可提供确定性影响线索，但不能据此断言自然语言设计无冲突或完整。

          - **上下文变化后复核设计**

            - 记录关联的正式模型上下文发生变化
            - 重查相关设计和授权，区分预期模型演进与未解决矛盾，而非直接丢弃记录或接受新状态。
        acceptanceCases: []
      - name: 确认适用设计
        body: |-
          Agent SHALL 区分用户意图、实现方案与技术事实，允许用户只表达意图、只提出路线或混合表达；在确定方案前主动理解现状、问题、期望结果与约束，区分候选路线和明确要求。影响问题定义、方案选择或结果判断的缺口 SHALL 通过项目取证和针对性提问澄清；提问时说明当前理解和疑点，一次一问，复用已明确内容，不采用固定问卷。

          Design Exploration SHALL 主动发现需要用户选择的决策点，通过一次一问、方案比较与适用 section confirmation，确认行为、Element Contracts、Authored Views、implementation approach、data flow、technology、testing、risks 及其他必要设计维度。Agent SHALL 解释适用的异常结果、竞争事件与时间起点或容差，给出推荐及理由并等待用户确认；推荐与未选方案不得当作已确认决定。关键条件、动作与可观察验收结果 SHALL 随设计确认，不能仅确认测试工具或技术方案名称；完整 Sections、Acceptance Cases 与 tasks 留给 Propose 文档化。

          - **多个实现方案符合目标语义**

            - 多个方案具有不同权衡
            - Design Exploration 比较方案并请求用户选择

          需要实践求证的可行性问题 SHALL 交 Experimenter 设计并执行实验，在 Explore 内取得结果再确认相关方案；实验事实与用户决策分开记录。

          Agent SHALL 在推荐或采纳方案前，独立判断方案的可行性及能否在约束下达成预期结果，对用户与自身提出的方案同等评估，并向用户表达自己的判断和关键理由。SHALL 区分事实、推导与关键假设，寻找可能推翻方案的约束或反例。方案采纳不证明技术可行；方案失败本身不证明意图理解错误或目标不可实现。发现问题时先复核方案及假设；证据确实暴露意图歧义或约束冲突时，再澄清对应部分。明确路线要求与目标冲突时，说明冲突及选项，由用户决定调整方向，不擅自改变目标或路线约束。修订后复核依赖结论。

          可行性判断 SHALL 使用相关证据与推理，主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，不要求每次新增测试。已有依据不足以解决影响决策的可行性问题时，SHALL 在确认依赖设计前委托 Experimenter 设计并执行最小判别实验。局部证据 SHALL 用于支持已验证部分，不扩大为整个方案已证实，也不因其覆盖有限而忽略其价值。执行受阻或结果不明确时，说明剩余疑点及其对决策的影响，不把运行过实验当作疑点已解决。
        acceptanceCases: []
      - name: 形成不持久化的 Design Summary
        body: |-
          适用设计已确认、必要可行性实验完成后，Design Exploration SHALL 形成 conversation-only Design Summary 供 Propose 使用。存在记录时先完整重载当前设计及状态，检查内部冲突、与拟议设计的冲突及影响当前目标的 pending 问题，先由用户裁决。用户确认即授权相应记录更新，无需额外写入授权；保存后核对差异与受影响设计。

          - 冲突或影响当前目标的未决决策未解决：不输出可交接 Summary。
          - 用户裁决修订后：按裁决更新，重查受影响结论再输出。
          - Summary 后记录变化：相关结论失效，重查后才能交接。
        acceptanceCases: []
      - name: 设计自查与忠实交接
        body: |-
          Design Exploration SHALL 在交接前用适用的边界或竞争事件序列检查机制、不变量、时序和失败行为。已确认设计能确定答案的表达或推导错误 SHALL 由 Agent 修正；需要新增或改变决策时 SHALL 询问用户。影响当前目标的未决决策 SHALL 阻塞可交接声明；延后或排除范围 SHALL 经用户确认，不能把当前必需行为静默推给 Propose。

          Design Summary SHALL 保留已确认行为、范围、决策及理由，包含适用条件、数值、例外、时序和关键验收结果；推荐、未选方案、未决事项与用户明确排除的范围 SHALL 保持可区分。有记录时引用当前文件名，不重复记录全文，不携带内容指纹。记录内容变化时重新读取当前依据并复核受影响的设计。Summary 保持会话内，不新增永久决策台账。Propose 仍可在文档化时发现新缺口。
        acceptanceCases: []
      - name: 使用完整当前确认记录
        body: |-
          Design Exploration SHALL 在开始、恢复和准备输出 Summary 时读取存在的完整当前记录，联合 Semantic Model、项目证据与实验结果使用当前设计，区分 pending、accepted 与 excluded；只将已采纳规范内容作为确认依据，不得仅依赖最近对话或记录摘要。无记录时 SHALL 直接按通常流程探索。

          - **恢复已有记录的探索**

            - 已有记录而对话中仅剩部分上下文
            - 通过 CLI 读取完整当前记录后继续，保留未出现在最近对话中的确认。

          - **没有记录时正常继续**

            - 记录不存在
            - 基于模型与项目证据自审设计，不要求建立空记录。
        acceptanceCases: []
  element:design-record:
    declaration:
      identity: design-record
      kind: element
      parent: explore
      title: Design Record
      definition: Design Record 是形成过程中维护当前设计及确认依据的方法。它独立建模以支持 Build、Explore 与 Propose 的记录维护、冲突调和、编译和覆盖检查；包含待确认内容捕获、用户确认、局部更新与交接，不负责结构分解、完整 Change 编写或项目实现。
    sections:
      - name: 确认即记录
        body: |-
          Explore 与 Propose 中的 Agent MAY 主动新增、维护待确认问题、假设和建议，明确标为 pending，避免遗忘后续提问。只有用户决定才能将设计标为 accepted 或 excluded；实验成功只构成事实依据，不代表用户采纳。已采纳或已排除内容的实质修改、删除、状态改变及已确认结构字段修改 SHALL 先获用户允许；不得先降为 pending 再自行改写。

          用户确认即授权记录该部分内容。Agent SHALL 立即通过 CLI 局部写入，不再请求持久化确认，不在写入前展示完整拟保存内容。首次出现需保存的设计内容时可建立非空记录，空列表不构成确认内容免记的依据。写入后只报告本次写入的内容要点与决策状态变化；修改已确认内容须单独标出，不重贴未变化内容。无结果的成功更新以退出码确认，必要时显式请求差异；不要求 CLI 回传机械计数，不向用户播报这些计数。冲突先说明影响并由用户裁决，不默认以最新陈述覆盖先前确认。

          - 例如：已有 18 条，新增 1 条、修改 1 条后只报告新增与修改的内容要点，不重贴其余 17 条，也不播报“共 19 条”等机械计数。
          - Agent 推荐尚未获用户选择：可记 pending，不得记 accepted；实验验证推荐可行后仍不自动改为 accepted。
          - 用户新陈述与既有确认矛盾：先裁决，再按裁决局部更新。
        acceptanceCases: []
      - name: 条目写入标准
        body: |-
          记录 SHALL 表达当前设计、决策状态及影响设计的必要依据，不保存完整讨论流水。待确认条目保留问题、假设或建议；已采纳的规范条目须让下游不看会话也能写出 Contract 与验收内容，保留条件、数值、例外、时序及原样正反例。用户明确要求保留的材料优先保存，不以 Agent 的重要性判断省略。理由与实验事实以 informative 保存，不升格为规范义务；已排除方案仅保留必要内容与理由。

          已确认的组件结构 SHALL 写入结构部分，未确认结构方案先以 pending 条目的自由文本表达，不提前结构化，不混入未确认字段。

          - 用户以“当前画像为 A、C 时，事件 ABC、ACD 可以入选；事件 AB 不行（缺少 C）”对齐规则：同时保留规则与例子原文，不能只记概括。
          - 用户确认新增 Element、parent 与 kind：写入结构部分；尚未确认的候选 parent 只记 pending。
          - 实验测得某方案可行：记录实验依据，方案是否采纳仍由用户决定。
        acceptanceCases: []
      - name: 保持依赖设计一致
        body: |-
          已确认设计记录变化时，Design Record SHALL 标识受影响的设计、Summary 与覆盖结论，要求消费者重载并重新检查；未受影响内容保持不变，不得复用已经失效的确认。

          - **记录修订使结论失效**

            - 一个已确认条件或结构位置被修订
            - 依赖旧条目的设计、Summary 与覆盖结论不再视为有效，重新核对后才能继续交接。
        acceptanceCases: []
      - name: 在交接前落定记录决策
        body: |-
          Design Record SHALL 在形成过程交接前落定恰好一个记录决策：已持久化记录、用户明确授予的豁免、或本次确认不含 normative 内容的声明。交接前 SHALL 对照确认对话检查各规范性确认均已记录或明确豁免；已有部分记录不覆盖后续遗漏的确认，缺失时先补录。存在 normative 确认而三者皆缺时 SHALL 停止交接。豁免 SHALL 由用户授予并将其理由记录于 Design Summary（Explore）或 `build.md`（Build）与 provenance。SHALL NOT 以静默跳过代替任何一态，SHALL NOT 为满足决策而创建空记录，并在后续新增 normative 确认时重新开启已豁免的决策。

          - **有规范确认却未落定决策**

            - 已确认设计含至少一条 normative 确认，且既无记录也无豁免
            - 停止交接并先补录；用户拒绝记录时记录其豁免与理由
            - 不创建空记录，也不以无记录继续

          - **用户授予豁免**

            - 用户明确表示本次不建立记录
            - 记录该豁免及其理由，进入 Design Summary 或 `build.md` 与 provenance 并可被下游验证
            - 后续新增 normative 确认时重新开启记录决策

          - **本次无规范内容**

            - 已确认设计仅含说明性材料、备选讨论或实施计划
            - 显式声明本次无 normative 内容，不要求建立记录
        acceptanceCases: []
      - name: 按原子细节检查覆盖
        body: |-
          Propose SHALL 在每次更新 Change 后、向用户展示该版本前，对每份受影响的绑定 Record 完整重载并检查覆盖；Build SHALL 在复制 Record 来源快照前完成覆盖检查。检查按 nature、decision 与对当前目标的适用性进行。accepted 且适用的 normative 条目须拆成条件、数值、例子、反例、时序、例外等原子细节，各给出目标模型中的具体位置及当前位置的原文摘录；未覆盖项阻塞就绪。非当前目标的条目须说明不适用依据，不得靠不适用声明绕过已确认承诺。pending 条目须判断是否影响当前目标，影响则先解决，不能忽略后声明就绪；确实不影响时记录理由。excluded 及 informative 不强制编成 Contract，仅保留必要设计依据。

          目标为 Expected Semantic Model 或 active Candidate；位置精确到 Element Declaration、Section、Acceptance Case、Relationship、Element Kind、Relationship Kind 或 Authored View。现有正式语义已满足的细节可用 no-op 位置，不制造 Delta。摘录 SHALL 取自当前文件，不凭记忆改写。结构部分由 CLI 逐字段比对，不拆原子细节。CLI 内部绑定并校验来源内容、目标指纹、位置和摘录，不替代语义判断。Change 的覆盖结果仅在 Record、本 Change 的 Semantic Delta 或相关范围的正式模型内容变化时失效；相关范围为 Record 关联的语义对象与覆盖结果指向的位置，其他 Change 归档带来的无关正式模型变化不使其失效。Candidate 的覆盖结果在 Record 或 Candidate 模型变化时失效。

          - 条目含规则与“A、C 时 ABC、ACD 可以，AB 不行”，只落实规则而没有具体例子：例子未覆盖，阻塞就绪，直到落入验收内容。
          - 将该例子指向只写“一个事件覆盖全部当前标签，另一个只覆盖部分”的泛化案例：仍未覆盖，不能用泛化摘录代替具体输入与结果。
          - 仅声明“已逐项核对”而没有逐项细节及位置：CLI 拒绝。
          - 用户已明确排除某实现方案：保留必要理由，不把排除方案强写成宿主 Contract 义务。
          - Record 内容落在 `retry-policy`：另一个 Change 归档只改日志格式时覆盖仍有效；另一个 Change 归档修改了 `retry-policy` 的重试上限时覆盖失效。
        acceptanceCases: []
      - name: 按写作规则编译细节
        body: |-
          从记录编译目标语义时，仅将已采纳、适用的规范内容编成目标承诺，不能将待确认建议或实验事实当作用户决定。用户确认的例子 SHALL 写成验收内容（business-specification Contract 写入 Key Acceptance Cases 的 Acceptance Case，其他 Contract 写入对应 Section 的具体情形），原样或以等价的具体形式出现，SHALL NOT 抽象为概括性描述；已确认的数值、时序与例外 SHALL 写进宿主 Contract 的业务机制或例外处理内容，SHALL NOT 换成泛化描述。记录的结构对象 SHALL 编成对应的 Delta 条目，或在正式模型已一致时作为 no-op。

          - **例子写成具体验收情形**

            - 记录含“当前画像为 A、C 时，事件 ABC、ACD 可以入选；事件 AB 不行”
            - Acceptance Case 使用具体标签 A、C 与事件 ABC、ACD、AB 及各自结果，而不是“一个事件覆盖全部当前标签，另一个只覆盖部分标签”。

          - **数值不泛化**

            - 记录确认每路候选上限 K 可配置、默认 32
            - Contract 写明默认值 32，而不是“存在一个可配置上限”。
        acceptanceCases: []
      - name: 载入记录时同步当前设计依据
        body: |-
          Build、Explore 与 Propose 的 Agent SHALL 经 CLI 操作 Record。首次接手、上下文丢失与交接前 SHALL 完整读取当前记录；已掌握且未发生相关变化的依据可以复用，普通局部补读 SHALL 按条目选择，不固定执行 show/status/validate 三连。需要判断 drift、结构有效性或恢复失效结论时 SHALL 执行对应检查，不以减少调用跳过适用门禁。

          新对话首次完整载入，或缺少已展示且仍有效的基线时，Agent SHALL 以自然语言概述全部已确认内容与待决问题；不播报文件名、hash、成功状态或机械计数。同一对话的普通读取不重复展示全量基线；写入后只报告本次内容要点和决策状态变化，修改已确认内容单独标出。

          发现无效内容或相关 drift 时 SHALL 说明诊断并调和受影响结论，不复用失效依据。来源与目标的新鲜度由 coverage 与覆盖状态核对内部指纹检查，Agent 不抄传 sourceVersion。操作提示词 SHALL 不宣告允许 Agent 直接编辑文件或绕过 CLI。
        acceptanceCases: []
  element:deterministic-operations:
    declaration:
      identity: deterministic-operations
      kind: element
      parent: cli
      title: Deterministic Operations
      definition: Deterministic Operations 是 Realization 中提供可复现操作的 CLI 能力。它包含结构化查询、状态管理、程序化校验、验证证据持久化与原子状态转换，支持显式请求的差异和完整语义读取；静态工作指导由受管文件承载。它不替代用户意图裁决、Agent 语义判断或独立质量评估。
    sections:
      - name: 对模型和 Change 提供结构化操作
        body: |-
          Deterministic Operations SHALL 支持 Semantic Model 与 Change 的查询、搜索、影响分析、差异、验证与派生呈现，并以 identity 而非文件位置寻址语义对象。发现型命令 SHALL 默认返回完成其职责所需的最小投影；完整语义 SHALL 只在调用方显式提供 stable identity 后由 `arch query` 返回，完整 Contract SHALL 只在显式使用 `--contract` 时返回。CLI 不得以默认摘要、截断或改写替代完整 Definition 或 Contract。

          - **渐进式模型读取**

            - Agent 尚不知道相关 identity
            - 使用 `xirang arch search <query> --limit <n> --json` 定位候选
            - 再按需使用 `arch outline` 或 `arch impact` 获取层级和关系范围，使用 `arch query` 获取选定 Declaration，最后使用 `arch query --contract` 获取选定完整 Contract

          - **全局结构诊断**

            - Agent 需要恢复全局结构，或整体模型认知在上下文压缩、长会话或切换后丢失
            - 使用 `xirang arch snapshot` 获取完整 Declaration、Relationships 和 Metamodel
            - snapshot 不包含 Contract，普通探索不将其作为默认入口

          - **显式完整读取**

            - Agent 已确定需要判断某个 Element 的完整语义
            - `arch query <identity> --json` 返回完整 Declaration，`--contract` 额外返回该 identity 自有的完整 Contract
            - 不从 impact、outline、旧摘要或实现证据猜测缺失语义
        acceptanceCases: []
      - name: 原子提升 Candidate
        body: |-
          Candidate promotion SHALL 在用户确认精确版本后原子整体替换正式模型。

          - **Promotion 失败**

            - 原子替换无法完成
            - 正式模型不进入部分提升状态
        acceptanceCases: []
      - name: 在 Sync 前完整验证
        body: |-
          Delta sync SHALL 在应用前完整验证 Semantic Delta 与 Expected Semantic Model。

          - **Delta 无效**

            - Sync 准备阶段发现验证错误
            - 正式模型保持不变
        acceptanceCases: []
      - name: 最小重写 Sync 单元
        body: |-
          Delta sync SHALL 只重写 Semantic Delta 实际影响的存储单元。

          - **Delta 只影响一个 Element**

            - Sync 应用该 Delta
            - 无关模型单元保持原字节不变
        acceptanceCases: []
      - name: Sync 失败完整回滚
        body: CLI SHALL 在默认或 quick 交付的同次调用中对模型写入与归档移动共同处理失败。移动失败时撤回本次模型写入并保留活动 Change。此保证不包括进程终止后的恢复；放弃只移动 Change，不应用或回退模型。
        acceptanceCases: []
      - name: 持久化验证证据
        body: |-
          Deterministic Operations SHALL 持久化 Verify 与 Change Closure 使用的可复现验证证据。

          - **Closure 检查验证入口**

            - Change 请求进入 Closure
            - CLI 提供已持久化证据供入口判断
        acceptanceCases: []
      - name: 序列化是 IR 的确定性函数
        body: |-
          模型序列化 SHALL 是当前 IR 的确定性函数，相同 IR SHALL 产生逐字节相同输出。

          - **重复序列化相同 IR**

            - 系统两次序列化相同 IR
            - 两次输出逐字节一致
        acceptanceCases: []
      - name: 固定 Frontmatter 键顺序
        body: |-
          模型序列化 SHALL 以固定键顺序输出 frontmatter。

          - **序列化 Markdown 单元**

            - 系统写入同类实体
            - frontmatter 字段顺序保持确定
        acceptanceCases: []
      - name: 排序 Relationship Entries
        body: |-
          模型序列化 SHALL 按 `source`、`kind`、`target` 依次排序 Relationship entries。

          - **输入容器顺序不同**

            - IR 包含相同 Relationship 集合
            - 序列化列表顺序一致
        acceptanceCases: []
      - name: 验证序列化往返属性
        body: |-
          测试层 SHALL 以属性测试验证 `parse(serialize(ir))` 与原 IR 相等，并覆盖转义、多行文本、空集合与缺省字段。

          - **序列化边界输入**

            - 属性测试生成有效边界 IR
            - 序列化后重新解析得到语义相等 IR
        acceptanceCases: []
      - name: 规范化无权威顺序集合
        body: |-
          语义比较 SHALL 将 Elements、Relationships、Kinds、Authored Views 及 `parents`、`children`、`sourceKinds`、`targetKinds`、`include`、`exclude` 作为无序集合规范化后比较。

          - **仅集合排列变化**

            - 两个模型只在无权威顺序的排列上不同
            - diff 不报告语义变化
        acceptanceCases: []
      - name: 保留 Contract 条目顺序
        body: |-
          Element Contract 内 Section 顺序与 Section 内 Acceptance Case 顺序 SHALL 保留并参与语义比较。

          - **Section 顺序变化**

            - 同一 Contract 的 Sections 被重排
            - diff 报告语义变化
        acceptanceCases: []
      - name: 规范化散文比较
        body: |-
          散文比较 SHALL 只规范化行尾与文件末尾空白后逐字比较。

          - **散文仅行尾不同**

            - 两份散文只存在行尾编码差异
            - diff 不报告语义变化
        acceptanceCases: []
      - name: 排除非语义存储信息
        body: |-
          派生字段、文件路径与文件名 SHALL NOT 参与语义比较。

          - **单元只改变文件位置**

            - 实体内容与 identity 不变
            - diff 不报告语义变化
        acceptanceCases: []
      - name: 以实体身份输出差异
        body: |-
          差异输出 SHALL 以 entity type 与 identity 为键，SHALL NOT 携带存储分区信息。

          - **输出模型差异**

            - CLI 报告变化实体
            - 使用 entity type 与 identity 定位条目
        acceptanceCases: []
      - name: 区分初始化来源与 Formal Comparison
        body: |-
          Candidate validation SHALL 将 `candidate.yaml.baseline` 的初始化来源与当前 Formal Semantic Model 的 comparison availability 分别表达。

          - **Clean Candidate 面对现有 Formal Model**

            - Candidate 从 clean 初始化且当前 Formal Model 存在
            - validation 仍以当前 Formal Model 作为 comparison baseline
        acceptanceCases: []
      - name: Formal 缺失时报告 Diff 不可用
        body: "当前 Formal Semantic Model 不存在且调用方请求 Candidate comparison 详情时，Candidate validation SHALL 返回 comparison.baseline: absent、comparison.diff: unavailable 与 reason: formal-model-absent，不构造无效空 diff 或假设空 Formal Model。有效 Candidate 的默认校验 SHALL 仍返回 reviewDigest；比较不可用不使本来有效的初次构建失败。"
        acceptanceCases: []
      - name: Formal 存在时生成 Promotion Diff
        body: "当前 Formal Semantic Model 存在且有效、调用方请求 Candidate comparison 详情时，Candidate validation SHALL 返回 comparison.baseline: formal、comparison.diff: available、Formal fingerprint 与从 Formal 到 Candidate 的真实 semantic diff。diff entries SHALL 完整表达 promotion 的 ADDED、MODIFIED 与 REMOVED 语义；未请求详情时不回传该比较内容。"
        acceptanceCases: []
      - name: Comparison 不参与 Review Digest
        body: |-
          Candidate comparison availability 与 diff 输出 SHALL NOT 参与 review digest；digest SHALL 只绑定 Candidate 的审查内容。

          - **Formal 状态在 Candidate 不变时变化**

            - 相同 Candidate 针对不同 comparison availability 进行校验
            - Candidate review digest 保持不变
        acceptanceCases: []
      - name: 通过 Validation 呈现 Change 差异
        body: |-
          xirang validate --change <name> SHALL 完整执行只读 Change 校验，默认只报告问题；成功且无问题时静默，JSON 模式同样适用。--preview SHALL 显式请求当前 Semantic Model 与 Expected Semantic Model 的差异预览，文本或 JSON 提供实体级 summary 与 concise entries，不创建展示文件。

          系统 SHALL 使用同一 Change compiler 取得校验与差异，不注册独立 diff 命令，也不将预览持久化为 Change artifact。显式预览返回空变化也是有效查询结果；不能因成功静默规则吞掉请求的预览。
        acceptanceCases: []
      - name: 完整处理 Element Definition
        body: |-
          Deterministic Operations SHALL 在 IR、解析、校验、序列化、Semantic Delta、semantic diff、fingerprint、Candidate、Sync、查询、搜索与影响分析中保留完整 Element Definition，并 SHALL NOT 以展示 excerpt 替代或截断该规范文本。发现型 projection MAY 省略 Definition，但不得返回伪造摘要；显式 `arch query` 与 `arch query --contract` SHALL 返回选定 identity 的完整 Declaration 与 Contract。

          - **发现与完整读取分离**

            - Agent 使用 search、outline 或 impact 定位范围
            - 这些发现 projection 可以只返回 identity、层级、匹配证据或关系摘要
            - Agent 对需要判断的 identity 使用 `arch query`，不得把发现结果当作完整语义

          - **完整目标语义保持原样**

            - ADDED 或 MODIFIED Declaration、query、fingerprint、Candidate validation 与 Sync 需要 Definition
            - 使用完整 Definition 确定目标语义，不做摘要、截断或语义改写
        acceptanceCases: []
      - name: 拒绝 Legacy Declaration Summary
        body: |-
          Deterministic Operations SHALL 对当前 Semantic Model、Candidate 或活动 Change 中 Element Declaration 的 legacy `summary` 返回明确 ERROR，SHALL NOT 将其作为 alias、fallback 或未知字段静默删除。

          - **Parser 遇到 Legacy Summary**

            - 当前输入的 `element-declaration` 包含 `summary`
            - 加载失败并指出应迁移为 `definition`
        acceptanceCases: []
      - name: 隔离受控文件路径
        body: |-
          Record lifecycle SHALL 仅操作 canonical `.xirang/records/` 下按合法文件名称寻址的 managed regular files，使用 Node.js path APIs、containment、lstat、symlink 拒绝。覆盖结果 SHALL 仅写入显式 named Change 或 active Candidate 的受控位置；Archive 随 Change 移动绑定 Record 时 SHALL 遵循同一 containment 与 symlink 规则。Windows、macOS 与 Linux SHALL 采用同一隔离语义。

          - **Managed path 是 symlink**

            - 任一记录或覆盖结果路径是 symlink 或逃逸受控根目录
            - CLI 返回稳定路径错误，不跟随链接也不写入目标

          - **Windows 路径分隔符不同**

            - record 命令在 Windows project root 下构造 managed path
            - CLI 使用 Node.js path API 保持 `.xirang/records/` 与明确目标的 containment，并仅在 JSON presentation 中转换为 project-relative POSIX path
        acceptanceCases: []
      - name: 通过 Show 与 List 呈现 Change 编译结果
        body: |-
          Deterministic Operations SHALL 从当前 Semantic Model 与 Change 的四分区 Semantic Delta 编译顶层 `show` JSON、顶层 `list` JSON 与 `--long` 文本结果，SHALL NOT 将 Change Plan 或 change-local `specs/` 作为 Semantic Delta 来源。

          - **获取 Change JSON**

            - 用户或 Agent 运行 `xirang show sample --json`
            - CLI 返回 `id`、`title`、`valid`、实体级 `summary`、以 entity kind 和稳定 identity 表达的 concise `entries` ；compiler 警告与错误进入 stderr

          - **获取稳定 Change 列表 JSON**

            - 用户或 Agent 运行 `xirang list --json`
            - CLI 返回 `{ changes: [...] }` envelope，每项保留 `name`、task、last-modified、status 与 freshness information，并增加 compiler-derived `title` 和 `deltaCount`

          - **获取详细 Change 文本列表**

            - 用户运行 `xirang list --long`
            - 每个活动 Change 的文本结果包含 title、实体级 Delta 数量与 task status

          - **列出 Change Delta 数量**

            - 用户或 Agent 请求包含 Delta 数量的 Change 列表
            - `deltaCount` 等于 compiler diff 的实体级 `summary.total`

          - **Change 编译失败**

            - 四分区 Semantic Delta 无法形成有效 Expected Semantic Model
            - `show` 非零退出并向 stderr 返回结构化诊断，且消费者不得将返回的 `entries` 视为有效目标状态

          - **忽略旧 Change 语义来源**

            - Change Plan 含有旧式 Delta 描述或 Change 目录含有 change-local `specs/`
            - Show 与 List 只使用四分区 Semantic Delta 和当前 Semantic Model 推导结果
        acceptanceCases: []
      - name: 使用 Verb-first CLI 与 Element Contract 术语
        body: |-
          Deterministic Operations SHALL 仅通过顶层 verb-first commands 提供 Change 展示、列表与验证能力，并 SHALL 以 `contract` 作为 Element Contract 在 flags、type selectors、JSON discriminators、交互选项、completion 与 diagnostics 中的公开术语；CLI SHALL NOT 注册 deprecated `xirang change` command group，也 SHALL NOT 接受旧 `spec` forms 或 forwarding aliases。

          - **使用唯一 Change 操作入口**

            - 用户运行顶层 `xirang show <change>`、`xirang list` 或 `xirang validate --change <change>`
            - CLI 提供对应有效能力，且 `xirang change ...` 不再是已注册 command group

          - **创建 Change 不受影响**

            - 用户运行 `xirang new change <name>`
            - CLI 继续通过 verb-first `new` group 创建 Change

          - **校验全部 Element Contracts**

            - 用户运行 `xirang validate --contracts --json`
            - CLI 校验 Formal Semantic Model 中携带 Contract 的 Elements，并以 `type: "contract"` 返回每项结果

          - **按类型校验一个 Element Contract**

            - 用户运行 `xirang validate <element> --type contract`
            - CLI 以 Element identity 定位并校验其 Contract

          - **拒绝旧公开形式**

            - 用户提供 `--specs`、`--type spec` 或 `xirang change ...`
            - CLI 将其视为未注册 option、type 或 command，而不静默转发到新形式
        acceptanceCases: []
      - name: 管理统一确认记录生命周期
        body: |-
          record SHALL 通过文件名称管理非空确认记录，Build 与 Change 各用独立实例，保留完整/选择读取、CLI 局部更新和内部模型基准。不使用 explorationId/slug 双身份，不引入记录修订号，不要求调用方提供 sourceVersion。条目显式区分 nature 与 decision，结构只承载已确认目标，缺失状态不得默认确认。Change-context Record SHALL 可经 bind 绑定到唯一活动 Change，一个 Change 可绑定多份；除非用户明确授权 `record discard`，绑定 Record 保持活动；Archive 随 Change 封存当时仍活动且绑定的 Record。经授权丢弃的 Record 不随 Change 封存。CLI SHALL NOT 提供 consume 操作。

          更新保留未提及内容与结构字段合并语义；默认成功静默，显式 --diff 返回本次差异。show 按请求返回完整内容，不回显内部 hash 或 baseline。实现 SHALL 支持用户直接编辑合法记录；Agent 工作面仍 SHALL 要求通过 CLI 操作，不提示绕过 CLI。CLI 校验格式与确定性关系，不代用户确认设计。
        acceptanceCases: []
      - name: 返回记录校验与上下文变化
        body: |-
          Record validation SHALL 分别报告格式、文件身份、结构部分的 Kind / parent / Relationship 端点解析、显式上下文关联与模型变化的确定性诊断，不推断自然语言冲突或完备性。相关上下文变化 SHALL 阻止复用旧检查结论；意图判断由 Agent 完成并由用户裁决。合法初始 Build 可无 formal model，存在而损坏的模型必须报错。

          - **合法缺失与损坏分离**

            - 首次 Build 没有正式模型，或已有模型损坏
            - 前者可创建合法记录，后者失败并保持源与目标不变。

          - **结构引用无法解析**

            - 结构对象的 kind、parent 或 Relationship 端点无法解析
            - 返回带对象与字段的稳定诊断，不写入。

          - **格式合法不等于意图完整**

            - 记录通过格式与结构校验但仍可能遗漏某个行为例外
            - CLI 只报告确定性有效性，不输出已完成语义覆盖的结论。
        acceptanceCases: []
      - name: 提供稳定 Record JSON Contract
        body: Record JSON SHALL 只编码请求的数据或必要交付结果，不输出通用成功/失败 envelope；无结果成功保持 stdout 为空。警告与错误 SHALL 写入 stderr，--json 时为结构化 JSON，失败退出码非零。必要的创建文件名正常返回，普通回执不暴露内部来源/目标指纹；选择读取与完整读取保留各自请求范围的完整内容。
        acceptanceCases: []
      - name: 确定性记录覆盖与状态核对
        body: |-
          record coverage SHALL 按性质、决策与适用性记录覆盖检查；需落实的 accepted normative 内容须有原子细节、真实目标位置及适用原文摘录。影响目标的 pending 问题阻塞；不适用或不影响的声明须有理由；excluded/informative 不强制生成目标承诺。CLI 校验结果、位置、摘录及结构，不判断自然语言覆盖或用户授权。

          named Change 的覆盖结果 SHALL 按绑定 Record 分别保存，内部绑定 Record 内容 hash、本 Change Semantic Delta 指纹及相关范围（Record 关联对象与覆盖位置）在正式模型中的内容；active Candidate 的覆盖结果绑定 Record 内容 hash 与 Candidate 四分区单元精确路径及字节的指纹。coverage 保留活动 Record，不要求调用方提供 hash 或修订号。CLI SHALL 只读判定每份绑定 Record 的覆盖为 current、stale 或 missing，并单独报告相关范围的 drift；相关范围外的正式模型变化不影响判定。Candidate 来源快照的覆盖新鲜度与结构一致性由 candidate validate 检查。覆盖结果与来源快照仅为形成历史，不进入后续规范语义计算。
        acceptanceCases: []
  element:explore:
    declaration:
      identity: explore
      kind: element
      parent: intent-first-path
      title: Explore
      definition: Explore 是 Intent-first Path 的起始阶段。它通过 Design Exploration，基于 Semantic Model 与项目证据澄清用户意图、范围、影响和设计；在探索过程中通过 Design Record 随用户确认记录关键设计，用户的设计确认即授权记录该部分内容。它在适用设计已确认且记录冲突已解决后形成不持久化的 Design Summary，交由 Propose 收成完整 Change；它不写入完整 Change，也不实现项目。
    sections:
      - name: 识别语义影响面
        body: |-
          Explore SHALL 结合 Semantic Model 的 Elements、Relationships、Element Contracts 与授权项目证据识别影响面。普通探索 SHALL 按明确问题渐进读取：先用 `arch search --limit` 定位候选，再用层级或影响 projection 缩小范围，再查询选定 identity 的完整 Declaration，只有需要判断完整规范语义时才查询完整 Contract。Explore 不得自动读取影响分析返回的全部 Elements Contracts。

          - **逐步确定语义范围**

            - 用户意图涉及尚未定位的模型概念
            - Explore 按 `arch search`、`arch outline`/`arch impact`、`arch query`、`arch query --contract` 顺序按需展开
            - 每次扩大读取都回答一个明确的设计问题

          - **保留完整语义读取**

            - 选定 Element 的 Definition 或 Contract 影响判断
            - Explore 查询该 stable identity 的完整语义
            - 未加载的 Definition、impact identity、旧摘要或实现证据不得代替该读取

          - **全局恢复有明确触发条件**

            - 整体模型理解已丢失、上下文压缩或需要全局结构诊断
            - Explore 使用 `arch outline` 显式展开所需结构，必要时使用无 Contract 的完整 `arch snapshot`
            - snapshot 不是普通探索的默认入口
        acceptanceCases: []
      - name: 一次一问并比较方案
        body: |-
          Explore SHALL 主动识别行为、边界与实现方案中的决策点，通过一次一问与方案比较推进设计，并由用户确认选择。Agent SHALL 给出推荐与可观察后果，不将推荐当作确认；适用的关键验收结果随设计确认，完整制品留给 Propose。

          - **存在多个合理方案**

            - 不同方案具有不同权衡
            - Explore 比较方案并一次请求一个用户决策

          Agent SHALL 区分用户意图、实现方案与技术事实，允许用户只表达意图、只提出路线或混合表达；在确定方案前主动理解现状、问题、期望结果与约束，区分候选路线和明确要求。影响问题定义、方案选择或结果判断的缺口 SHALL 通过项目取证和针对性提问澄清；提问时说明当前理解和疑点，一次一问，复用已明确内容，不采用固定问卷。

          Agent SHALL 在推荐或采纳方案前，独立判断方案的可行性及能否在约束下达成预期结果，对用户与自身提出的方案同等评估，并向用户表达自己的判断和关键理由。SHALL 区分事实、推导与关键假设，寻找可能推翻方案的约束或反例。方案采纳不证明技术可行；方案失败本身不证明意图理解错误或目标不可实现。发现问题时先复核方案及假设；证据确实暴露意图歧义或约束冲突时，再澄清对应部分。明确路线要求与目标冲突时，说明冲突及选项，由用户决定调整方向，不擅自改变目标或路线约束。修订后复核依赖结论。
        acceptanceCases: []
      - name: 分段确认复杂变更设计
        body: |-
          对复杂变更，Explore SHALL 分段确认适用的行为、Element Contracts、Authored Views、implementation approach、data flow、technology、testing 与 risks。

          - **变更跨越多个设计维度**

            - 单次确认不足以审查设计
            - Explore 逐段呈现并确认适用维度
        acceptanceCases: []
      - name: 确认窄变更最低设计集
        body: |-
          对窄变更，Explore SHALL 至少确认 problem、impact scope、approach 与 verification method。

          - **变更范围有限**

            - 完整复杂设计分段不适用
            - Explore 仍确认最低设计集
        acceptanceCases: []
      - name: 不形成完整 Change
        body: |-
          Explore SHALL 使用中间设计记录完善设计，不提前展开完整 Change 草稿；整体设计接近完成后，由 Propose 组织并编写实际草稿。探索中后续发现可以使此前设计修订，记录按当前状态更新，避免每次反复都重写完整制品。Explore SHALL NOT 实现正式 Change。

          - 先确定的条件因后续发现改变：取得必要用户裁决后更新中间记录，未进入 Propose 时不展开完整 Delta、Plan。
        acceptanceCases: []
      - name: 澄清 Element Definition 影响
        body: |-
          Explore SHALL 在概念身份或范围变化时，澄清影响目标、范围或方案的重要选择，并在 Design Summary 中保留已确认的边界与 Definitions。Propose MAY 基于这些依据完成局部模型组织和完整目标 Definition；Explore 不以预先完成全部目标层级作为交接条件。

          用户确认的 Declaration 字段 SHALL 通过 Design Record 记录到结构部分，允许只含已确认字段；未确认字段不得标为已确认。仅改变规范行为时 SHALL NOT 制造 Declaration 变化。

          - **已确认意图足以支持组织**：目标、范围与方案已明确，尚需决定局部层级表达；Explore 可以交付已确认依据，由 Propose 完成具体组织。
          - **实质边界未决**：不同概念边界会改变目标、范围或方案；Explore 先取得用户选择，不把待裁决问题当作普通成文细节。
          - **部分确认的 Declaration**：用户已确认 parent 与 kind，definition 仍在讨论；立即记录已确认字段，后续按实际确认补充。
        acceptanceCases: []
      - name: 形成不持久化的 Design Summary
        body: |-
          Explore SHALL 在适用设计确认并完成边界、竞争与一致性自查后输出 conversation-only Design Summary。Summary SHALL 保留已确认决策的条件、数值、例外、时序和关键验收结果，区分推荐、未决事项与用户确认的排除范围；影响当前目标且需要用户裁决的未决决策 SHALL 阻塞交接，Agent 不自行延期；可由 Propose 依据已确认意图和建模规则完成的局部模型组织不构成此类缺口。输出前 SHALL 对照已确认对话确认所有规范性确认均已记录或明确豁免，已有部分记录不代表后续确认已被覆盖。带记录时，只有完整重载、冲突调和和一致性复核通过后才能输出，并保留该记录的当前文件名供 Propose 发现来源，不带内容指纹。带豁免时 SHALL 交付无记录声明及其理由；本次无 normative 内容时 SHALL 声明该事实。SHALL NOT 创建空记录，也不以省略上述内容代替声明。

          - **带记录完成 Explore**

            - 当前完整记录与拟议设计无未决冲突且适用设计已确认
            - 输出 Design Summary 并保留可供 Propose 发现来源的记录文件名，不把 Summary 另存为记录。
        acceptanceCases: []
      - name: 按确认即记录使用 Design Record
        body: |-
          发现相关记录、需保存影响设计的 pending 问题/假设、产生未豁免的设计确认、用户要求记录或修订、Summary 前发现记录缺口时，Explore SHALL 加载共享 Design Record reference。按协议主动维护 pending 内容，用户确认后立即通过 `xirang record` 局部更新；不等待用户要求记录，不另行索要持久化授权。修改已确认内容须用户允许，写入后只报告变化与概况。

          Explore SHALL 在入口运行 `xirang record list --json` 发现当前记录。首次接手、恢复或输出 Summary 前取得必要的完整当前记录；无法确认状态或发生相关 drift 时重新获取依据。普通讨论按需读取条目，复用当前内容，不在每次局部更新前机械重读；需要核对更新时检查 CLI 返回的差异。

          发生上下文压缩、session 切换、相关模型 drift 或无法确认当前状态时，SHALL 重新读取完整记录与状态，并重建受影响的模型或项目证据。记录变化使受影响设计与 Summary 需重查。输出 Summary 前仍须核对已确认意图完整写入记录或明确豁免，不核对记录条目在目标 Delta 中的编译覆盖，并落定已持久化记录、用户明确豁免或无 normative 内容声明之一；不创建空记录，不默认豁免。
        acceptanceCases: []
      - name: 委托可行性实验
        body: |-
          可行性判断 SHALL 使用相关证据与推理，主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，不要求每次新增测试。已有依据不足以解决影响决策的可行性问题时，SHALL 在确认依赖设计前委托 Experimenter 设计并执行最小判别实验。局部证据 SHALL 用于支持已验证部分，不扩大为整个方案已证实，也不因其覆盖有限而忽略其价值。执行受阻或结果不明确时，说明剩余疑点及其对决策的影响，不把运行过实验当作疑点已解决。

          必要的方案可行性实验 SHALL 在 Explore 完成，为 Propose 奠定设计基础。Explore 向专门 Experimenter 提供待回答问题、约束和决策背景；由 Experimenter 自主设计并执行最小实验，交付方法、结果、分析与限制。Explore 依据证据继续比较方案、请求用户确认，不把实验成功当作方案已获采纳。不得以统一只读能力禁令阻止实验编写与执行。

          实验使用当前工作区、临时目录、项目副本或 worktree 等，由主 Agent 与 Experimenter 根据情况选择；框架不预设选择策略，也不把执行细节逐项交用户设计。实验产物不视为正式 Change 实现。

          - Propose 前必须确认某 API 能力：Explore 提供问题与约束，Experimenter 设计并运行最小验证，Explore 将可行性证据和限制用于设计确认。
        acceptanceCases: []
  element:explore-brainstorming:
    declaration:
      identity: explore-brainstorming
      kind: element
      parent: design-exploration
      title: Explore Brainstorming
      definition: Explore Brainstorming 定义 Explore 的设计澄清流程：通过项目证据、一次一问、方案比较和分段确认完善中间设计，委托必要的可行性实验并维护设计记录，交付 Design Summary。它不承担完整 Change 成文或正式项目实现。
    sections:
      - name: Explore 必须执行 brainstorming checklist
        body: |-
          Explore 阶段 SHALL 按当前问题和有效上下文组织 brainstorming checklist，覆盖适用的设计职责：探索项目上下文（evidence-first）、提供 visual companion（如果需要）、一次一问澄清需求、提出 2-3 个方案并对比权衡、分段呈现设计并逐段确认、生成 Design Summary。

          - **完整 brainstorming 流程**

            - 用户调用 explore workflow
            - 系统按当前缺口推进适用设计工作，复用已有理解和确认，不重复执行固定问卷
            - 关于现有代码、架构或技术决策的所有声明必须基于项目证据，不得用通用知识替代项目事实

          - **跳过 visual companion**

            - 用户的需求不涉及视觉内容
            - 系统跳过 visual companion 步骤，直接进入一次一问
        acceptanceCases: []
      - name: 一次一问的提问纪律
        body: |-
          系统 SHALL 主动发现用户尚未考虑的决策点，包括适用的失败结果、事件竞争和时间起点或容差；SHALL 解释备选方案的可观察后果并给出有理由的推荐，每次只问一个问题，等待用户回答后再继续。推荐本身不构成确认。

          - **单个问题等待**

            - 系统需要澄清多个方面
            - 系统先问第一个问题，等待用户回答后再问第二个问题

          - **优先多选题**

            - 问题有明确的几个选项
            - 系统以多选题形式提问，而非开放式问题

          Agent SHALL 区分用户意图、实现方案与技术事实，允许用户只表达意图、只提出路线或混合表达；在确定方案前主动理解现状、问题、期望结果与约束，区分候选路线和明确要求。影响问题定义、方案选择或结果判断的缺口 SHALL 通过项目取证和针对性提问澄清；提问时说明当前理解和疑点，一次一问，复用已明确内容，不采用固定问卷。

          - **只表达意图**：用户说“我想更快地找到问题。”时，理解当前困难、使用情境与希望改善的结果，帮助探索路径，不猜定用户已选择方案。
          - **只提出路线**：用户说“加一个缓存。”时，理解要解决的问题及为何想到缓存，辨别它是候选建议还是明确约束。
          - **混合表达**：用户同时表达目标与路线时，辨别需保留的目标和可调整的路径。
          - **信息已充分**：已有背景、目标与证据足以继续时，复用它们推进，不重复询问或强制实验。
        acceptanceCases: []
      - name: 2-3 方案对比
        body: |-
          存在需要选择的关键方案时，系统 SHALL 提出 2-3 个可行方案并对比权衡；每个方案包含方案描述、优势、劣势、适用场景，并推荐其中一个方案且说明理由。

          - **方案对比呈现**

            - 系统理解了需求且存在尚未确定的关键方案选择
            - 系统提出 2-3 个方案并对比权衡
            - 系统推荐其中一个方案并说明理由

          - **用户选择方案**

            - 用户选择了某个方案或提出修改
            - 系统基于选定方案继续设计

          - **方案对比时加入 ponytail 视角**

            - 系统呈现 2-3 个技术方案，且 ponytail ladder 判断某方案存在不必要的抽象、新依赖或已有平台能力可覆盖的实现
            - 系统 SHALL 用一行指出 ponytailladder 建议（如：「ponytail 说：这个抽象现在不需要，直接调 stdlib 够用。要换成这个吗？」）
            - 系统 SHALL 等待用户确认后才调整方案
            - 若无 ponytailladder 可简化项，系统 SHALL 自然跳过

          已确定的选择 SHALL 复用，不为满足数量制造替代方案。

          Agent SHALL 在推荐或采纳方案前，独立判断方案的可行性及能否在约束下达成预期结果，对用户与自身提出的方案同等评估，并向用户表达自己的判断和关键理由。SHALL 区分事实、推导与关键假设，寻找可能推翻方案的约束或反例。方案采纳不证明技术可行；方案失败本身不证明意图理解错误或目标不可实现。发现问题时先复核方案及假设；证据确实暴露意图歧义或约束冲突时，再澄清对应部分。明确路线要求与目标冲突时，说明冲突及选项，由用户决定调整方向，不擅自改变目标或路线约束。修订后复核依赖结论。

          - **用户路线遇到反证**：依据问题重新比较可行路径，不因某条路线失败直接否定用户目标。
          - **Agent 路线失败**：先检查自身方案和技术假设，不无依据重开意图确认。
          - **明确约束冲突**：用户明确要求的路线无法同时满足目标时，呈现冲突及可调整选项，等待用户选择。
        acceptanceCases: []
      - name: 分段设计呈现
        body: |-
          系统 SHALL 分段呈现并确认适用于当前问题的设计内容。设计确认 SHALL 包含行为、职责边界与关键条件下的可观察验收结果，不只确认技术方案或测试工具。复杂变更还覆盖适用的 architecture、core components、data flow、technology stack、testing strategy 与 risks/trade-offs；窄修改 MAY 省略明显不适用的章节，但 MUST 至少确认 problem、impact scope、approach 与 verification method。Testing Strategy SHALL 先应用共享测试品质（可重复隔离、锁行为不锁结构、单一失败原因，以及难测先改设计），再决定 reuse、modify、add、delete 或 one-time；SHALL NOT 按 Acceptance Case 条数机械规划持久化测试。

          - **逐段确认**

            - 系统准备呈现完整设计
            - 系统依次呈现并确认适用的业务行为、边界、关键验收结果、架构方案、核心组件、数据流、技术栈、测试策略、风险和权衡
            - 不要求 Explore 写完 Contract 的四个 Section、全部 Acceptance Cases 或任务清单

          - **窄修改压缩设计确认**

            - 当前问题不需要独立的组件、数据流或技术栈决策
            - 系统 MAY 省略这些不适用章节
            - SHALL 仍分别确认 problem、impact scope、approach 与 verification method
            - verification method SHALL 仍应用共享测试品质

          - **Testing Strategy 应用测试品质**

            - Testing Strategy 阶段呈现验证计划
            - 系统 SHALL 先说明要防止的可观察行为回归与现有覆盖
            - SHALL 只在现有测试无法保护该行为时规划新增持久化测试
            - SHALL 为每个新增边界说明它能捕获、现有测试捕获不到的缺陷

          - **Testing Strategy 按行为而非 Acceptance Case 规划**

            - 一个 Section 含多个描述同一行为与同一失败原因的 Acceptance Case
            - Testing Strategy SHALL 将它们规划为一条持久化测试或一个验证项
            - SHALL NOT 为每个 Acceptance Case 各规划一个测试文件

          - **Testing Strategy 阶段识别过时测试**

            - 设计涉及架构变更、API 重构、数据布局调整或行为删除
            - 系统 SHALL 读取相关测试并识别假设冲突、重复保护、结构耦合或弱断言测试
            - 系统 SHALL 将它们分类为更新、删除或保留
            - 若项目存在多个测试目录，系统 SHALL 确定权威测试套件

          - **Testing Strategy 阶段分类 persistent 与 one-time verification**

            - Testing Strategy 阶段呈现测试项
            - 系统 SHALL 将每个验证项分类为 persistent 或 one-time verification
            - 对 one-time verification 项，系统 SHALL 不规划 persistent 测试文件
            - 当存在 one-time verification 项时，系统 SHALL 在 Design Summary 的 Testing Strategy 下输出 `One-time Verification` 子节
            - typecheck、build、一次性 grep 与纯制品文本核对 SHALL 归入 one-time，除非它们本身就是该行为的唯一可观察证据

          - **用户要求修改**

            - 用户在某一段提出修改意见
            - 系统修改该段内容并复核依赖它的设计结论
            - 重新呈现受影响内容，等待确认
            - 确认后继续下一段

          - **Test Maintenance 子节格式**

            - 现有测试需要更新、删除或被新测试替代
            - Testing Strategy SHALL 列出 reuse、modify、delete、add 与 one-time 项及原因
            - SHALL 标注 authoritative suite

          - **单方案中发现过度规格化**

            - 系统在讨论单个设计决策（如数据模型、API 设计、组件层次），且 ponytailladder 发现该设计引入了不必要的抽象、新依赖或已有平台能力可覆盖的实现
            - 系统 SHALL 用一行指出简化方式
            - 系统在 ponytailladder 无特别发现时自然跳过，不强制输出
        acceptanceCases: []
      - name: Design Summary 生成
        body: |-
          Explore SHALL 在设计确认和机制自查后生成 conversation-only Design Summary。自查 SHALL 用适用的边界或竞争事件序列检验不变量、时序与失败行为；能依据已确认设计修正的表达或推导错误由 Agent 修正，需要新决策时询问用户。Summary SHALL 保留决策的条件、数值、例外、时序与关键验收结果，区分确认、推荐、未决与用户明确排除的范围；当前目标依赖的未决决策不得以 Agent 自行延期方式放行。复杂语义模型变更 SHALL 明确记录适用的 decisions；窄修改 SHALL 至少汇总 problem、impact scope、approach 与 verification method；natural-language prose SHALL 跟随用户语言，canonical tokens、paths 与 commands SHALL 保持 canonical。 存在已确认设计记录时，输出前 SHALL 完整重载并完成冲突裁决、受影响结论重查；未决冲突与过期检查不能放行 Summary。

          - **Semantic Model Design Summary**

            - 讨论涉及 Semantic Model structure
            - summary SHALL 使用 stable canonical terminology
            - SHALL 区分 authored semantic content、derived views 与 implementation evidence
            - MUST NOT 发明独立持久化 IR

          - **Design Summary 存储**

            - summary 完成
            - SHALL 保留在 conversation
            - SHALL 由用户显式触发 propose

          - **复杂变更的 Design Summary 格式**

            - complex change 的适用设计段落已确认
            - summary SHALL 包含 architecture、components、data flow、technology、testing 与 risks 中适用部分

          - **Design Summary 输出语言**

            - 用户主要使用非 English language
            - natural-language prose SHALL 跟随用户语言
            - canonical tokens、paths 与 commands SHALL 保持 canonical

          - **窄修改的 Design Summary 格式**

            - narrow change 不需要独立 components、data flow 或 technology decisions
            - SHALL 至少汇总 problem、impact scope、approach 与 verification method
        acceptanceCases: []
      - name: 范围检查和拆解建议
        body: |-
          系统 SHALL 在 explore 阶段检查范围，如果过大则建议拆分。

          - **范围过大提示**

            - 用户描述的需求涉及多个独立子系统
            - 系统在探索项目上下文后提示"这个需求涉及多个独立子系统，建议拆分为多个变更"
            - 系统帮助用户识别独立子系统并建议实现顺序

          - **拆分后继续**

            - 用户同意拆分并选择先实现某个子系统
            - 系统针对该子系统继续 brainstorming 流程
        acceptanceCases: []
      - name: 设计确认不是写入授权
        body: 用户选择方案或确认设计段落 SHALL 授权记录相应决定，并据此继续 Explore。该确认不自动授权落实正式项目、修改正式模型或编写完整 Change。pending 信息可按共享协议主动保存；实验委托与执行遵循实验角色职责，不因用户尚未采纳方案而禁止实践求证。
        acceptanceCases: []
      - name: Explore 捕获边界保持 Contract 为可观察行为
        body: |-
          Explore 在已有 change 上发现 insight 时 SHALL 以 Semantic Model 分类 future capture target：Element Contract 变化进入宿主 Element 的 Contract，graph facts 进入 Semantic Delta，implementation decisions 进入 scaffolding；Explore 不直接编写这些最终制品。当前设计经 CLI 进入中间设计记录，显式区分 pending、accepted、excluded；这只是中间依据，不改变最终 capture target，也不授权直接写 Contract 或 Change。

          - **Contract decision 进入宿主 Contract**

            - Explore 发现 element 的可验证 intent、guarantee、constraint、Section 或 Acceptance Case 变化
            - SHALL 将 future capture target 分类为该 element 对应的 Contract
            - SHALL 在 Design Summary 中记录稳定 identity 与 contract scope

          - **Graph decision 进入 Semantic Delta**

            - Explore 发现 Metamodel、element identity、containment、relationship 或 view 变化
            - SHALL 分类到 Semantic Delta
            - SHALL 使用 abstraction/refinement 与 semantic relationship terminology

          - **Scaffolding decision 保持分离**

            - insight 是 motivation、scope、lowering decision、task 或 verification work
            - SHALL 分别路由到 proposal、design 或 tasks
            - MUST NOT 将其写成 Element Contract

          - **重构和实现决策进入 design**

            - Explore 形成 refactor rationale、rejected path 或 implementation strategy
            - SHALL 路由到 `design.md`
            - MUST NOT 写入 Element Contract

          - **Explore 不写入模型**

            - future capture target 已确定
            - 不直接写入目标模型或 Change；在对话 Summary 中标明目标，并经 CLI 记录用户已确认的内容
            - 后续规范制品仍由 Propose 或其他获授权 workflow 生成

          - **Contract decision 进入 owner Contract**

            - Explore 发现 element 的可验证 intent、guarantee、constraint、Section 或 Acceptance Case 变化
            - SHALL 将 future capture target 记录为该 element 的 Contract scope（全局寻址 `<element identity>#<Section name>`，由 propose 写入 change `elements/` delta 单元）
            - SHALL 在 Design Summary 中记录 stable `identity` 与 contract scope

          - **其他 insight 路由到对应制品**

            - Explore 发现 scope、work、verification 或 graph intent change
            - SHALL 分别路由到 proposal、tasks 或 `Semantic Delta`
            - Explore SHALL 不直接写入这些最终制品

          - **可观察行为进入 Contract**

            - Explore 发现 observable behavior contract 变化
            - SHALL 路由到 owner element 的 Contract（宿主 Element 单元）
            - SHALL 记录 stable identity

          - **过时测试的 future capture target**

            - architecture 或 contract change 使 existing tests 过时
            - concrete updates/removals SHALL 路由到 tasks
            - rationale SHALL 路由到 design
        acceptanceCases: []
      - name: Explore 使用 todo 跟踪流程
        body: "`xirang-explore` 的 skill 正文 SHALL 在 todo 工具可用时要求：读取项目 context 前创建唯一的 brainstorming checklist，覆盖 context、适用的 visual decision、一次一问、方案比较、分段确认、自查、Summary 审查与交接，并在每个适用阶段完成时更新。该 checklist 只表示对话流程进度，不授权 main explore agent 创建、编辑或删除项目文件。"
        acceptanceCases: []
      - name: 仅在结构设计中应用项目拆分指导
        body: |-
          Explore Brainstorming SHALL 在需求涉及新增或重组 Element hierarchy 时消费 normalized `decomposition`，并将其用于结构方案比较与 Design Summary；行为、实现或 Contract-only 讨论 SHALL NOT 因该配置被扩展为结构重组。对 `skill` 的调用仍属于结构设计辅助，SHALL NOT 放宽 Explore workflow stage 边界。

          - **探索结构变化**

            - 用户意图会新增 Element、改变 parent 或重组 sibling set
            - Explore 在比较结构方案前使用配置的方法或调用配置的 skill
            - 在 Design Summary 记录已确认的结构方向而不写入 Change artifacts

          - **探索 Contract-only 变化**

            - 用户意图只改变既有 Element Contract 或实现方式
            - Explore 不调用自定义拆分 skill
            - 不因默认拆分方法 产生额外 Architecture Source

          - **custom skill 请求写入**

            - decomposition skill 的指令要求越过 Explore 的记录、实验与正式实现边界
            - 主 Explore Agent 忽略冲突指令，不直接编写正式模型或完整 Change
            - 设计状态通过 Xirang-owned Design Record protocol 管理，结构目标仍只纳入用户确认字段
        acceptanceCases: []
      - name: Explore 主代理维护设计与实验边界
        body: |-
          Explore main agent SHALL 可检查证据、运行查询、提问、比较方案、通过 CLI 维护中间设计记录，并委托 Experimenter 设计与执行必要可行性实验。记录遵守 pending 自主维护及用户独占确认权；实验不形成正式项目实现。主 Agent 不直接编写完整 Change，不修改正式模型或普通生成工作面。不得保留阻止实验的统一只读能力限制。

          获取影响面时 SHALL 先用 arch search 选择 focus identities，再用 identity-only arch impact 获取 refinement、Relationships 与 canonical paths，最后 batch arch query 读取判断所需的完整 Definitions 与 Contracts。实现证据由代码工具获取，不能从 Relationship adjacency 自动推断必须修改，也不能从 identity、title 或残余上下文猜测未读语义。

          生成的 Explore skill SHALL 明确记录维护、实验委托和正式实现之间的权限边界；需要完整 Change 时交 Propose。

          可行性判断 SHALL 使用相关证据与推理，主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，不要求每次新增测试。已有依据不足以解决影响决策的可行性问题时，SHALL 在确认依赖设计前委托 Experimenter 设计并执行最小判别实验。局部证据 SHALL 用于支持已验证部分，不扩大为整个方案已证实，也不因其覆盖有限而忽略其价值。执行受阻或结果不明确时，说明剩余疑点及其对决策的影响，不把运行过实验当作疑点已解决。

          - **局部实验成功**：仅某接口能力得到验证时，使用该事实判断相关部分，不宣称整套方案已通过验证。
        acceptanceCases: []
      - name: Explore 设计循环与总结关口的指导分配
        body: |-
          `xirang-explore` SHALL 在 skill 正文中承载设计循环（Design loop：理解问题、主动澄清缺口、分段确认适用机制或设计部分、评估可行性、按测试质量指导设计验证）以及已有 Change 的捕获规则，进入 Explore 即可使用，不另读设计指南。总结关口与交接由项目根 `.xirang/references/explore/summary.md` 承载，Agent 准备输出 Design Summary 时读取；讨论中途或中途切换阶段时不读取。

          Explore 指导 SHALL NOT 暗示 Explore 可直接编写完整 Change 或落实正式项目；需要完整 Change 时以 `xirang-propose` 逻辑名称路由，记录维护与委托实验按各自角色协议执行。

          - **讨论中途不读取总结关口**
            - Explore 正在逐段确认设计，尚未准备输出 Design Summary
            - Agent 仅依据 skill 正文推进，不读取 `explore/summary.md`

          - **准备总结时读取总结关口**
            - 适用设计已逐段确认，Agent 准备输出 Design Summary
            - Agent 读取 `explore/summary.md` 并按其总结关口检查后再呈现 Summary

          提示词 SHALL 在组合后的上下文中保持精简；在适用位置表达关键判断与边界，复用已有规则，不将同一原则在各阶段重复展开，也不把每个例子或推论都变成独立指令。
        acceptanceCases: []
  element:explore-role:
    declaration:
      identity: explore-role
      kind: element
      parent: agent
      title: Explore Role
      definition: Explore 是 Agent 在 Intent-first Path 中澄清用户意图、范围、影响和设计的工作身份。它结合 Semantic Model、CLI 查询与项目证据推进 Design Exploration，并在用户确认设计后通过 Design Record 经 CLI 立即记录该部分已确认内容；在适用设计确认和记录冲突调和后，交付 conversation-only Design Summary 与可用的记录身份，不编写完整 Change，也不实现项目。
    sections:
      - name: 交付 Design Summary
        body: |-
          Explore Role SHALL 在适用设计确认及当前记录冲突检查通过后向 Propose 交付 conversation-only Design Summary；存在记录时保留其当前文件名以便 Propose 确认来源；无记录时不强制创建。

          - **Explore 活动完成**

            - 适用设计已确认，存在时的记录已重载且无未决冲突
            - 交付有效 Summary 与可用来源身份，不以记录取代完整设计。
        acceptanceCases: []
      - name: 不实现项目
        body: Explore Role SHALL NOT 落实正式项目改动。必要的可行性实验可由 Experimenter 编写并运行；实验结果用于设计判断，不作为正式 Change 已实现的交付。设计稳定后进入 Propose 成文。
        acceptanceCases: []
      - name: 维护中间设计并委托实验
        body: |-
          Explore Role SHALL 通过 CLI 维护当前设计记录，可自主保存 pending 问题、假设与建议；accepted、excluded 及已确认内容的实质修订由用户决定。必要可行性实验委托 Experimenter 同时设计和执行，提供问题、约束及背景，并消费其证据继续设计。

          Explore 不写完整 Change、不提升正式模型，也不落实正式项目改动；允许实验所需的编写、运行及记录维护。用户确认设计只授权相应记录变化，不自行推导为普通项目文件、生成工作面或 Change 制品的修改授权。
        acceptanceCases: []
      - name: 按需读取并恢复当前语义
        body: |-
          Explore 工作身份 SHALL 按当前设计问题渐进读取 Semantic Model：先定位候选与范围，再读取所选 identity 的完整 Declaration，并仅在需要判断规范承诺时读取完整 Contract。Explore SHALL 复用当前阶段内仍有效的读取结果；不得将普通讨论或每次局部记录更新变成完整读取仪式。

          当上下文压缩、会话切换、发现记录已变化、相关模型 drift 或无法确定当前状态时，Explore SHALL 重新建立完整记录、状态与受影响模型语义依据。未重新读取的 Definition 或 Contract 不得从 identity、title、旧摘要、残余对话或实现证据推断。每次扩大读取须对应明确问题，且读取范围不得超过回答该问题所需的 identities。
        acceptanceCases: []
      - name: 形成有依据的设计判断
        body: |-
          Agent SHALL 区分用户意图、实现方案与技术事实，允许用户只表达意图、只提出路线或混合表达；在确定方案前主动理解现状、问题、期望结果与约束，区分候选路线和明确要求。影响问题定义、方案选择或结果判断的缺口 SHALL 通过项目取证和针对性提问澄清；提问时说明当前理解和疑点，一次一问，复用已明确内容，不采用固定问卷。

          Agent SHALL 根据目标和约束同等审视用户与自身提出的方案，区分事实、推导与关键假设，寻找可能推翻方案的约束或反例。方案采纳不证明技术可行；方案失败本身不证明意图理解错误或目标不可实现。发现问题时先复核方案及假设；证据确实暴露意图歧义或约束冲突时，再澄清对应部分。明确路线要求与目标冲突时，说明冲突及选项，由用户决定调整方向，不擅自改变目标或路线约束。修订后复核依赖结论。

          可行性判断 SHALL 使用已有证据与推理能力，不要求每次新增测试。已有依据不足以解决影响决策的可行性问题时，SHALL 在确认依赖设计前委托 Experimenter 设计并执行最小判别实验。局部证据 SHALL 用于支持已验证部分，不扩大为整个方案已证实，也不因其覆盖有限而忽略其价值。执行受阻或结果不明确时，说明剩余疑点及其对决策的影响，不把运行过实验当作疑点已解决。

          Agent SHALL 以明确的可观察验收结果衔接后续实现与反馈；实验不代替正式项目验收。
        acceptanceCases: []
  element:framework-identity:
    declaration:
      identity: framework-identity
      kind: element
      parent: semantic-objects
      title: Framework Identity
      definition: Framework Identity 定义息壤开发框架的统一产品身份：唯一 `xirang` CLI 可执行入口、隐藏 `.xirang` durable workspace 与无兼容层合同。它是项目级身份不变量，可直接在 Project Root 下独立演进，不依赖实现结构。
    sections:
      - name: CLI 可执行命令 SHALL 为 xirang
        body: |-
          息壤 CLI 的唯一可执行命令 SHALL 为 `xirang`，不提供其他命令别名。

          - **运行 CLI 命令**

            - 用户在终端执行 `xirang --help`
            - 系统 SHALL 显示息壤 CLI 帮助信息
            - 帮助信息 SHALL 包含 `xirang` 作为命令名称

          - **尝试使用其他命令名称**

            - 用户尝试通过其他命令名称调用本框架
            - 系统 SHALL 报告命令不存在
            - SHALL NOT 自动路由到 `xirang`

          - **Shell completion**

            - 用户安装 shell completion
            - 补全脚本 SHALL 为 `xirang` 命令注册
            - SHALL NOT 为其他命令名称注册
        acceptanceCases: []
      - name: 项目工作区 SHALL 为 .xirang
        body: |-
          目标项目的息壤 durable workspace SHALL 位于项目根目录 `.xirang/`。Project Setup、Candidate 与 history 均 SHALL 使用该唯一 workspace，且 SHALL NOT 回退或双写其他目录。

          - **Setup 新项目**

            - 用户运行 `xirang setup`
            - 系统 SHALL 创建 `.xirang/` durable core
            - SHALL NOT 创建 non-hidden legacy workspace

          - **跨平台路径处理**

            - CLI 在 Windows、macOS 或 Linux 构建 `.xirang/` 路径
            - SHALL 使用 `path.join()` 或 `path.resolve()`
            - SHALL NOT 硬编码路径分隔符
        acceptanceCases: []
      - name: 工作区目录结构 SHALL 完整
        body: |-
          `.xirang/` SHALL 包含 formal Semantic Model、change-local deltas、Agent references 和配置，并 MAY 按操作需要物化一个 active Candidate 与 durable history。

          - **标准工作区结构**

            - 初始化息壤项目
            - durable core SHALL 包含四分区模型、`changes/`、`references/` 和 `config.yaml`
            - Project Build MAY 物化 `.xirang/candidate/`
            - promotion 和 retired workspace cleanup MAY 物化 `.xirang/history/`
            - SHALL NOT 物化 active bootstrap 或 migration workspaces

          - **History 不是 fallback source**

            - CLI 读取 formal model
            - SHALL 只读取 `.xirang/model/`
            - SHALL NOT 从 `.xirang/history/` 自动恢复或补全 source
        acceptanceCases: []
      - name: CLI 命令引用 SHALL 一致
        body: |-
          所有 active user-facing documentation、generated workflow templates、Agent instructions、skills、prompts 和 active Element Contracts SHALL 仅引用当前 `xirang --help` 暴露的命令与当前 managed skill names。

          - **Project Build command references**

            - active surface 描述 setup 或 Project Build
            - SHALL 使用 `xirang setup`、`xirang candidate init|status|validate|promote` 与 `xirang-build`
            - SHALL NOT 使用退役命令名或 bootstrap 工作流名称

          - **Archive history 残留**

            - stale references 仅存在于 `.xirang/changes/archive/**` 或 `.xirang/history/**`
            - MAY 将其保留为历史证据
            - active surfaces SHALL NOT 从这些文件生成 guidance
        acceptanceCases: []
      - name: 不提供迁移兼容层
        body: |-
          息壤 SHALL NOT 提供其他命令别名、non-hidden legacy workspace 回退或自动迁移工具。

          - **无命令别名**

            - CLI 注册可执行命令
            - 系统 SHALL 仅注册 `xirang`
            - SHALL NOT 注册其他别名

          - **无目录双读**

            - CLI 读取项目配置、模型或 changes
            - 系统 SHALL 仅从 `.xirang/` 读取
            - SHALL NOT 回退到 non-hidden legacy workspace 或提示迁移

          - **无自动迁移工具**

            - 用户在仅含 non-hidden legacy workspace 的项目运行 `xirang` 命令
            - 系统 SHALL 报告未找到 `.xirang/` 项目
            - SHALL NOT 自动迁移该 workspace
        acceptanceCases: []
      - name: Telemetry command identity SHALL 为 xirang
        body: |-
          Telemetry events SHALL 使用 `xirang` 作为 executable identity，并使用当前 command path 作为 command property。

          - **记录 setup**
            - 用户执行 `xirang setup`
            - telemetry SHALL 记录 command `setup`
            - SHALL NOT 记录 `init`

          - **记录 Candidate subcommand**
            - 用户执行 `xirang candidate validate`
            - telemetry SHALL 记录完整 command path `candidate:validate`
            - SHALL NOT 记录 Candidate paths、digest 或项目内容
        acceptanceCases: []
      - name: Package.json bin entry SHALL 为 xirang
        body: |-
          npm package 的 bin entry SHALL 为 `xirang`。

          - **npm 安装后可执行**

            - 用户通过 npm 安装框架
            - 系统 SHALL 在 PATH 中创建 `xirang` 可执行链接
            - SHALL NOT 创建其他框架命令链接
        acceptanceCases: []
      - name: CLI 向后兼容边界
        body: |-
          息壤 CLI 的版本演进 MAY 直接改变既有用法，SHALL NOT 承诺旧版本用法在新版本中继续可用；不得仅因旧用法存在就要求 CLI 提供兼容层。升级后的适配由用户与 Agent 协作完成，CLI 不承担为旧用法提供兼容支持的义务。此边界不要求每次更新都破坏兼容性，也不撤销跨平台路径正确性和用户文件所有权保护。

          - **不兼容入口退役**：新版本不再提供旧入口时，用户与 Agent 处理既有工作区的适配；CLI 不必为该旧入口提供别名或自动迁移工具。
        acceptanceCases: []
  element:hierarchical-elements:
    declaration:
      identity: hierarchical-elements
      kind: element
      parent: semantic-model
      title: Hierarchical Elements
      definition: 从 Project Root 开始、可任意深入的项目抽象结构。每个 Element 表达项目在某一抽象层级上可独立理解的语义单元，父 Element 表达较高层抽象，子 Element 对其进一步精化。
    sections:
      - name: 以父子层级精化语义
        body: |-
          Hierarchical Elements SHALL 只有一个 Project Root；每个非根 Element SHALL 通过显式 parent identity 归属父 Element，子 Element SHALL 对父 Element 作进一步精化。

          - **下钻项目抽象**

            - 用户从一个 Element 查看其 children
            - 每个 child 在更具体的抽象层级细化该 Element

          - **唯一 Project Root 校验通过**
            - 模型包含一个标记为 root 的 project element 且其他 elements 均可追溯到该 root
            - root validation SHALL 通过
        acceptanceCases: []
      - name: 联合声明与契约
        body: |-
          每个 Element SHALL 由 Element Declaration 与其至多一个 Element Contract 共同表达，且 Contract 是否必需 SHALL 由对应 Element Kind 决定。

          - **理解一个 Element**

            - Agent 读取一个 Element
            - Agent 联合其 Declaration 与 Contract 判断结构身份和规范行为
        acceptanceCases: []
      - name: Containment 表达抽象精化
        body: |-
          非根 Element 的 parent SHALL 表达其高层抽象；`belongs_to`、`refines` 与 `abstracts` SHALL NOT 作为重复的持久化 Relationship edges。

          - **多层精化合法**

            - 模型使用任意深度的 single-parent nesting 且满足全部可选 Metamodel constraints
            - containment validation SHALL 通过，query SHALL 返回 parent、children 与 depth
        acceptanceCases: []
  element:implementation-first-path:
    declaration:
      identity: implementation-first-path
      kind: element
      parent: change-formation
      title: Implementation-first Path
      definition: Implementation-first Path 是 Change Formation 的路径之一：从已发生的项目实现出发，再形成完整 Change。该路径通过 Snack 对照 Semantic Model 与实现证据，形成完整 Change。
    sections:
      - name: 从已发生实现出发
        body: |-
          Implementation-first Path SHALL 以已经发生的项目实现为形成 Change 的起点。

          - **实现先于 Change**
            - 项目改动已经存在
            - Agent 不重做标准 Apply
        acceptanceCases: []
      - name: 通过 Snack 对照模型与证据
        body: |-
          Implementation-first Path SHALL 通过 Snack 对照 Semantic Model 与实现证据。

          - **识别语义影响**
            - Snack 检查已有实现
            - 它结合模型与证据识别影响面
        acceptanceCases: []
      - name: 形成完整 Change
        body: |-
          Implementation-first Path SHALL 通过 Snack 形成完整 Change。

          - **Snack Formation 完成**
            - Delta 与适用 Plan 已完整并确认
            - 已有实现获得对应的完整 Change
        acceptanceCases: []
      - name: 不生成执行任务清单
        body: |-
          Implementation-first Path SHALL 因实现已经完成而不生成 `tasks.md`。

          - **编写 Change Plan**
            - Snack 记录已有实现的意图与决策
            - Plan 不包含执行任务清单
        acceptanceCases: []
      - name: 移交验证与收束
        body: |-
          Implementation-first Path 形成完整 Change 后 SHALL 进入后续验证与 Change Closure。

          - **已有实现完成调和**
            - Formation 审查与确认通过
            - 当前实现交由 Verify 独立评估
        acceptanceCases: []
  element:intent-first-path:
    declaration:
      identity: intent-first-path
      kind: element
      parent: change-formation
      title: Intent-first Path
      definition: Intent-first Path 是 Change Formation 的路径之一：从用户意图出发，先形成 Change，再进入实现。Explore 澄清需要讨论的设计，Propose 基于充分确认的意图形成完整 Change；用户可在 Explore、Propose 与 Apply 之间切换，但开工要求完整 Change 及明确实施授权。
    sections:
      - name: 从用户意图出发
        body: |-
          Intent-first Path SHALL 以尚待形成 Change 的用户意图为起点，并在项目实现前形成 Change。

          - **用户提出新意图**
            - 目标实现尚未发生
            - Agent 先进入 Formation
        acceptanceCases: []
      - name: 先由 Explore 形成 Change 雏形
        body: 设计尚需系统澄清时，Intent-first Path SHALL 通过 Explore 澄清意图、范围与影响，在满足 Explore 自身门禁时形成不持久化的 Design Summary。若已确认依据足以形成 Change，SHALL 不强制先执行 Explore 或另行接受 Summary。
        acceptanceCases: []
      - name: 再由 Propose 形成完整 Change
        body: Intent-first Path SHALL 通过 Propose 将已确认意图收成包含 Semantic Delta 与 Change Plan 的完整 Change；已有适用 Summary 时复用，没有 Summary 时直接核对当前设计依据与待确认决策。用户可随时切换或返回 Explore、Propose 或 Apply，无需上一阶段宣布完成；阶段切换 SHALL NOT 代替各阶段的动作授权、准备或校验。
        acceptanceCases: []
      - name: Formation 后方可实现
        body: |-
          对于 Intent-first Path，Apply SHALL 只在用户明确授权实施、整个 Change 的目标相关决策已解决、Delta 与 Plan 完整，且满足 Apply 入口要求时开始或恢复实现。SHALL NOT 要求另行接受整份 Change，也不允许对当前 Change 局部开工。

          - **完整 Change 审阅后用户要求实施**
            - 用户未另行接受 Summary 或整份 Change，其他开工条件具备
            - 进入 Apply 并完成入口检查后开始实现。

          - **只有设计确认**
            - 还有影响目标的待决事项，或未获明确实施授权
            - 项目实现不得开始。
        acceptanceCases: []
  element:interaction-surfaces:
    declaration:
      identity: interaction-surfaces
      kind: element
      parent: collaboration-structure
      title: Interaction Surfaces
      definition: Interaction Surfaces 是 Realization 中供用户与 Agents 配置、理解和操作息壤的交互界面体系。它建立和维护息壤项目、项目配置与 Agent 工具集成，提供确定性操作，并以 Views 呈现 Semantic Model 与 Change-derived information；CLI 支持 Text Presentation，Web 支持 Visual Presentation。
    sections:
      - name: 维护项目与工具集成
        body: |-
          Interaction Surfaces SHALL 建立和维护息壤项目、项目配置与 Agent 工具集成。

          - **配置项目**

            - 用户建立或更新息壤项目
            - 界面维护项目与所选 Agent 工具的配置
        acceptanceCases: []
      - name: 提供确定性操作
        body: |-
          Interaction Surfaces SHALL 为 Realization 提供确定性操作。

          - **重复相同有效操作**

            - CLI 接收相同有效输入
            - 操作产生一致结果
        acceptanceCases: []
      - name: 通过 Views 呈现语义信息
        body: |-
          Interaction Surfaces SHALL 以 Views 呈现 Semantic Model 与 Change-derived information。

          - **用户浏览 Change**

            - 用户选择一个活动 Change
            - 界面使用适用 View 呈现模型和差异
        acceptanceCases: []
      - name: 不构成语义来源
        body: |-
          Interaction Surfaces SHALL NOT 构成新的规范性语义来源。

          - **界面显示派生信息**

            - 界面组织或布局模型信息
            - 规范语义仍由 Semantic Model、Change 与用户决策决定
        acceptanceCases: []
      - name: 保持呈现方法非独占
        body: |-
          CLI、Web 与 Neovim 对 Text Presentation 和 Visual Presentation 的支持 SHALL NOT 表示某种呈现方法被某一界面独占。CLI 与 Neovim 可支持 Text Presentation，Web 支持 Visual Presentation。

          - 用户通过 Neovim 查看 Change 的模型前后文本差异时，界面以人类可读文本传达 Change-derived information。
          - 交互界面之间的呈现方式不改变 Semantic Model 或 Change 的规范性语义。
        acceptanceCases: []
      - name: 由 CLI、Web 与 Neovim 组成
        body: |-
          Interaction Surfaces SHALL 由 CLI、Web 与 Neovim 三类交互界面共同支撑 Realization，各自提供确定性操作或语义呈现能力。

          - 用户或 Agent 需要配置、操作或理解息壤时，可使用 CLI、Web 或 Neovim 中适用的界面。
          - CLI 提供确定性操作与结构化数据；Web 提供浏览器可视化浏览；Neovim 提供 Change 文件级文本审阅。
        acceptanceCases: []
  element:internal-agents:
    declaration:
      identity: internal-agents
      kind: element
      parent: agents
      title: Internal Agents
      definition: Internal Agents 是在与主 Agent 隔离的上下文中接受委托、独立取得依据并交付结果的执行主体，独立区分于端到端编排身份。它们包含只读 Reviewer、按检查或实施模式受托的 Optimizer 与 Experimenter，各角色按职责执行审查、优化或实验；不承担用户设计确认、Change 关闭或 Semantic Model 提升。
    sections:
      - name: 在 Clean Context 中判断
        body: Internal Agents SHALL 在与主 Agent 隔离的上下文中接受委托并独立工作。Reviewer 在不受实现过程判断影响的 clean context 中评估；新的 Optimization 探索由 fresh-context Opt 独立读取并执行，中断恢复可在旧执行者停止后由原 Opt 或接手者继续同一委托；Experimenter 独立设计与执行所委托实验。
        acceptanceCases: []
      - name: 独立读取判断依据
        body: |-
          Internal Agents SHALL 按角色与委托问题独立读取所需依据。Reviewer、Optimizer 读取 Semantic Model、Change 与当前项目证据；Experimenter 读取问题、约束、决策背景和所需项目证据，不要求尚未形成的完整 Change。

          内部角色 SHALL NOT 自动继承 stageRules.apply，也不以 Reviewer、Optimizer 或 Experimenter 注册阶段规则键；协调者传入任务相关项目约束。
        acceptanceCases: []
      - name: 输出结构化结论
        body: Internal Agents SHALL 向主 Agent 返回足以支持后续编排的证据与结果。Reviewer 返回所评估范围的独立结论与修正事项；Opt 在 inspection 返回证据化机会及预期收益、成本风险和验证方法或停止依据，在 implementation 返回实际保留改动、行为保持依据、测试与证据、放弃及遗留问题、后续建议；Experimenter 返回方法、观察结果与限制。Opt 的交付不决定整个 Optimization 完成，其自测不作为独立 Review；主 Agent 决定后续投入与最终验证，不替用户确认设计。
        acceptanceCases: []
      - name: 不关闭 Change
        body: |-
          Internal Agents SHALL NOT 关闭 Change。

          - **验证结论通过**

            - Internal Agent 判断当前状态满足门禁
            - Closure 仍由 Agent 编排
        acceptanceCases: []
      - name: 不提升 Semantic Model
        body: |-
          Internal Agents SHALL NOT 提升 Semantic Model。

          - **Candidate 通过评估**

            - Internal Agent 没有发现阻塞问题
            - 它不执行 promotion
        acceptanceCases: []
      - name: 不替代确定性查询
        body: |-
          影响发现、模型导航和关系查询 SHALL 由 CLI 与 Web 承担，而不是由 Internal Agents 重做。

          - **需要模型影响上下文**

            - Internal Agent 需要确定性关系信息
            - 它消费 Interaction Surface 提供的结果
        acceptanceCases: []
      - name: 按角色限定操作能力
        body: Reviewer SHALL 只读判断，不修改项目、Change、Quality、Checkpoint 或 Git history；其工具可用范围与主 Agent 相同，不以工具白名单、编辑否决或硬只读沙箱代替行为约束。Optimizer SHALL 在 inspection 模式只读检查，在 implementation 模式仅于授权组范围修改相关实现与测试、执行局部验证，缺失对应测试时先补后改；结果提交由协调者负责；Experimenter MAY 编写并执行受托实验。三者均不承担用户确认、正式模型提升或 Change 关闭，最终验证范围由主 Agent 决定。
        acceptanceCases: []
  element:metamodel:
    declaration:
      identity: metamodel
      kind: element
      parent: semantic-model
      title: Metamodel
      definition: Semantic Model 使用的可扩展语义记法。它声明用于表达 Hierarchical Elements 的 Element Kinds 与用于表达 Relationships 的 Relationship Kinds，并可为每种 Kind 定义其所有实例共享的语义。
    sections:
      - name: 声明模型记法
        body: |-
          Metamodel SHALL 以稳定 identity 声明 Element Kinds 与 Relationship Kinds，并可规定各 Kind 的共享语义、契约策略、层级约束与关系端点约束。

          - **验证模型实体**

            - Element 或 Relationship 引用一个 Kind
            - 该 Kind 在 Metamodel 中存在且实体满足其约束
        acceptanceCases: []
      - name: 联合理解 Kind 变更
        body: |-
          Metamodel Kind 的变化 SHALL 与使用该 Kind 的 Element Declarations 或 Relationships 联合验证。

          - **修改 Kind 约束**

            - 一个 Kind 的共享约束发生变化
            - 目标模型中的全部相关实例按新约束重新验证
        acceptanceCases: []
      - name: 使用规范 Kind 字段
        body: |-
          Element Kind SHALL 声明 `identity` 与 `contract`，并可声明 `root`、`parents`、`children`、`nodePresentation`；`nodePresentation` SHALL 是可选 mapping，可声明 `shape`、`color`、`border`，其值域由 Xirang 与 LikeC4 适配所使用的显式枚举定义并由校验器约束。Relationship Kind SHALL 声明 `identity`，并可声明 `sourceKinds`、`targetKinds` 与 Kind 级 `presentation`；`presentation` SHALL 是可选 mapping，仅可声明 `color`、`line`、`head`、`tail`，各字段值域 SHALL 完整复用 LikeC4 公开支持的对应合法集合并由 Xirang 输入校验器严格执行。Kind 正文可表达其所有实例共享的语义。

          - **声明受约束 Relationship Kind**

            - Relationship Kind 限制允许的 endpoint Kinds
            - Metamodel 以 `sourceKinds` 与 `targetKinds` 声明并由模型校验器执行约束

          - **Element Kind 声明节点呈现**

            - Element Kind 声明合法 `nodePresentation`
            - 呈现只作为全局默认节点呈现，不改变该 Kind 的规范语义
            - 校验器验证字段和值合法性

          - **Relationship Kind 声明关系呈现**

            - Relationship Kind 声明合法 `presentation`
            - 该 Kind 的全部 Relationship instances 共享已声明的 `color`、`line`、`head` 与 `tail`
            - 未声明子字段分别继承 LikeC4 默认值
            - presentation 不改变 Relationship 的规范语义或 identity

          - **Relationship presentation 缺失**

            - Relationship Kind 未声明 `presentation`
            - 该 Kind 的 Relationships 使用 LikeC4 默认关系呈现

          - **非法 Kind presentation 被拒绝**

            - `nodePresentation` 或 Relationship `presentation` 包含未知字段、非法值或错误类型
            - 模型校验器返回 `ERROR`
            - 系统不将未知值自由透传给 LikeC4 renderer
        acceptanceCases: []
      - name: 默认开放 nesting
        body: |-
          未声明的 Kind pair constraint 不构成隐式禁止；显式声明的 parent/child 约束 SHALL 由验证器执行。

          - **未声明约束时通过**

            - parent kind 与 child kind 均存在且 Metamodel 未声明对应限制
            - containment SHALL 通过验证，不因深度或 kind pair 未列入固定表而失败
        acceptanceCases: []
  element:neovim:
    declaration:
      identity: neovim
      kind: element
      parent: interaction-surfaces
      title: Neovim
      definition: Neovim 是面向 Xirang 用户的编辑器内文本交互界面，独立建模以承载在 Neovim 中审阅活动 Change 的交互职责。它包含 Change Delta 文件的模型前后对比、Change Plan 阅读及返回源文件编辑的导航；不负责 Semantic Delta 编译、模型持久化或 Web 的图形化浏览，也不构成规范性语义来源。它与提供确定性操作的 CLI、提供浏览器可视化浏览的 Web 相区别。
    sections:
      - name: 浏览 Change 内容
        body: |-
          Neovim SHALL 为一个活动 Change 提供独立审阅 tab 与不影响全局 quickfix 列表的左侧文件列表。列表 SHALL 按 Delta 分区分组且可展开，列出 Change 中实际存在的全部 Delta 文件，并列出实际存在的 `proposal.md`、`design.md` 与 `tasks.md`。用户 SHALL 可通过 `<Tab>` 与 `<S-Tab>` 在列表条目间切换。

          - Delta 文件按 `elements/`、`metamodel/`、`relationships/` 与 `views/` 分组。
          - Plan 文件作为 Change 专属条目呈现，不混入全局 quickfix 或 Change 之外的内容。
        acceptanceCases: []
      - name: 对比 Semantic Delta 对应的完整模型内容
        body: |-
          Neovim SHALL 将 Delta 源文件对应的模型内容呈现为左右两栏：左侧是当前 Semantic Model 对应的完整内容且只读，右侧是应用整个 Change 后 Expected Semantic Model 对应的完整内容且可编辑，并自动执行文本 diff。两侧 SHALL 使用一致的展示规范化。Delta 文件自身的差量内容 SHALL NOT 被误作完整目标模型内容。Plan 文件 SHALL 单栏只读呈现。

          - Relationship Delta 文件与其它 Delta 文件使用相同对比方式；关系文件包含多条操作时，两侧呈现对应的完整关系容器。
          - ADDED 对象的当前侧为空，REMOVED 对象的目标侧为空。
          - Expected Semantic Model 使用 Neovim 内存缓冲区承载编辑；临时投影不直接覆盖 Delta 源文件，Formal Semantic Model 不接受写入。
        acceptanceCases: []
      - name: 定位源文件并刷新审阅
        body: |-
          用户 SHALL 能从审阅条目跳转至对应的真实 Change 源文件编辑。Change 源文件保存或当前 Semantic Model 变化后，Neovim SHALL 自动重新取得审阅投影并更新文件列表与对比内容。通过右侧 Expected Semantic Model 保存成功后，Neovim SHALL 在现有审阅 tab 内刷新投影，并保留当前 Delta 源文件、焦点窗格、左右光标与视口位置、列表展开状态及宽度；重新呈现后的光标位置 SHALL 限制在有效范围内。首次打开时 Change 无效，Neovim SHALL 不创建审阅 tab，仅在消息区域提示无效；已打开的审阅在重新计算发现无效时 SHALL 撤下旧对比并提示无效，不得继续显示过期结果。

          - 跳转编辑的目标是 Change 中对应的真实 Delta 或 Plan 文件，而非临时展示内容。
          - 当前 Change 或模型发生变化后，较早开始的异步投影结果 SHALL NOT 覆盖更新的结果。
          - 写回失败时，Neovim 保留右侧编辑草稿，不以旧投影覆盖它。

          Change 选择 SHALL 从成功的 list 查询解析完整 changes 数据，审阅 SHALL 从成功的 show --review 查询读取完整模型与 Plan 数据；命令失败时从 stderr 读取诊断，不把缺失或部分结果当作有效查询。通道调整 SHALL 保留现有刷新、异步顺序及视图状态保证。
        acceptanceCases: []
      - name: 保存 Expected Semantic Model 微调
        body: |-
          用户 SHALL 能通过保存右侧完整 Expected Semantic Model 文本请求 CLI 写回当前 Delta 源文件。Neovim SHALL 只允许编辑右侧目标模型，左侧当前模型与 Plan 保持只读。CLI 报告被忽略的不支持字段时，Neovim SHALL 在 status bar 提示用户；受支持的 `definition` 与 Contract Section 修改仍 SHALL 正常保存。写回失败时 SHALL 保留草稿供继续编辑或重试。

          - **修改 Definition**

            - 用户修改可见 Element 的 `definition` 并保存
            - CLI 将完整目标 Definition 写回对应的 Element Declaration `MODIFIED` Entry

          - **微调或删除 Section 内容**

            - 用户修改 Section 正文、Acceptance Cases 或删除 Section 中部分内容并保存
            - CLI 将该 Section 写为 `MODIFIED`

          - **增加、删除或改名 Section**

            - 用户新增完整 Section、删除整个 Section，或修改现有 Section 标题并保存
            - 新 Section 写为 `ADDED`，删除的 Section 写为 `REMOVED`，标题修改写为旧 Section `REMOVED` 与新标题 Section `ADDED`

          - **混合支持与不支持编辑**

            - 用户同时修改 `definition` 或 Contract Sections，以及 `identity`、`title`、`kind`、`parent` 或其它不支持内容
            - CLI 保存支持的修改，忽略其它修改
            - Neovim 在 status bar 提示被忽略的修改，成功刷新后显示 CLI 接受的目标内容

          - **保存无效目标**

            - CLI 拒绝写回并返回错误诊断
            - Neovim 保留用户的右侧草稿，左侧仍不可编辑

          Neovim SHALL 根据 CLI 退出码判断保存结果：退出码 0 且 stdout 为空时仍视为保存成功，并在现有 tab 刷新 accepted projection；stdout 有 ignoredChanges 时继续在 status bar 展示被忽略字段。非零退出码时 SHALL 读取 stderr 中的结构化诊断、呈现具体失败并保留未保存草稿。stdout 为空不得被当作 JSON 解码失败或保存失败。
        acceptanceCases: []
  element:optimization:
    declaration:
      identity: optimization
      kind: element
      parent: quality
      title: Optimization
      definition: Optimization 是 Quality 中保持目标语义与行为的实现改进活动，独立承载只读机会发现、授权组实施、局部验证和结果交付。它从独立基线 Review 后的干净上下文检查开始，协调者选择实施范围、后续投入和验证范围，Reviewer 评估累计保留改动。代码历史与恢复由 Git 承载，不由 Quality 复制。
    sections:
      - name: 读取完整优化依据
        body: |-
          Optimization SHALL 读取 Semantic Model、Change、当前代码、通过的基线 Review 及其 commit、Opt 委托范围、项目证据与既有 Opt opinions。后续委托基于累计改动后的实际状态，不能假定基线 Review 审查过这些改动；代码恢复依据从 Git history 取得，不依赖 Quality checkpoint。

          每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。
        acceptanceCases: []
      - name: 优先消除不必要复杂度
        body: |-
          Optimization SHALL 优先识别可删除或简化的不必要复杂度。

          - **正确实现含冗余复杂度**

            - 删除或简化可保持行为
            - Optimization 将其作为候选事项

          抽象增加、合并或删除 SHALL 按对职责、控制流和修改局部性的具体收益判断；函数、文件、层数和体积本身不决定优劣。
        acceptanceCases: []
      - name: 优化必须存在的工作
        body: |-
          Optimization SHALL 评估必要工作是否可通过更合适的算法、数据结构、控制流、I/O 或资源使用提高效率。

          - **必要工作存在可证明低效**

            - 更合适实现可保持目标语义
            - Optimization 可形成候选事项
        acceptanceCases: []
      - name: 只选择有价值且可验证的事项
        body: |-
          选中的优化 SHALL 有可说明的实际收益、充分代码证据、目标语义与行为保持约束、相称的成本风险和可执行验证。Opt 与主 Agent 根据证据及委托约束判断价值，不要求固定收益等级或 CLI 门槛。用户给出的收益、范围、预算与停止条件 SHALL 遵守；没有新证据或实质进展的重复尝试 SHALL 停止，并在交付 Opt opinion 时记录处理结果。

          - **收益无法证明**：仅重排代码而无效果或收益依赖未知条件时，不声称已证明收益；获得适用证据后再判断是否实施。
        acceptanceCases: []
      - name: 语义变化形成新 Change
        body: |-
          改变 Expected Semantic Model 的建议 SHALL 形成新的 Change。

          - **建议会改变目标行为**

            - 候选方向不是行为保持优化
            - 它不在当前 Optimization 中实施
        acceptanceCases: []
      - name: 无需继续优化时完成
        body: |-
          通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

          Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          Opt opinion SHALL 按模式报告机会、实际保留结果、验证、失败或放弃事项及继续建议，不要求证明不存在更多机会。适用测试在实施过程中运行，Quality 不保存原始测试输出或判断其客观成功。
        acceptanceCases: []
      - name: 在独立审查基线后开始
        body: Optimization SHALL 在实现通过独立 full-change Review 后默认启动干净上下文的只读检查；协调者不以自己的无需优化判断替代这次独立发现。实施只在明确授权后开始。后续 Opt 可基于累计优化状态，不强制每批取得新基线 Review。实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。
        acceptanceCases: []
      - name: 委托内执行与局部验证
        body: |-
          inspection SHALL 独立只读评估当前实现，动态选择可读性、可维护性、认知与结构复杂度、性能、资源、健壮性、封装、类型安全、扩展性等适用维度，允许评估未列出的相关维度。返回具有具体代码证据的机会、预期收益、成本、风险和验证方法，或说明无需继续。结构信号本身不能证明修改价值，程序体积小不能作为无需维护质量评估的依据。

          implementation SHALL 仅实施获授权的一组相关改进并验证行为，保持目标语义和项目行为；可在组内连续修改、合并与局部验证后统一交付，不要求每个函数修改后交回。范围外机会只报告、不自行实施。既有发现和尝试是结合当前实现重新评估的证据，不是必须保留的结论；没有改动是合法结果，不为证明任务价值制造工作。

          实施前 SHALL 检查对应测试并补足缺失保护，实施后运行局部验证，低风险不免除测试。协调者判断最终验证范围，自测不代替独立 Review。
        acceptanceCases: []
      - name: 按证据处理问题
        body: Opt SHALL 区分优化引入的问题、优化前已存在且被基线 Review 漏掉的当前 Change 正确性缺陷、无关历史问题及需求契约冲突。优化问题可依据 Git 中实际代码状态局部修正或撤销；基线缺陷的证据 SHALL 交给主 Agent 判断并安排修复，可继续委托 Opt 或由主 Agent 处理，修正必须形成不同 Git commit，并经针对问题及影响的独立 Review 后才能作为已处理。无关历史问题记录在 Opt opinion 并告知，不自动扩大范围；需求契约冲突交给主 Agent 澄清，需要用户决策时询问用户，不擅改目标语义。无法确认恢复可靠时停止并交回主 Agent，不以未解决状态完成。
        acceptanceCases: []
      - name: 按实际影响确定文件范围
        body: |-
          Opt SHALL 以当前 Change 目标和证据化影响为界，按需追踪调用、依赖及其他调用方，允许必要的实现/测试文件新增、删除或移动，不固定为原文件列表或一层依赖。

          - **公共辅助函数**：优化当前 Change 新增的查询逻辑需要调整其调用的公共辅助函数，可以纳入，但必须检查其他调用方；顺便重构另一套无关查询系统超出本次委托。
        acceptanceCases: []
  element:optimization-execution:
    declaration:
      identity: optimization-execution
      kind: element
      parent: quality
      title: Optimization Execution
      definition: Optimization Execution 是 Quality 的 Opt 检查、授权实施、交付与验证收口执行协议，独立承载基线、批次推进、Git 恢复及 Seal 衔接。它允许组内连续实施与局部验证，由协调者提交结果并安排累计独立审查；Quality 不保存执行进度或代码 checkpoint。报告内容由 Optimizer Findings 定义，机械关联由 Quality CLI Gate 定义。
    sections:
      - name: 最优性检验执行
        body: |-
          通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。
        acceptanceCases: []
      - name: Checkpoint 与回滚
        body: |-
          优化前 SHALL 保存可恢复基线；Opt 按需保存中间状态，主 Agent 所需验证通过后保存最终 successful checkpoint；不强制每方向提交或 Review。优化引入的问题 SHALL 依据实际证据局部修正或撤销并验证，保留其他可靠优化，不因测试或 Review 失败固定整批回滚。合并后无法直接定位时 MAY 拆分、二分或采用更合适方法；各部分单测通过但组合失败时 SHALL 检查组合影响。无法确认局部恢复可靠时 SHALL 恢复到可确认基线；仍无法确认时停止并交回主 Agent，不以未解决状态完成。

          既有代码、commits/checkpoints、质量记录和历史 SHALL 保留。恢复不可靠时停止，不能将本来已有的当前 Change 缺陷当可选优化撤销后遗留。
        acceptanceCases: []
      - name: 优化结果持久化
        body: 开始修改前 SHALL 保存委托起点（范围、起始代码状态、基线 Review、恢复位置）；放弃已尝试优化时 SHALL 立即保存事项、原因与处理结果；交付、主动暂停或交回主 Agent 时 SHALL 保存进度、实际测试结果及遗留问题；完成时 SHALL 保存主 Agent 最终验证结论。其余进度按实际恢复和交接需要保存，例如工作较长、较大调整前或上下文将耗尽时，不要求每个小动作登记或每次保存 commit。
        acceptanceCases: []
      - name: 模型判断继续与停止
        body: Opt 与主 Agent SHALL 按收益、成本、风险、实际进展及明确委托约束判断继续、放弃或停止，无固定方向数量、失败次数或收益分级门槛。没有新证据或实质进展的重复尝试 SHALL 停止；已完成或放弃的尝试及处理结果在交付时写入 Opt opinion。是否继续 Opt 由主 Agent 决定，CLI 不选择下一项工作。
        acceptanceCases: []
      - name: 核对现场继续原委托
        body: |-
          中断后主 Agent SHALL 先确认旧 Opt 停止；原 Opt 或接手者读取原委托、最近进度和磁盘差异，检查未记录、未验证或证据过期的改动，再继续、修正或撤销。更换执行者不新建委托，主 Agent 主动新探索才建立新委托；意外中断不得假设退出前必有完整报告。

          - **A 已完成、B 未记录**：记录显示 A 已完成，磁盘另有改到一半的 B；接手者检查 B 后决定处理，不把 B 当完成，也不自动丢弃 A 和 B。无法辨明归属或恢复可靠时交回主 Agent。
          - **中断本身**：不固定整批回滚、再执行 Review 或重新发现全部候选，根据实际证据判断恢复和验证。
        acceptanceCases: []
      - name: 失败尝试与正确性缺陷分流
        body: |-
          Opt SHALL 区分优化引入的问题、优化前已存在且被基线 Review 漏掉的当前 Change 正确性缺陷、无关历史问题及需求契约冲突。优化问题可修正或撤销；基线缺陷的证据 SHALL 交给主 Agent 判断并安排修复，可继续委托 Opt 或由主 Agent 处理，确认缺陷解决并完成针对问题及影响的独立 Review 前不得收尾，不得把真实缺陷作为可放弃优化。无关历史问题记录并告知，不自动扩大范围；需求契约冲突交给主 Agent 澄清，需要用户决策时询问用户，不擅改目标语义。可修复缺陷不造成永久 unsafe 锁定或要求用户手工重启。

          可选优化无法修好时 MAY 放弃；Opt SHALL 撤销问题改动、保留可靠结果，并交付原因和恢复后的测试证据。放弃记录当时保存，最终告知用户，未完成优化不阻塞正确且满足验证要求的 Change。收尾汇报 SHALL 一并列出已报告但未实施的机会及其预期收益与不实施理由；未执行 Opt 时说明原因。
        acceptanceCases: []
      - name: 主 Agent 决定最终验证
        body: |-
          Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          协调者 SHALL 判断适用测试范围、运行所需验证，处理已确认缺陷与 supplemental Review；Opt 局部验证不能替代独立审查。只有基线与适用后续 Review、真实 Opt 处置和 commit 关联均满足时才记录 Seal 的 canRun、testsExpectedToPass、testScope 与 assessment；CLI 不执行测试或评分自然语言依据。
        acceptanceCases: []
      - name: Git 管理优化代码状态与恢复
        body: 代码修改、提交历史与恢复 SHALL 由 Git 承载，Quality 不保存 baseline/intermediate/successful checkpoint、代码 manifest 或恢复位置。协调者 SHALL 核对并提交保留的交付结果；按恢复需要保存中间状态，不要求每个方向 commit。失败优化 SHALL 依据 Git 中的实际代码状态局部修正或撤销并验证，保留可靠工作；合并问题无法定位时 MAY 拆分或使用更合适方法。恢复无法确认时停止并交回主 Agent，不以未解决状态完成。
        acceptanceCases: []
      - name: 仅持久化已交付意见
        body: Quality SHALL 只持久化 Review opinions、Opt opinions/明确不做 Opt 的处置及当前 Seal，不保存 Opt 开始、进度、暂停、恢复或完整测试输出。Opt opinion SHALL 在完成交付时写入，并关联起始与结果 commit；被中断且未交付的 Opt 不视为已完成 opinion。后续恢复依据 Git history 与工作区状态，由主 Agent 负责编排。
        acceptanceCases: []
      - name: 中断后依据 Git 继续
        body: Opt 中断后，主 Agent SHALL 先确认旧写入者及 pending writes 已停止，再检查 Git history、工作区差异和现存文件；不得将未交付状态推断为完整 Opt opinion。记录与磁盘存在差异时，依据 Git 证据检查、继续、修正或撤销，保留可信工作；归属或恢复可靠性不明时停止并交回主 Agent。
        acceptanceCases: []
  element:optimizer:
    declaration:
      identity: optimizer
      kind: element
      parent: internal-agents
      title: Optimizer
      definition: Optimizer 是受协调 Agent 委托、独立读取证据并评估或实施行为保持改进的 Internal Agent。它以 inspection 承担只读机会检查，以 implementation 承担授权组内修改与局部验证，交付发现、保留结果、证据与限制。提交结果、后续投入、独立 Review 编排和 Change 收尾由协调者负责；它不替代 Reviewer 或决定目标语义。
    sections:
      - name: 独立取得 Optimization 依据
        body: Optimizer SHALL 独立读取 Semantic Model、Change、当前代码、已通过的基线 Review 及其 commit、委托范围、项目证据和既有 Opt opinions。新探索使用 fresh context；恢复时主 Agent 确认旧写入者已停止后，由原 Opt 或接手者检查 Git history 与当前状态。Optimizer 不把主 Agent 的实现判断当作事实，也不依赖 Quality checkpoint。
        acceptanceCases: []
      - name: 交付结构化 Optimization 结论
        body: |-
          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

          inspection SHALL 报告机会、依据与预期收益、成本、风险、验证方案或停止依据；implementation 报告实际保留改动、收益及影响、行为保持依据、实际验证结果和证据位置、放弃与撤销原因、遗留问题及后续建议。每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。

          CLI 分配意见写入 revision；交付不代表 Change 完成，协调者负责后续投入及必需独立 Review。
        acceptanceCases: []
      - name: 在委托范围内修改并测试
        body: |-
          inspection SHALL 独立只读评估当前实现，动态选择可读性、可维护性、认知与结构复杂度、性能、资源、健壮性、封装、类型安全、扩展性等适用维度，允许评估未列出的相关维度。返回具有具体代码证据的机会、预期收益、成本、风险和验证方法，或说明无需继续。结构信号本身不能证明修改价值，程序体积小不能作为无需维护质量评估的依据。

          implementation SHALL 仅实施获授权的一组相关改进并验证行为，保持目标语义和项目行为；可在组内连续修改、合并与局部验证后统一交付，不要求每个函数修改后交回。范围外机会只报告、不自行实施。既有发现和尝试是结合当前实现重新评估的证据，不是必须保留的结论；没有改动是合法结果，不为证明任务价值制造工作。

          实施模式 SHALL 先补缺少的对应测试再改实现，运行局部测试并如实报告。按影响追踪依赖、检查公共调用方，可新增、删除或移动必要实现与测试；不自行扩大授权范围。
        acceptanceCases: []
      - name: 保存进展并可靠恢复
        body: Git SHALL 承载协调者核对并提交的优化结果与恢复历史；Quality 不保存委托开始、暂停、进度或中间恢复位置。已交付 Opt opinion SHALL 关联起始 `baseCommit` 与交付 `resultCommit`。中断工作没有完成 opinion，主 Agent SHALL 在确认旧写入者停止后依据 Git history、working-tree status 和当前代码决定继续、修正或撤销；不得把未提交或未交付改动认定为已交付 Opt opinion。恢复不可靠时停止并交回主 Agent。
        acceptanceCases: []
      - name: 负责问题分流与取舍
        body: Opt SHALL 区分优化引入的问题、优化前已存在且被基线 Review 漏掉的当前 Change 正确性缺陷、无关历史问题及需求契约冲突。优化问题可修正或撤销并在 Opt opinion 中如实记录；基线缺陷的证据 SHALL 交给主 Agent 判断并安排修复，修正形成不同 Git commit 后须通过针对问题及影响的独立 Review。无关历史问题记录并告知，不自动扩大范围；需求契约冲突交给主 Agent 澄清，需要用户决策时询问用户，不擅改目标语义。恢复失败时按 Git 状态报告不确定性，不以未解决状态完成。
        acceptanceCases: []
  element:participants:
    declaration:
      identity: participants
      kind: element
      parent: collaboration-structure
      title: Participants
      definition: Participants 是 Realization 中参与意图授权、语义判断与项目落实的行为主体。由用户与 Agents 组成：用户保留意图与关键授权；Agents 依据 Semantic Model、Change、用户决策与项目证据推进 Realization，并通过 Interaction Surfaces 完成查询、投影与确定性操作。
    sections:
      - name: 由用户与 Agents 组成
        body: |-
          Participants SHALL 由用户与 Agents 组成。

          - **识别协作主体**

            - Realization 分配授权或执行职责
            - 职责归属于用户或适用 Agent
        acceptanceCases: []
      - name: 用户保留意图与关键授权
        body: |-
          Participants 的协作结构 SHALL 保留用户对意图与关键事项的授权权力。

          - **需要关键授权**

            - 事项必须由用户判断
            - Agents 等待用户授权
        acceptanceCases: []
      - name: Agents 依据语义与证据推进
        body: |-
          Participants 的协作结构 SHALL 由 Agents 依据 Semantic Model、Change、用户决策与项目证据推进 Realization。

          - **Agent 推进工作**

            - 用户已提供必要授权
            - Agent 使用规范语义与证据继续落实
        acceptanceCases: []
      - name: 通过 Interaction Surfaces 操作
        body: |-
          Participants SHALL 通过 Interaction Surfaces 完成查询、投影与确定性操作。

          - **需要确定性查询**

            - Participant 需要模型或 Change 信息
            - 通过 Interaction Surface 获取结果
        acceptanceCases: []
  element:post-propose-validation:
    declaration:
      identity: post-propose-validation
      kind: element
      parent: propose-workflow
      title: Post-propose Validation
      definition: Post-propose Validation 定义 Propose 收尾的一致性验证门禁：先执行计划一致性复核，对照 change-local Contracts、design.md 与 Semantic Delta 检测 tasks.md 的语义矛盾，发现矛盾时自行修正制品，仅当矛盾反映与用户意图或已确认决策不对齐时呈现给用户裁决；随后在最终制品上执行确定性校验作为收尾门禁，对完整 change 执行联合验证、生效差异审阅与任务结构校验，由确定性操作承担，报错阻塞 Apply 就绪声明，最多修复一轮、复检一次，警告只披露。
    sections:
      - name: 计划一致性复核
        body: |-
          Post-propose Validation SHALL 在确定性校验前将 change-local Contracts、`proposal.md`、`design.md`、Semantic Delta 与 `tasks.md` 联合对照 Explore 及 Propose 内的用户确认；不得仅以制品互相一致代替来源忠实性。已确认来源能确定修正方式时 SHALL 自行修正；需要改变已确认承诺、扩大范围或裁决重大业务及架构权衡时 SHALL 呈现全部发现，一次请求一个决策并等待确认。既定范围内细节 MAY 在完成时披露，但不得借此大量扩写设计。新确认的行为及推导补充的可观察保证 SHALL 贯穿 Delta 与 Plan，不只藏于 design 或 tasks。

          复核 SHALL 检查两段覆盖：已采纳且适用的记录内容到目标语义，以及需实施的目标语义到 `tasks.md` 的目标归属。第一段 SHALL 按性质、决策状态与适用性筛选规范内容，逐项定位条件、数值、例子、反例、时序与例外的目标位置及摘录，并经 `xirang record coverage` 记录；影响目标的 pending 决策先解决，excluded 与 informative 不强造 Contract。第二段 SHALL 检查本 Change Semantic Delta 中需要实现的每个 Section 都由交付它的目标引用，且每条 Verify 与所引 Contract 一致，不比它更窄、更宽或与之矛盾；不逐项假设单个结果出错再要求 Verify 单独判出，也不提前要求文件、命令、测试动作或逐项 executable Check。确定性校验报出未被引用的 Delta Section 或被移除 Element 时，SHALL 视为 tasks 覆盖缺口：按 tasks 的写作要求补齐引用，或在审阅中向用户说明该 Section 为何无需实现。引用存在不证明归属正确或 Verify 一致；双方共同遗漏的确认细节仍阻塞完成。缺失行为先补 Contract，再调整 Plan；未决意图交由用户裁决。

          - **检测到矛盾时自行修正**
            - 任务目标或 Verify 与 change-local 目标语义冲突，或比所引 Contract 更窄、更宽
            - 来源能确定修正方式时 SHALL 修正后继续复核，否则询问用户

          - **矛盾反映用户意图不对齐**
            - 已确认来源不足以裁决
            - SHALL 呈现发现并等待用户决定，不自行新增目标行为

          - **复核干净时无声继续**
            - 未发现矛盾或覆盖缺口
            - SHALL 进入确定性校验，不要求用户确认每一个制品

          - **复核由 Propose 完成**
            - Apply 启动实施
            - Apply SHALL NOT 重新执行 Formation 的计划一致性复核

          - **引用落在不交付该 Section 的目标上**
            - Section 被引用，但引用它的目标并不交付该 Section
            - SHALL 改由交付它的目标引用，不能以引用存在宣称已覆盖

          - **目标到任务存在遗漏**
            - 需要实现的 Section 没有交付它的目标
            - SHALL 新增或调整目标并引用该 Section，不在任务内另造规范语义

          - **未被引用的 Delta Section**
            - 确定性校验报出某个 MODIFIED Section 未被任何目标引用
            - 该 Section 需要实现时，SHALL 由交付它的目标引用，没有这样的目标时新增目标；只澄清措辞时，SHALL 在审阅中说明无需实现的原因
        acceptanceCases: []
      - name: 完整机制自查
        body: |-
          Propose SHALL 用适用的边界或竞争事件序列检验机制、不变量、时序及验收结果，具体推演初始状态、事件顺序与预期结果，并检查实现方案能否落实这些结果；只列出场景名称不构成机制检查。发现问题时 SHALL 区分表达或推导错误与缺失决策。前者依据已确认设计修正，后者先向用户询问；结构合法与引用有效不能证明机制正确。

          SHALL 对支撑实施方案达成验收结果的关键假设应用方案评估要求：复用仍适用的证据，主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，独立判断方案是否可行及能否在约束下达成预期结果，并向用户表达判断和关键理由。用户确认不自动成为可行性证据；方案失败本身不证明意图理解错误或目标不可实现。先定位事实判断、方案或意图理解中的问题，不能因自身方案失败就要求用户重述已清楚的意图。

          - **已采纳路线遇到反证**：来源已确认路线，但项目证据否定关键假设时，指出实际问题并按缺口处理规则修订或返回 Explore，不据确认宣称可行。
          - **推演中的方案失败**：先复核方案及假设；只有证据暴露意图歧义或约束冲突时才请求对应裁决，不能把一个方案不成立等同目标不可能实现。
        acceptanceCases: []
      - name: 收尾确定性校验门禁
        body: |-
          Post-propose Validation SHALL 在计划一致性复核与用户裁决后的最终制品上执行确定性校验作为收尾门禁：对完整 change 执行联合验证、生效差异审阅与任务结构校验，由确定性操作承担；报错阻塞 Apply 就绪声明，最多修复一轮、复检一次，警告本身不阻塞。格式修复 SHALL 仅重述已有承诺，不得为了满足校验器而新增限制或行为；修复后 SHALL 重新核对受影响的语义结论。

          - **报错阻塞 Apply 就绪声明**

            - 确定性校验返回报错
            - SHALL 阻塞 Apply 就绪声明
            - SHALL 最多修复一轮并复检一次

          - **修复后报错残留**

            - 修复一轮并复检后仍有报错
            - SHALL 保持阻塞并报告残留报错

          - **仅警告不阻塞**

            - 确定性校验仅有警告且语义就绪已满足
            - 警告本身 SHALL 不阻塞 Apply 就绪声明
            - SHALL 说明警告对用户判断的影响；已审过且影响未变的警告不重复说明

          Propose 的工作流提示 SHALL 只引导只读预览，不调用归档或写入正式模型。
        acceptanceCases: []
  element:project-build-role:
    declaration:
      identity: project-build-role
      kind: element
      parent: agent
      title: Project Build Role
      definition: Project Build 是 Agent 构建或重建 Semantic Model 的工作身份。它在用户授权的探索范围与声明的权威依据下，编写完整的 Candidate Semantic Model，使用 CLI 做只读校验，向用户呈现 valid Candidate 与 review digest；仅在用户确认后，由 CLI 将 Candidate 原子提升为 Semantic Model。
    sections:
      - name: 在授权边界内写入 Candidate
        body: |-
          Project Build Role SHALL 在用户授权范围与权威依据下写入 Candidate Semantic Model 与临时 `build.md`。

          - **Project Build 需要编译语义**

            - Agent 已获得范围和依据授权
            - 它只在 Candidate 工作区写入构建制品
        acceptanceCases: []
      - name: 呈现 Candidate 并请求确认
        body: |-
          Project Build Role SHALL 仅在完整 Candidate 通过 deterministic validation 与 clean-context semantic review 后，向用户呈现 Candidate、Formal comparison、审查信息与 review digest，并请求用户确认精确版本。

          - **Candidate 完成全部审查**

            - CLI 返回有效 digest 且 semantic review PASS
            - Agent 请求确认而不自行作出授权决定
        acceptanceCases: []
      - name: 通过 CLI 推进确定性门禁
        body: |-
          Project Build Role SHALL 使用 CLI 执行 Candidate 校验与经授权的 promotion，SHALL NOT 手工重做这些确定性操作。

          - **用户确认当前 Digest**

            - Agent 获得精确版本授权
            - 它调用 CLI promotion
        acceptanceCases: []
      - name: 编排 Modeling Decision Gate
        body: |-
          Project Build Role SHALL 识别会改变目标 Semantic Model 的未决选择，向用户提供受限选项，并将裁决作为例外 provenance 记录到 `build.md`。

          - **实现证据不能唯一确定用户意图**

            - 多个目标语义与现有权威相容
            - Agent 暂停相关编写并请求用户裁决
        acceptanceCases: []
      - name: 委托 Clean-context Semantic Review
        body: |-
          Project Build Role SHALL 将 structurally valid Candidate 的审查入口和权威依据交给通用 read-only clean-context subagent，SHALL NOT 将自身完成声明作为审查证据。

          - **Subagent 返回阻塞 Finding**

            - semantic review 返回 BLOCKER 或 HIGH
            - Agent 修正 Candidate 或返回 Modeling Decision Gate
        acceptanceCases: []
      - name: 执行 Promotion 后检查
        body: |-
          Project Build Role SHALL 在经授权 promotion 后执行 Candidate status、四分区目录和 Formal validation 检查，并只在全部满足时报告完成。

          - **Formal validation 失败**

            - promotion 命令已经成功但 post-check 失败
            - Agent 报告当前状态且不自动重试 promotion
        acceptanceCases: []
      - name: 初始阶段检测 subagent 可用性并询问模型
        body: |-
          Project Build Role SHALL 在初始询问阶段（与探索范围选择同时）检测当前环境是否可用 subagent，可用时询问用户 subagent 应使用什么模型。

          - **检测 subagent 可用性**

            - Build 启动且用户已选择探索范围
            - Agent SHALL 检测当前环境是否提供 subagent 能力
            - 可用时 SHALL 询问用户后续 subagent 使用什么模型

          - **Subagent 不可用**

            - 当前环境无法提供 subagent
            - Agent SHALL 继续使用自身模型完成迁移工作
            - 非复制改写仍应由 Agent 选择内容归属
        acceptanceCases: []
      - name: 审查已恢复内容不复活退役语义
        body: |-
          Project Build Role SHALL 在委托 clean-context semantic review 时，要求 subagent 检查 recovered legacy/formal 内容是否匹配当前行为且不复活退役词汇或已记录排除项。

          - **Review 发现已恢复内容包含退役行为**

            - subagent 发现 recovered 内容正向使用已排除的语义（如 Spec store、architecture-delta.c4 持久化、impact-sweeper）
            - review 返回 BLOCKER 或 HIGH finding
            - Agent 修正 Candidate 后重新审查
        acceptanceCases: []
      - name: 区分用户与 Agent 修改后的 promotion 处理
        body: |-
          Project Build Role SHALL 在 promotion 前重跑 `candidate validate --json` 并核对之前独立审查的 digest。无论谁修改 Candidate，已知修改或 digest 不同均 SHALL 使原审查及用户确认失效；Agent 须重新发起 clean-context review，再请求用户确认新的 review digest。用户手动编辑不构成确认；此规则不依赖是否有 Record。多次 review 和重新验证是预期流程。

          - **用户修改 Candidate 元数据**

            - 用户修改已审 Candidate 的 `candidate.yaml`，其他 Candidate 文件不变
            - 重新验证产生不同 digest；须重新独立审查并取得用户对该 digest 的确认才可提升。
        acceptanceCases: []
  element:project-tooling-configuration:
    declaration:
      identity: project-tooling-configuration
      kind: capability-specification
      parent: cli
      title: Project and Tooling Configuration
      definition: Project and Tooling Configuration 是 CLI 中建立和维护息壤项目及其工具环境的能力。它通过相应 CLI commands 初始化和更新息壤工作区，读取和管理项目配置，选择、安装、刷新与同步 Agent 工具集成，并维护息壤托管的 Agent 工作面及其 instructions、templates 与 references。
    sections:
      - name: Scope and Non-goals
        body: Project and Tooling Configuration SHALL 建立和维护工作区、配置及所选 Agent 工具集成，交付完整公共/阶段工作面和所需专项指导。它负责配置与交付的一致性，用户设计判断、Candidate 语义编写及项目实现由相应工作身份承担。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          系统 SHALL 通过 setup 建立新工作区并保留已有用户内容，以用户提供的完整 Project Definition 初始化 Project Root Declaration，不用紧凑 summary 或实现推断代替规范定义；Project Build 负责后续完整模型。所选工具获得 common、六个阶段 skills、支持的内部 Agent 制品及共享 references。

          工作面 SHALL 支持 common 的自然语言阶段入口与直接阶段入口。补齐缺少公共指导时保留已选阶段，不循环加载；公共基础、阶段流程、专项规则各有唯一来源，按需加载并在同项目有效上下文中复用。复用不取消模型、Record、配置、Git 或 Quality 状态检查。

          语义写作、Design Record 和默认结构分解指导 SHALL 由框架单一来源交付，Build/Explore/Propose/Snack 按工作触发读取，不运行时依赖用户级 problem-framing skill。受管新增/更新/删除按明确名单定位，保留用户方法、skill 和未登记内容。物理路径通过平台 API 定位，Windows、macOS、Linux 等价。

          项目配置 SHALL 承载当前项目基础设置和作用域明确的偏好，AGENTS.md 承载普遍约定，全局工具设置单独管理。setup/help/config/YAML 使配置可发现；config project 返回有效值，config check 只读详细解释有效性、来源、范围与诊断；字段定义、说明和默认值一致。common 取得 context，修改协议按需加载，授权修改后重读验证，不自动保存模型建议。

          architecture.outline.definitionDepth SHALL 为非负整数，默认 2，共享默认值用于 setup、有效数据和 outline；显式 Definition projection 使用该默认，--definition-depth 仅覆盖当前调用，不裁剪层级树或控制浏览器展开。

          只有 setup SHALL 创建项目配置；update 对已有合法版本配置先验证完整链，仅保留最近 10 次迁移操作，全部成功后原子写回内容与版本。按明确清单补说明/结构、清理陈旧内容并报告，保护仍适用用户值、注释和排版，重复执行不重复修改。

          公共与阶段工作面 SHALL 支持独立的 stageRules，覆盖 explore、propose、apply、archive、build、snack；各阶段仅读取自身附加指导，与共同 context、制品 rules 分离。未配置或为空采用内置指导，内部角色不自动继承；规则不自动形成模型内容，已确认设计正常交接。配置说明、查询、校验和生成面保持一致。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: |-
          配置缺失/损坏时 SHALL 由用户或委托 Agent 处理，查询/check/update 不恢复。版本缺失、非法、较新、链不完整或执行失败时原文件不变，不猜测或填 1；超窗口报告当前/目标/最低起始版本并提示旧 CLI 中转，不自动安装或跳步骤。

          非法 definitionDepth 的普通读取 SHALL 告警并回退 2，check 报错误；其他合法配置可用。指导不可用、状态已变或正文丢失时须重新取得，不能用静态复用绕过适用门禁。受管同步只更新明确对象，不覆盖用户专用指导。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。
        acceptanceCases:
          - name: 项目与工具建立
            body: 用户提供 Project Definition 并选择工具后，建立模型骨架、配置和对应工作面；Root 使用完整 Definition，所有公共/阶段入口可达。
          - name: 自然语言与直接入口
            body: 只加载 common 后说“探索一下这个需求”时进入 Explore；直接加载 Explore 时补齐 common，已选阶段不变。
          - name: 默认深度与覆盖
            body: 配置 definitionDepth 为 4 时有效查询和未被参数覆盖的 Definitions 使用 4；缺失默认 2，非法值普通读取回退 2 且 check 报错，命令覆盖不改配置。
          - name: 版本演进与内容保护
            body: 已有合法版本配置升级成功后原子提交内容/版本，用户方法、注释、排版保留；缺链或步骤失败不改变原文件。
          - name: 跨平台受管交付
            body: Windows、macOS、Linux 同步后，语义写作/Design Record/default refinement 引用指向可读同版本指导，用户文件不被覆盖。
          - name: 阶段指导贯通
            body: 项目只配置 stageRules.explore，setup/update 生成的 Explore 入口读取该项；Apply 入口读取自己的阶段项，不沿用 Explore 规则，配置查询与 check 显示正确作用域。
  element:project.root:
    declaration:
      identity: project.root
      kind: project
      parent: null
      title: 息壤（Xirang）
      definition: 面向 Agent、以结构化用户意图驱动项目构建与持续演进的开发框架。它包含表达项目应该是什么的 Semantic Model、承载新的演进意图的 Change，以及负责落实这些意图的 Realization；三者共同使 Agent 能够基于统一的项目认知完成需求探索、方案形成、代码实现、独立审查和变更收束。
    sections:
      - name: 以用户意图驱动项目演进
        body: |-
          息壤 SHALL 以 Semantic Model 表达用户意图，以 Change 承载新的演进意图，并通过 Realization 落实项目构建与变更。

          - **推进项目演进**
            - 用户表达项目目标或新的变更意图
            - Agent 依据相应 Semantic Model 或 Change 推进 Realization
        acceptanceCases: []
      - name: 保留用户授权
        body: |-
          息壤 SHALL 由用户保留意图确认和无法由语义与项目证据确定之决策的授权权力。

          - **遇到未决语义**
            - 目标层级、契约或关系无法从权威依据确定
            - Agent 请求用户裁决而不自行猜测
        acceptanceCases: []
      - name: 表达项目意图与范围
        body: |-
          息壤 SHALL 让用户表达项目行为、架构意图、所有权、边界与语义协作，构成 Agent 可在不发明重大决策的前提下编译的模型。

          - **Agent 编译一个 Change**
            - Agent 探索、提议、实现、验证、同步或归档一个 Change
            - 它 SHALL 将模型分区与 Element Contracts 视为同一个 Xirang Semantic Model 的组成来源
            - SHALL 只把实现代码用作当前证据
        acceptanceCases: []
      - name: 保持稳定成功标准
        body: |-
          息壤 SHALL 提供确定的 CLI 入口与生成的 Agent 工作流表面，在正常交付路径上经形成、实现与 Quality 后，以一次归档应用通过校验的 Delta 并封存 Change。显式 quick 只免 Seal；放弃留档不应用 Delta，也不表示完成验证。CLI 的旧版本用法不保证在新版本中继续可用，允许用户与 Agent 协作完成升级适配。

          - **Change 达到稳态**
            - 一个 Change 完成
            - 其外部可观察行为 SHALL 由 Element-owned Contracts 表达
            - 其架构意图 SHALL 由稳定 Elements、refinement containment 与类型化语义关系表达
            - validation SHALL 在提升前检测不完整或矛盾的 source
        acceptanceCases: []
      - name: 维护全局语义不变量
        body: |-
          Project Root SHALL 唯一；每个非根 Element SHALL 恰有一个 parent；稳定 Element identity SHALL 独立于 containment path；每个 Element Contract SHALL 有一个显式 owner Element；contract required 的 Elements SHALL 具有真实契约。

          - **source 不完整**
            - 绑定、层级决策、契约、关系端点或必需策略无法从授权 source 确定
            - 息壤 SHALL 报告审查缺口
            - SHALL NOT 从文件名、imports、calls、source 布局、文本相似性或 catch-all owner 推断该决策
        acceptanceCases: []
      - name: 独立产品与持久工作区
        body: |-
          息壤 SHALL 通过唯一 `xirang` CLI 与 `.xirang` workspace 独立运行。Setup、Project Build、Candidate、formal source 与 history SHALL 具有明确边界，且不得存在 migration 或 history fallback semantic stores。

          - **项目 setup 或 build**
            - 息壤创建 setup skeleton 或 Agent 构建 Candidate
            - generated workflows SHALL 使用当前 Xirang identity 和统一 Semantic Model
            - retired bootstrap/migration workspaces SHALL 仅归档为 history evidence
            - runtime SHALL NOT 消费这些 retired inputs
        acceptanceCases: []
      - name: 证据门禁的源提升
        body: |-
          Candidate 模型与本次用户要求 SHALL 在 `.xirang/candidate/` 中保持隔离，直到记法、identities、policies、relationships、平台行为与 rollback path 通过 validation，且用户明确授权当前 `reviewDigest`。

          - **Candidate 有未解决缺口**
            - required validation 或 human decision 缺失
            - formal `.xirang/model/` SHALL 保持不变

          - **用户确认后 Candidate 改变**
            - `build.md` 或 Candidate source 在用户确认后发生变化
            - prior authorization SHALL 失效
            - promotion SHALL 要求新的 valid `reviewDigest`

          - **Promotion 成功**
            - confirmed digest 仍新鲜且原子转换完成
            - formal `.xirang/model/` SHALL 被完整替换
            - previous formal source SHALL 保存在 `.xirang/history/`
        acceptanceCases: []
  element:propose:
    declaration:
      identity: propose
      kind: element
      parent: intent-first-path
      title: Propose
      definition: Propose 是 Intent-first Path 的收成阶段。它承接 Explore 形成的 Design Summary，以及存在时的已确认设计记录，按 Design Record 的写作规则将规范性确认内容（含用户确认的例子、数值、时序与例外）编译为完整 Semantic Delta，并以 Change Plan 解释意图、决策与实现路径。它在开始处理目标 Change 时绑定适用记录，每次更新 Change 后完成记录到目标语义的原子细节覆盖检查并经 CLI 记录，并完成目标语义到任务的覆盖复核与必要审查，使 Change 可进入实现；它不实现项目、不更新正式模型，也不关闭 Change。
    sections:
      - name: 复用已确认 Design Summary
        body: |-
          Propose SHALL 承接并复用 Explore 形成的已确认 Design Summary，以完整文档化为主要职责，不静默重做设计。 存在确认记录时 SHALL 核对 Summary 所依赖的记录版本；受影响内容变化或冲突未决时，先调和和重新确认，不能直接沿用旧 Summary。

          - **Design Summary 已存在**

            - Propose 接收完整 Summary
            - Agent 忠实编译已确认决策
        acceptanceCases: []
      - name: 补足最低语义就绪条件
        body: |-
          缺少有效 Design Summary 时，Propose SHALL 通过项目证据与针对性提问主动建立对问题、期望结果、约束、影响范围、方案及验证方式的理解，不把用户提供的路线当成完整意图。SHALL 解决影响目标的重大缺口，包括 Definition、Contract 与结构范围上的未决 Semantic Delta 决策；已明确内容直接复用，不使用固定问卷。

          - **用户直接进入 Propose**：对话中没有完整 Summary，用户只说“加一个缓存。”时，先理解要解决的问题及路线是否为明确约束，再判断语义就绪，不直接猜定目标。
        acceptanceCases: []
      - name: 查缺补漏与决策确认
        body: |-
          Propose SHALL 思考并与用户交互，组织实际 Change 草稿，提出想法并讨论成文时发现的问题。

          Propose SHALL 复用已确认决定及仍适用的证据，在推荐方案或认定方案就绪前，独立判断方案是否可行、能否在约束下达成预期结果。SHALL 主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，并向用户表达自己的判断和关键理由。MAY 依据已确认意图和建模规则自主完成局部模型组织，并处理既定范围和方案内的细枝末节、案例组织与表达或推导修正；不得以合理补充为名自主大量扩写或替用户形成实质设计。补出的分支、默认值、错误结果及限制 SHALL 对照确认来源，不能静默改变承诺。

          改变已确认承诺或结构决定、扩大范围或涉及重大业务及架构权衡时，先说明缺口、选项与推荐理由，一次一问等待确认。小范围内容或方案调整可在 Propose 内讨论确认并继续，不因任何设计讨论或记录修订都切回 Explore。需要设计实验重新判断可行性、重选方向或大幅重做设计时，SHALL 返回 Explore 完成实验与设计调整，再继续 Propose。

          用户说“细枝末节的内容点的话，我觉得可以放权”时，Agent 可处理局部细节，但不能自行写很多实质内容；允许交互不等于无需确认。直接要求 Propose、不追问或 override 就绪建议都不提供缺失决策，无法确认时报告阻碍。

          - **局部组织存在多个合理方案**：方案均符合确认意图与框架约束，差异不构成实质权衡；Agent 比较后作出有依据的组织选择并提交审阅，不因答案不唯一或新增/重组层级自动暂停。
          - **变更取消职责**：移除某个 Element 同时意味着取消已确认承诺；Agent 在编写依赖该决定的目标内容前询问用户，不能以结构精简代替授权。
        acceptanceCases: []
      - name: 编写完整 Semantic Delta
        body: |-
          Propose SHALL 以 Semantic Delta 表达 Change 的完整目标语义。

          - **目标设计已明确**

            - Agent 编译目标状态
            - Delta 完整表达新增、修改或移除的语义
        acceptanceCases: []
      - name: 编写完整 Change Plan
        body: |-
          Propose SHALL 以 Change Plan 分别解释意图与范围、关键方案决策、待完成目标及验证方向，而不以任务重新定义目标语义。`proposal.md` SHALL 表达动机、范围和语义来源影响；`design.md` SHALL 表达关键决策、理由和取舍，可保留用户确认的技术落点；`tasks.md` SHALL 用于与用户对齐实施目标和应验证的行为、边界及可观察结果。Propose SHALL NOT 预先猜测具体待修改的代码或测试文件、执行命令与一般技术实施顺序；用户明确要求的次序 SHALL 保留在 Plan 中。

          - **Change 需要审查与执行**
            - Agent 形成 Plan
            - Plan 提供职责清晰且不重复维护目标语义的三份文档
        acceptanceCases: []
      - name: 完成 Formation 审查与确认
        body: |-
          Propose SHALL 默认连续编写完整 Change 后集中交用户审阅，用户明确要求交互推进时才 SHALL 按一项机制及其目标、验证方向分段展示实际草稿，听取反馈并继续；不按制品、Element 数量或写作依赖机械设置审阅轮次。无论模式，遇到影响当前目标的重大缺口 SHALL 先说明选项与理由、等待用户裁决；批量模式不授予猜测决策的权力。普通 Change SHALL NOT 设置用户接受整份 Change 的单独动作；用户审阅与反馈修订 Change，是否开始实现由用户的实施请求与 Apply 入口依据决定。

          Formation 内 SHALL 对照确认来源检查完整机制、制品一致性和适用边界/竞争序列，不以制品互相一致或 CLI 通过代替语义判断。新确认的决策及允许自主处理的可观察细节 SHALL 贯穿 Delta 与 Plan；推导内容不得写回为用户确认。影响当前目标的未决问题阻塞完成。

          - **默认批量**
            - 用户未要求分段交互
            - Propose SHALL 在决策齐备时形成完整 Change 再集中审阅

          - **用户要求交互**
            - 用户明确希望边写边审
            - Propose SHALL 按机制展示包含对应目标与验证方向的实际草稿，反馈后再推进

          - **用户审阅后直接要求实施**
            - 用户看过修订版本后说“开始实现”
            - Propose 不再追问是否接受整份 Change；进入 Apply 由其入口核对决定

          Propose SHALL 检查支持实现预期结果的证据及关键假设；用户确认本身不证明可行性，方案失败本身不证明意图理解错误或目标不可实现。SHALL 区分事实判断、方案缺陷与意图理解缺口，按已确认依据修正可确定的错误，重大方案调整或目标与约束冲突按决策确认规则处理。

          草稿审阅 SHALL 呈现全部结构变化及其理由和语义影响，区分语义保留的组织调整与真正改变或移除承诺；用户确认不替代 Agent 对结构合理性和目标表达完整性的判断。该审阅不以逐 Element、逐层或逐 Section 审批为固定流程。
        acceptanceCases: []
      - name: 不实现项目
        body: |-
          Propose SHALL NOT 实现项目。

          - **Change 已完整形成**

            - Propose 到达出口
            - 项目实现仍由后续 Apply 落实
        acceptanceCases: []
      - name: 不更新或关闭 Change 状态
        body: |-
          Propose SHALL NOT 将 Semantic Delta 同步到 Semantic Model，也 SHALL NOT 关闭 Change。

          - **Delta 校验通过**

            - 完整 Change 可进入 Change Implementation
            - 正式模型与活动 Change 状态保持未收束
        acceptanceCases: []
      - name: 遵循共享 Contract 语义
        body: |-
          Propose SHALL 按共享 Element Contract、Section 与 Acceptance Case 语义编写 Contract Delta，并以 Section 的独立演进边界确定 Entries。

          - **编写多个 Section 义务**

            - 已确认设计包含可独立变化的规范承诺
            - Propose 将其表达为独立 Section Entries，并仅以 Acceptance Cases 具体化各自宿主 Section

          Propose SHALL 在完整目标模型上下文中联合审视受影响 Elements 的 Declaration、Contract 与关系，并按共享写作规则调整表达。影响范围包含承接或细化原有语义的 Elements，不限于新增或删除的节点；不因此改写无关内容。
        acceptanceCases: []
      - name: 编写完整 Definition 目标态
        body: |-
          Propose SHALL 为每个 ADDED 或 MODIFIED Element Declaration 编写完整目标态 Definition，SHALL NOT 以本次变化摘要、proposal 动机、design 实现方案或 Contract 义务代替 Definition；Contract-only Change SHALL NOT 顺带改写 Definition。

          - **已有确认边界**：复用 Design Summary 或记录中的确认依据，按建模规则完成完整目标 Definition。
          - **局部组织可确定**：有多个合适的表达或组织方案，但没有待用户裁决的实质选择；按本阶段的决策规则自主处理并提交审阅。
          - **存在实质决策缺口**：概念身份、职责边界或结构选择会改变已确认承诺或构成重大权衡；按本阶段决策规则处理，不猜测目标语义。
        acceptanceCases: []
      - name: 处理已确认设计记录
        body: |-
          Propose SHALL 在入口读取共享 Design Record reference，通过 `xirang record list --json` 主动发现相关 Change-context 记录，不以 Summary 是否提及为前提。适用记录为已绑定到目标 Change 的记录及适用的未绑定 Change-context 记录；绑定到其他 Change 的记录不适用。目标 Change 确定后 SHALL 经 `xirang record bind <filename> --change "<name>"` 绑定所选的未绑定记录，绑定后记录保持活动。开始 Formation 时按共享 **Inputs and authority** 完整读取最新记录、状态与校验结果，核对上下文与 Summary；覆盖检查前再次完整读取。编写相关部分确需核对时 MAY 使用 `record show <filename> --entry ... --json` 选择条目，不要求每段或每次局部更新前重读全文。

          Propose 与 Explore 共用记录。MAY 自主写入和维护 pending 问题、假设、建议；accepted、excluded 及既有确认的实质修改 SHALL 获用户允许，再经 CLI 局部更新，不将自行推导写成用户确认。有效上下文未发生变化时 SHALL 复用完整最新的记录内容；局部更新以 CLI 返回的本次差异及已知条目为依据。无法确定当前记录状态时重新加载后调和，不猜测或覆盖。

          完整 `record show/status/validate` SHALL 只用于阶段入口、恢复入口与覆盖检查门禁。发生上下文压缩、会话切换、相关 Semantic Model drift 或无法确定当前记录状态时，重新建立完整依据。只编译已采纳且适用的规范内容，保留条件、数值、时序、例外与具体例子；结构部分编成匹配 Delta 或确认 no-op，不按实现关系重新派生。记录不是完整 Semantic Delta；说明材料按性质进入 Plan 或 provenance。

          无记录时 SHALL 核对用户明确豁免或本次无 normative 内容声明；未声明不得当作隐式豁免或默认已覆盖，先取得记录决策，不建立空记录。记录维护本身不要求返回 Explore；需要重新实验或方向重探时返回 Explore。
        acceptanceCases: []
      - name: 验证确认内容到目标语义的覆盖
        body: |-
          Propose 每次更新完整 Change 后、展示该完整版本供审阅前，SHALL 完整读取每份受影响的绑定记录，按内容性质、决策状态及当前 Change 适用性执行共享覆盖检查。已采纳且需落实的规范内容逐项保留条件、例外、数值、时序及正反例，并给出具体位置与当前位置摘录；无落位或摘录只含泛化规则仍算未覆盖。既有语义满足可确认 no-op，不制造 Delta。

          影响当前 Change 的 pending 问题须解决，不能忽略后宣布就绪；不影响当前目标时记录理由。excluded 仅保留必要理由，informative 进入 Plan 或来源历史，不强写为 Contract 承诺。输出简明语义判断与未覆盖身份，不以位置存在或 CLI 通过证明语义完整；缺义务先补 Contract，缺决策先询问用户。豁免或无 normative 内容时显式声明无条目需覆盖。
        acceptanceCases: []
      - name: 审阅时披露自行补充与影响判断的信息
        body: |-
          向用户展示完整草稿或修订版本供审阅时，Propose SHALL 在会话中主动指出该版本中 Propose 自行补充的内容及其依据和制品位置，使用户能将其与此前已确认的设计区分；跟踪对象是编写或修订时自行补入的内容，不限于已在会话中出现的内容，用户新确认的决定不混作自行补充。首次审阅完整草稿时没有自行补充 SHALL 简短说明，不单独播报没有新决策，之后不重复未变的“无”。之后的审阅 SHALL 以用户上次审阅的版本为基准，只说明实质变化及其影响，包括由用户要求的改动连带改变的行为或验收结果；已审过且内容与影响均未变的事项不重复。SHALL 同时指出影响用户判断的非阻塞警告、证据缺口与覆盖例外（已确认内容被判为不适用于本次 Change，或 pending 问题被判为不影响目标）及其理由；说明警告与证据缺口时区分 CLI 实际验证结果、Agent 语义判断与尚无证据的部分。“不阻塞”不等于可以等到结束总结或进入 Apply 时才说。可供查阅的制品不替代主动说明；写入 Change 而未向用户指出不算已披露。披露不替代重大决策的事先确认，也不要求用户逐项审批；不建立补充台账，也不向规范正文写入来源或确认状态。

          Propose 结束总结报告制品、校验结果与就绪状态，不在此时首次披露判断所需的信息，也不再按沿用确认、自行补充、新确认决策与未决事项复述。制品齐全与 CLI 校验通过 SHALL NOT 代替语义就绪判断；影响目标行为、范围或实现方案的未决重大决策 SHALL 阻止 ready-for-apply 声明；合理推导并披露的细节不因缺少单独确认而阻塞。结束总结 SHALL 区分实际 CLI 结果、Agent 语义检查发现与仍存在的证据缺口，以简明的检查发现及相关制品位置支持就绪结论，不以制品数量、引用合法或依赖声明代替实际覆盖、机制与可执行性检查。

          - **首次完整审阅**

            - Propose 为某 Contract 补了一个超时后的边界条件
            - 审阅时说明该补充、依据与位置；没有任何补充时简短说明“无自行补充”。

          - **修订后再审**

            - 用户只要求把超时从 30 秒改为 60 秒，这也改变了一个边界案例的预期结果
            - 再审时指出超时与该案例结果两处变化，不只说“已按反馈修改”，也不重列已审且未变的补充。

          - **覆盖例外**

            - 覆盖结果把一条已确认内容判为不适用于本次 Change
            - 审阅时指出该条目与理由，不仅说“覆盖通过”，也不逐条复述正常覆盖项。
        acceptanceCases: []
      - name: 保持绑定记录覆盖为当前版本
        body: |-
          目标 Change 选定后，整理或审阅期间新产生的适用 Record（含本次首份）SHALL 立即按规则绑定。完整版本的收尾检查须重新发现适用来源，不沿用已失效的无 Record 判断。存在绑定记录时，Propose SHALL 在完整 Change 通过确定性 validation 后，为每份绑定记录经 `xirang record coverage <filename> --change "<name>"` 记录覆盖结果；绑定记录或本 Change 的 Semantic Delta 变化后，SHALL 在展示该完整版本供审阅前重新检查并记录受影响记录的覆盖。CLI 拒绝时 SHALL 先把缺失细节补进目标 Contract 或 Delta，再重新检查并记录，不得以笼统描述代替逐项结果。记录始终保持活动，Propose SHALL NOT 复制、冻结或移走记录；记录随 Change 在 Archive 时封存。Apply 中用户要求修改设计时，先更新记录，再由 Propose 更新受影响的 Change 并重新取得覆盖，然后才能继续 Apply；已明确的修改可由 Agent 连续完成。定点修订重新取得覆盖时，SHALL 以现有覆盖凭据为基础，重判位置落在被改 Section 内的全部条目和新增的裁定条目，其余条目沿用；CLI 只核对引文仍在原位，不能代替对被改 Section 内条目的语义重判。豁免或无记录时 SHALL 跳过覆盖记录，同时保留已声明的记录决策，不建立空记录。覆盖结果不参与 Expected Semantic Model。

          - **审阅期间再次修改**

            - 已记录覆盖，用户审阅时确认补充，Record 与 Delta 改变
            - 重新校验并对受影响记录重新记录覆盖，再展示修订版本。

          - **覆盖检查被拒绝**

            - `xirang record coverage` 报告某条目的例子没有落位，或记录结构与目标不一致
            - 补齐目标并重新检查、记录覆盖后再提交用户审阅。

          - **Apply 中修改设计**

            - 用户在 Apply 中说“取消应优先于重试，按这个改”
            - Agent 更新记录，Propose 更新相关 Contract、验收案例与目标并重新记录覆盖，然后回到 Apply。

          - **豁免时跳过覆盖但保留决策**

            - 来源已声明豁免
            - 跳过覆盖记录，保留该记录决策于 Formation 证据中，不建立空记录。

          - **首次记录产生于起草或审阅中**

            - 进入 Propose 时不存在适用记录；目标选定后，用户确认了需要记录的新规范内容
            - 不论默认还是交互起草，立即保存并绑定新 Record。重新发现并编译来源，完整版本完成确定性校验与覆盖后才展示。
        acceptanceCases: []
      - name: 标识跨机制的高风险保证
        body: |-
          Propose SHALL 在挑战完整机制时，识别需要在多种不同实现机制上同时成立的保证，例如同时涉及文件系统路径、Git 暂存区与工作区、解析与编码或中断恢复；不以保证或目标的数量阈值触发。仅当失守会改变用户关心的结果时才提示风险；涉及多个机制本身不是风险。对这类保证，Propose SHALL：

          - 审阅草稿时作为影响判断的警告告知用户。
          - 在 `design.md` 的 Risks 中列出该保证及其涉及的机制，并可写明建议提前部分审查的目标；该建议只供 Apply 参考，由 Apply 决定是否发起。Risks 不穷举实现状态，实现状态由 Apply 送审前的保证自查列出。
          - 保证涉及多步骤操作时，在 Contract 中写明中途中断或部分完成时允许的中间状态及各自结果，以及必须拒绝的中间状态；不把它留给 Apply 或 Reviewer 推断。

          Propose SHALL NOT 因此建议把一个 Change 拆分为多个 Change；可分别验证的部分仍是同一 Change 中的目标。

          - **漏归档会导致记录不可找回**
            - 两份绑定记录应随 Change 封存；若只提交一份就清理 Worktree，用户将无法从归档找回另一份
            - `design.md` Risks 列出漏归档风险及其涉及的记录移动和 Git 交付，审阅时向用户提示该风险

          - **中间状态写入 Contract**
            - Build 先记录覆盖凭据、后复制来源快照
            - Contract 写明“只有凭据、尚无快照”是允许的中间状态，但不能取得 review digest 或执行提升
        acceptanceCases: []
      - name: 写明保证的适用边界
        body: |-
          保证的适用范围取决于入口、输入形式或环境时，Propose SHALL 在其 Contract 或 design 决定中写明覆盖与排除的部分，使 Apply 与 Review 无需推测其范围；不要求每项保证都附边界说明。Propose SHALL NOT 写出覆盖范围无边界的保证，判定使用与 Apply、Reviewer 保证检查相同的无边界判据：自行将其约束为有界范围；约束会改变已确认承诺或用户意图不明时，作为决策缺口询问用户。验收 SHALL 检查可区分的决策场景中的实际行为：已确认意图足以确定边界时自行写明有界保证；用户意图不明或划界会改变已确认承诺时先询问，不自行定稿。验收不要求穷举任意自然语言措辞或外部格式特性组合。

          - **环境相关的保证**
            - 保证为“partial 独立检出可复现自查依据”，其结果取决于 Git 配置与文件名编码
            - Propose 写明覆盖本组自查实际读取的已跟踪文件、未跟踪文件与目录内容，以及是否排除仓库本地 Git 配置覆盖与非 UTF-8 文件名；是否排除由用户决定

          - **损坏输入不推断**
            - 已确认设计为“update 不改写无法解析的配置；check 报告引用不可读”
            - Propose 将 check 的引用诊断限定于可解析的配置，损坏配置只报告不可读；不写“损坏时仍推断可确定的旧引用”
        acceptanceCases: []
      - name: Apply 中的定点修订
        body: |-
          用户在 Apply 中要求或裁定的设计修改局限于其点名的 Section、无需新增 Element、改结构或新增目标时，Agent SHALL 以 Propose 职责完成定点修订，而不执行整份 Change 的形成流程与收尾门禁：读取 `stageRules.propose`；只改写受影响措辞，未修改的现有 Contract Section 作为 MODIFIED 加入 Delta 并列入 proposal Behavior Source；核对同一 Element 的相关 Section、验收案例与引用该 Section 的 tasks 验证方向；运行 Change 校验；对绑定记录增量重新保存覆盖；只向用户报告本次改动，随后回到 Apply。用户的裁定即授权本次修订与继续实施，不再追问。同轮的裁定按合并后的范围一次修订、校验并重存覆盖；不能拆分裁定，以规避正常 Propose。定点修订只在 Apply 中触发；Propose 阶段内对已就绪 Change 的局部修订沿用局部修订后复查受影响机制的规则。核对发现冲突超出该 Element，或裁定需要新增 Element、改结构或新增目标时，对受影响部分转入正常 Propose。

          - **局部裁定**
            - Apply 中用户对 QUESTION 裁定采用较窄读法，只涉及一个 Section
            - Agent 改写该 Section，同步修正仍按宽读法书写的验收案例，校验并重存覆盖，报告改动后继续 Apply，不重新展示整份草稿

          - **冲突超出 Element 时升级**
            - 改写后另一个 Element 的 Contract 仍按被替换的读法承诺
            - Agent 对受影响部分转入正常 Propose，不以定点修订处理
        acceptanceCases: []
  element:propose-role:
    declaration:
      identity: propose-role
      kind: element
      parent: agent
      title: Propose Role
      definition: Propose 是 Agent 将 Change 雏形收成完整 Change 的工作身份。它复用已确认设计与有效 Design Summary，绑定并使用可用的已确认设计记录，按写作规则编写完整 Semantic Delta 与 Change Plan，并编排原子细节覆盖检查及其 CLI 记录与确定性校验；它交付可进入实现的 Change，不修改项目实现、不更新正式模型，也不关闭 Change。
    sections:
      - name: 写入 Change 制品
        body: |-
          Propose Role SHALL 组织并写入完整 Semantic Delta 与 Change Plan，按复杂度与用户审阅；可讨论并确认小范围调整、自主处理细枝末节，不自行大量扩写设计。需要重新实验判断方案时返回 Explore。

          可通过 CLI 维护与 Explore 共用的设计记录：pending 内容可主动维护，accepted、excluded 与已确认内容实质修改遵循用户确认边界。除此之外不任意写入 Change 目录外项目文件，不实现项目或更新正式模型。

          Propose Role SHALL 复用有效的已确认理解；缺少有效 Summary 时，主动取证并通过针对性提问理解问题、目标、约束、方案及验证方式，不将候选路线当成完整意图。成文时检查方案及关键假设的证据；确认不证明可行，方案失败不自动证明意图误解或目标不可达。已有依据能确定的错误自行修正；涉及已确认承诺或重大取舍时说明选项并请求裁决，不重复询问已明确内容。
        acceptanceCases: []
      - name: 交付可进入实现的 Change
        body: |-
          Propose Role SHALL 将 Propose 完成的完整 Change 交付给 Change Implementation。

          - **Propose 活动完成**

            - Delta、Plan、审查与确认均完整
            - Agent 报告该 Change 可进入 Change Implementation
        acceptanceCases: []
      - name: 不修改项目或正式模型
        body: |-
          Propose Role SHALL NOT 修改项目实现，也 SHALL NOT 将 Delta 应用于 Semantic Model。

          - **Change 已形成**

            - Propose 到达出口
            - 项目实现与正式模型保持未落实该 Change 的状态
        acceptanceCases: []
      - name: 复用有效上下文并按需补读
        body: |-
          Propose 工作身份 SHALL 在阶段入口与收尾执行完整 Design Record 门禁，在上下文有效期间复用最近成功读取且仍有效的记录内容、摘要与已知 identity；局部问题通过 `record show --entry` 选择读取，通过 CLI 局部更新，必要时用 `--diff` 核对变化。Semantic Model 读取 SHALL 从候选定位逐步展开到显式 identity 的完整 Declaration 与 Contract，不自动查询 impact 返回的全部 identities。

          上下文压缩、会话切换、发现记录已变化、相关模型 drift 或无法确定当前状态时，Propose SHALL 重新建立完整依据。Agent MUST NOT 从旧摘要、路径、残余会话内容或实现证据猜测缺失的 Definition、Contract 或记录状态。完整 Contract 与 Acceptance Cases 不得被摘要、截断或改写。
        acceptanceCases: []
      - name: 编排记录绑定与覆盖
        body: |-
          Propose Role SHALL 在目标 Change 确定后经 `xirang record bind` 绑定所选的适用记录，并在完整 Change 通过 validation 后、以及之后每次更新 Change 时，经 `xirang record coverage` 为受影响的绑定记录记录原子细节覆盖检查结果；目标语义到任务的覆盖复核同样通过后才报告可进入实现。记录保持活动，Propose Role SHALL NOT 冻结、复制或移走记录，也不请求用户对整份 Change 作单独接受。没有记录时直接按普通 Propose 路径交付，不执行空覆盖记录。

          - **带记录交付 Change**

            - 记录已绑定，覆盖结果对应当前记录与 Delta，最终校验通过
            - 报告 Change 可进入实现，记录仍为活动状态。

          - **修订后覆盖过期**

            - 绑定记录或 Delta 在覆盖记录后改变
            - 先重新检查并记录受影响记录的覆盖，再展示该版本或报告就绪。

          - **无记录交付 Change**

            - 完整 Change 仅由已确认设计与模型形成
            - 不调用 `xirang record bind` 或 `xirang record coverage`，不为流程创建空记录。
        acceptanceCases: []
  element:propose-workflow:
    declaration:
      identity: propose-workflow
      kind: element
      parent: propose
      title: Propose Workflow
      definition: Propose Workflow 定义 propose workflow 创建 change、分离 behavior/architecture source impact、生成完整制品并执行轻量验证的行为：semantic readiness 门禁、Design Summary 复用、制品定义先行写作、架构范围 reconcile、post-propose validation 一致性验证门禁与状态输出收敛。
    sections:
      - name: Propose 创建完整 change 制品
        body: |-
          系统 SHALL 提供 propose workflow，在不实施代码的前提下创建或更新 change，并生成 `proposal.md`、delta Contracts、`design.md`、`tasks.md` 与架构变化所需的结构目标制品。Workflow SHALL 在 semantic readiness 通过或用户明确 override 后才创建新 change，并 SHALL 将 graph 与 contract impacts 解释为同一 Semantic Model 的 module scopes。

          - **创建新 change**

            - 用户明确要求创建 new change
            - semantic readiness 已通过或用户已明确 override
            - 派生 change ID 不存在
            - workflow SHALL 执行 `xirang new change`
            - SHALL 按 artifact dependency order 生成 apply 所需制品

          - **Readiness 未通过时不创建 change**

            - semantic readiness 不完整且用户未 override
            - SHALL 报告缺失项并停止
            - SHALL NOT 创建 change directory

          - **更新 existing change**

            - 用户明确要求更新 existing change
            - SHALL 原地更新
            - SHALL 合并现有 artifacts、当前输入、Design Summary、formal model 与 implementation evidence 判断 readiness

          - **Workflow stage 边界**

            - 生成 propose skill
            - 声明 PROPOSE 只写目标 Change 制品，禁止修改 implementation 或正式模型
            - 允许通过 CLI 维护共享设计记录，pending 可主动维护，accepted、excluded 及确认内容的实质修改须用户允许；允许将适用记录绑定到所选 Change 并经 record coverage 记录覆盖结果。除此之外不得任意写入 Change 目录外文件，不将记录权限视为正式实现权限

          - **New change ID 冲突**

            - 用户要求 new change 且 ID 已存在
            - SHALL 停止并要求另一个 ID
            - SHALL NOT 覆盖或自动改名

          - **Identity 不明确且 ID 已存在**

            - 用户意图未明确区分 update existing change 或 create new change
            - 派生 ID 已存在
            - SHALL 一次询问用户选择
            - non-interactive mode SHALL fail fast

          - **等价 artifact 结果**

            - 用户调用 propose
            - change directory 与 planning artifact set SHALL 完整创建
        acceptanceCases: []
      - name: Propose smart routing
        body: |-
          Propose SHALL 优先复用 conversation 中已确认的 `Design Summary`，忠实文档化已确认设计。它 MAY 依据已确认意图和建模规则完成局部模型组织，并在既定范围内自主处理细枝末节、组织案例和目标及修正表达或推导错误，不得自主大量扩写实质设计；新发现的重大决策点 SHALL 先说明选项与推荐，再一次一问等待用户确认。小范围内容与方案调整可在 Propose 内交互确认并维护记录；需要重新设计实验判断可行性或大幅重做设计时返回 Explore；完成披露不能代替决策前确认。没有有效 Summary 时 SHALL 通过项目证据与针对性提问建立对问题、期望结果、约束、影响范围、方案和验证方式的理解，不把用户给出的路线视为完整意图；解决影响目标且需要用户裁决的缺口及未决 Source decisions 后判断 semantic readiness，不得使用输入长度或技术关键词评分。Readiness 与 override 结果 SHALL 只存在于对话状态，不得写入 artifacts。

          Propose SHALL 复用已确认决定及仍适用的证据，在推荐方案或认定方案就绪前，独立判断方案是否可行、能否在约束下达成预期结果。SHALL 主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，并向用户表达自己的判断和关键理由。

          - **复用 Design Summary**
            - conversation 包含已确认的 Design Summary
            - Propose 说明正在复用，向 proposal、Delta、design 与 tasks 分发适用的确认内容
            - SHALL NOT 重新执行字符数或 detail score 判断

          - **Semantic readiness 不完整**
            - 必要设计依据缺失或影响目标的实质 Source decision 未决
            - Propose 在对话中列出具体缺口；孤立决策可就地询问，大幅设计工作建议 Explore
            - readiness 通过或被明确 override 前 SHALL NOT 创建 change 或写入制品
            - 新决策确认前 SHALL NOT 将依赖它的内容写成确定方案

          - **用户显式 override**
            - Propose 已报告 readiness 缺口且用户明确要求直接生成
            - Propose 接受 override 但 SHALL NOT 猜测影响 behavior 或 architecture 的关键决策；必要确认无法取得时报告阻碍

          - **无 Summary 的最低就绪条件**
            - 问题、期望结果、约束、影响范围、方案与验证方式均明确且不存在影响 Source 的未决决策
            - Propose 说明就绪并继续，不因涉及多个 subsystem 就强制返回 Explore

          - **测试安排分发**
            - 已确认测试策略含过时测试原因或一次性验证
            - 过时原因写入 design；tasks 只记录对应目标与要验证的结果，包括删除后的缺失结果，不预定测试文件、动作或一次性命令
            - Apply 在实施时判断具体测试更新、删除与一次性验证，不制造多余持久测试

          - **Routing decision 不污染 artifacts**
            - Propose 报告 readiness、缺失项或 override
            - 这些运行过程信息 SHALL 只保留在对话，不写入 Change 制品

          - **已有充分上下文**：复用已明确内容，继续成文，不为完成流程重复提问。

          可按已确认意图与框架规则完成的局部组织 SHALL NOT 作为独立的就绪阻塞；真正待裁决的承诺、范围或重大方案选择仍阻塞相关写入，显式 override 不提供缺失决策。
        acceptanceCases: []
      - name: Proposal 分离 behavior 与 architecture source impact
        body: |-
          Proposal SHALL 保留 canonical `## Source Impact` 兼容结构，并分别声明 behavior source scope 与 architecture source scope。两部分 SHALL 明确属于同一个 Semantic Model；Element 的 Contract 由该 Element 的稳定 identity 定位（Section 全局寻址为 `<element identity>#<Section name>`），不存在独立 Spec ID 或 Contract 绑定 registry。

          - **Contract scope 使用 Element identity**

            - Element Contract behavior 或 guarantee 变化
            - Behavior Source SHALL 使用受影响 Element 的稳定 identity
            - change-local delta SHALL 只为这些 Elements 在 change `elements/` 分区创建或修改对应单元

          - **Graph scope 使用 elementId**

            - Metamodel、element、containment、definition、relationship 或 view 变化
            - Architecture Source SHALL 使用稳定 identity 或明确的新 element identity
            - exact graph operations SHALL 定义在四分区 Semantic Delta 中

          - **Source module 不变化**

            - 某 module scope 确认不变
            - 对应 section SHALL 写 `None`
            - unresolved impact MUST NOT 表示为 `None`

          - **Proposal 分离 source impact**

            - Agent 获取 proposal definition
            - Behavior Source SHALL 使用 Element 稳定 identity
            - Architecture Source SHALL 使用 stable element identities

          - **Optional contract 缺失不创建 Spec**

            - optional element 没有 Contract
            - propose MUST NOT 仅凭该状态创建 Contract 单元
            - required element 缺失 contract SHALL 作为 source completeness gap 处理
        acceptanceCases: []
      - name: Propose 在架构 delta 前 reconcile architecture scope
        body: |-
          Contracts 与 `design.md` 完成后，propose SHALL 重新读取 proposal graph scope、design decisions、formal Semantic Model 与 implementation evidence，再生成结构目标。Workflow SHALL 在完整 Target Semantic Model 上联合检查 Element Declarations、Relationships 与 Element Contracts。

          - **Design 改变 graph scope**

            - 已确认决定或允许自主完成的局部模型组织使结构影响及相关 Contract 归属与 proposal 初稿不同；写入 design 本身不构成确认
            - SHALL 更新 proposal 中受影响的源范围，并同步调和 Delta 与 Plan
            - exact target graph SHALL 写入 Semantic Delta

          - **无 graph change**

            - Architecture Source 为 `None`
            - SHALL 省略结构目标
            - SHALL NOT 从 contract change 发明 graph operations

          - **指导生成 Semantic Delta**

            - change 影响 Architecture semantics
            - skill SHALL 指导在对应分区创建顶层 ADDED、MODIFIED、REMOVED sections
            - SHALL 要求 MODIFIED entity 使用完整 target payload

          - **Binding 指向同一 delta 新 element**

            - Contract 的宿主 Element 只存在于同一 delta 中新增
            - propose SHALL 在 Target Semantic Model 上联合验证
            - MUST NOT 将其误报为 formal model missing element

          - **Graph no-op**

            - Architecture Source 为 None
            - SHALL 省略 `metamodel/`、`relationships/` 与 `views/` delta 单元
            - SHALL NOT 创建空 model 单元
        acceptanceCases: []
      - name: Propose 状态输出保持收敛
        body: |-
          Propose SHALL 默认只在 readiness、blocker、草稿审阅与 final summary 节点输出流程状态；用户要求交互模式时 SHALL 在按机制展示草稿的审阅节点与用户讨论，而不逐制品播报进度。需要用户决定时 SHALL 一次询问一个问题。

          - **Readiness 状态**
            - Propose 完成 semantic readiness 判断
            - SHALL 报告 Design Summary reuse、readiness 或具体 gap

          - **草稿审阅**
            - Propose 展示完整草稿或修订版本
            - SHALL 披露自行补充及其依据和位置，修订时只说明相对上次审阅的实质变化，并指出影响判断的警告、证据缺口与覆盖例外

          - **最终总结**
            - Propose 完成 artifacts、validation 与 report generation
            - SHALL 汇总 artifacts、errors/warnings、effective diff review 与 ready-for-apply 状态
            - SHALL NOT 按沿用确认、自行补充、新确认决策与未决事项四类复述，也不在此时首次披露审阅所需的信息
            - SHALL 区分实际 CLI 结果、Agent 语义检查与证据缺口，不以制品数量或引用合法代替实际覆盖，不另建补充台账
            - 影响目标或方案的未决决策 SHALL 阻塞 ready-for-apply

          - **Blocker 状态**
            - identity、source decision、validation 或 effective diff 阻塞流程
            - SHALL 报告必要 blocker，需用户决定时一次问一个问题
        acceptanceCases: []
      - name: 仅在 Propose 形成结构目标时应用拆分指导
        body: |-
          Propose Workflow SHALL 仅在形成或重组 hierarchy 时读取 normalized decomposition 指向的完整方法，并在框架约束内组织结构；已经确认的记录或 Summary 结构决定 SHALL 复用，不静默重做。局部组织与实质选择的处理 SHALL 使用本阶段的统一决策规则，不因记录部分确认、答案不唯一或 BF 逐层推进自动暂停。

          - **记录只确认部分结构**：保留已确认字段，对其余部分依据当前模型、意图和配置方法继续组织；需要改变确认决定或作出实质选择时，先请求用户裁决。
          - **Contract-only**：没有 hierarchy 形成或重组需求时，不加载分解方法，不因存在默认方法制造结构变化。
          - **指导不可读**：停止相关结构形成，不替换为另一个方法或从实现目录猜测目标。
          - **方法存在语义疑点**：按本阶段决策规则取证和判断；需要用户裁决时等待，不能以方法内的笼统逐层确认要求替代该判断。
        acceptanceCases: []
      - name: Propose 按 TDD 闭环划分 Tasks
        body: |-
          Propose 生成 `tasks.md` 时 SHALL 按用户能审阅的目标行为而非代码文件、组件或规范条目数量组织任务。编写目标前，Propose SHALL 从本 Change Semantic Delta 确定每个需要实现的 Section 由哪个目标交付；每个目标 SHALL 引用它交付的 Contract Section（可为多条），并按 Tasks Document 的定位写一条 Verify，而不复制完整规范或提前选择测试边界、动作、文件与命令。相关提示词、受管生成面及实现由 Apply 在同一目标下形成可验证闭环。Propose SHALL 对照已确认来源和目标 Contract 检查 Section 归属与 Verify 的一致性，不能仅核对引用存在；缺少目标行为时先修正 Contract。只有用户指定的实施次序 SHALL 排列为任务先后并在 design 或 proposal 至少一处说明；普通技术依赖由 Apply 在现场判断。

          - **跨组件目标**
            - 多个实现面交付同一行为
            - Propose SHALL 作为同一目标与验证方向呈现，不按文件类型拆分

          - **用户指定先后次序**
            - 用户要求 A 完成后才能推进 B
            - tasks SHALL 把 A 放在 B 前，design 或 proposal 至少一处说明依据；业务时序或数据状态约束 SHALL 由 Delta Contract 表达

          - **就绪复核**
            - 目标语义已确定，Propose 准备声明可实施
            - SHALL 检查每个待实现目标有可理解的任务与验证方向，未规定普通任务必须预先达成独立 GREEN 或列出全部实际依赖
        acceptanceCases: []
      - name: Propose 使用制品定义先行写作
        body: |-
          每个 artifact 写入前，workflow SHALL 读取 resolved definition，按 content boundaries 路由语义，再执行 artifact instruction 与 template。Delta Contracts SHALL 只包含 target-state 的 Sections 与 Acceptance Cases；Acceptance Case SHALL 描述特定条件下的可观察行为，SHALL NOT 规定实现结构、文档排版、说明性措辞、标题顺序或测试拆分，除非该精确表示本身就是可观察契约；完成 artifacts 后 SHALL 使用统一 change compiler 审阅 effective changes。

          - **Acceptance Case operations 通过 diff 审阅**

            - Agent 已完成 delta Contracts、design、结构目标与 combined validation
            - SHALL 通过 validate --change <name> --preview 显式请求并审阅 concise preview
            - 非预期 operation SHALL 阻塞 ready-for-apply 并要求修正 source

          - **Sections 按 Behavior Source 生成**

            - propose 创建 change-local Contracts
            - SHALL 只消费 proposal Behavior Source 中的 Element identities
            - SHALL 读取 Formal Contract 的 exact Section titles 后 author delta

          - **Specs boundary 不重复定义**

            - workflow 生成 Contracts
            - SHALL 按需读取共享制品 reference 中的 resolved definition 与 Element-owned Contract delta authoring 指导
            - SHALL NOT 在 workflow template 维护竞争的 behavior boundary

          - **Acceptance Case 写行为而非排版**

            - Propose 编写或修改 Acceptance Case
            - Acceptance Case SHALL 描述条件与可观察结果
            - SHALL NOT 把生成文档标题、段落顺序或完整例句当作行为，除非该精确 token 本身是对外协议
        acceptanceCases: []
      - name: 按复杂度组织交互审阅
        body: |-
          Workflow SHALL 默认引导 Propose 在材料决策齐备时连续编写完整 Change 后集中审阅；只有用户明确要求交互推进时 SHALL 按一项机制或一组相关 Elements 的实际草稿及其目标、验证方向分段审阅，取得该组反馈后才继续下一组；分组讨论不代替整单收尾校验与覆盖。简单变更可只有一组，不按 Element 数量或 artifact 写作顺序机械停顿。两种模式下，新发现的重大缺口都 SHALL 及时提出并等待裁决，批量模式不授予 Agent 猜测未确认决策的权力。

          Workflow SHALL 在最终校验后为每份绑定记录运行 `record coverage`，并在绑定记录或 Delta 变化后、展示修订后的完整版本前重新记录受影响记录的覆盖；记录在审阅与修订期间保持活动。Workflow SHALL NOT 请求用户接受整份 Change，也 SHALL NOT 冻结或移走记录；CLI 通过不视为用户确认。
        acceptanceCases: []
  element:quality:
    declaration:
      identity: quality
      kind: element
      parent: change-implementation
      title: Quality
      definition: Quality 是 Change Implementation 中以 commit 绑定的 Review、Opt 交付与 Seal 声明协调实现判断并控制进入 Closure 的阶段。它承载独立基线审查、默认独立机会检查、授权改进及保留改动的累计独立审查；主 Agent 负责投入和声明，Reviewer 独立判断，CLI 校验意见顺序与提交关联。它不负责代码恢复或工作区新鲜度判定。
    sections:
      - name: Review 通过后建立 Baseline
        body: Quality SHALL 在 Opt 或 Seal 前要求至少一条通过的 `full-change` Review。Review opinion 绑定已提交且在审查期间 HEAD 不变的 Git commit；完整 Review 失败后的修正形成不同 Git commit 并重新审查。通过的完整 Review 是后续 Opt 的基线，不证明 Opt 以后的改动经过独立审查；纯措辞裁定按 `apply-quality-integration` 写入 clarification 时，首次 Opt 基线移到其澄清提交，clarification 不构成独立审查；Quality 不为 commit 保存代码恢复状态。
        acceptanceCases: []
      - name: 成功优化推进 Checkpoint
        body: 最终状态完成主 Agent 判断所需的全部验证且证据仍适用时，Quality SHALL 保存最终 successful checkpoint。优化中的中间状态按恢复需要保存；局部测试通过不自动构成最终成功，也不要求每个方向 commit 或 Review。
        acceptanceCases: []
      - name: 失败优化恢复 Checkpoint
        body: 优化引入的问题 SHALL 依据实际证据局部修正或撤销并验证，保留其他可靠优化，不因测试或 Review 失败固定整批回滚。合并后无法直接定位时 MAY 拆分、二分或采用更合适方法；各部分单测通过但组合失败时 SHALL 检查组合影响。无法确认局部恢复可靠时 SHALL 恢复到可确认基线；仍无法确认时停止并交回主 Agent，不以未解决状态完成。
        acceptanceCases: []
      - name: 保留失败方向与优化历史
        body: Quality SHALL 在唯一质量 JSON 中保留 Review opinion 历史及 Opt opinions，包含已放弃方向、原因和处理结果，以供主 Agent 后续判断并避免重复尝试。该记录保存意见，不保存代码快照、测试输出或恢复事件；Git 承载代码修改和恢复历史。
        acceptanceCases: []
      - name: 仅以最新成功状态完成
        body: |-
          优化前实现 SHALL 通过独立 full-change Review。Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          协调者根据累计改动、行为保持依据与覆盖确定适用测试和范围并说明理由，Opt 自测不替代独立 Review；已确认的当前 Change 基线缺陷须修复并通过针对问题及影响的 supplemental Review。只有所需验证全部通过、证据适用、交付完整且无未解决正确性或恢复问题，才可保存最终 successful checkpoint 并完成。
        acceptanceCases: []
      - name: 收口后确认可进入 Change Closure
        body: |-
          Quality SHALL 仅在基线 Review 与适用的累计独立 Review 均已通过、Seal 前已有真实 Opt 处置、且主 Agent 已记录有效 Seal 声明时认定 Quality 完成并取得默认交付归档的质量资格；quick 的豁免与放弃留档不表示 Quality 完成。已执行 Opt 的处置 SHALL 包含 opinion 及 `baseCommit`、`resultCommit`；未执行 Opt 的处置 SHALL 包含简短理由。Seal 声明 SHALL 绑定一个 Git commit，并由主 Agent 声明该版本可运行且预期通过适用测试。CLI 不执行测试、不保存测试输出、不要求工作区 clean、不要求 Seal commit 等于 HEAD 或工作区内容，也不要求在 Seal 或 Archive 前单独提交 Quality JSON。Archive 的 Quality 门禁只确认 Seal commit 对象仍存在。

          存在变更 Opt 时，CLI SHALL 要求其后的 full-change 或 incremental PASS，受审 commit 等于最后一次变更 Opt 的结果或为其 Git 后继，Seal 绑定该受审 commit。只读交付不能抹去此前义务，其他类别 PASS 不能掩盖未解决 FAIL；supplemental 不自动代表累计优化审查。

          纯措辞裁定按 `apply-quality-integration` 写入 clarification 时，原 full-change PASS 仍关联 A，clarification 关联 A 与其澄清提交 B；clarification 不能满足任何 Review 门禁或 Opt 后补审，未完成的其他 Review 义务不得跳过。
        acceptanceCases: []
      - name: 活动 Change 的显式重新验证
        body: |-
          用户明确要求活动 Change 从头重新验证时，Quality SHALL 在原流程已停止、无旧执行者或待处理写入与恢复后，在同一 Change 保留原代码、commits/checkpoints、旧记录和失败原因，并建立新的验证依据。新基线 SHALL 由 fresh-context Reviewer 重新审查，旧 PASS 只作历史参考；不修改历史冒充新结果。普通修正、局部撤销和中断续跑 SHALL 继续原委托，不自动变为从头重验。

          - **同代码重审**：用户因旧证据不可信要求从头 Review/Optimization，即使代码相同也取得新的独立 Review，保留旧历史。
          - **旧执行者未结束**：Reviewer 或 Opt 仍在运行时，不开启并行重验或更换写入者。
          - **旧格式记录**：不支持的旧记录给出诊断并原样保留，如何继续由主 Agent 与用户判断，不自动转换成新完成结论。
        acceptanceCases: []
      - name: 按阶段与证据缺口推进
        body: |-
          通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。若 Apply 对 A 的 PASS+QUESTION 裁定按 `apply-quality-integration` 写入 clarification，默认 inspection 以其澄清提交 B 为基线。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

          实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

          Review findings、WARNING、QUESTION 和 Required Corrections SHALL 由协调者处理，Quality 不自动修改 tasks.md。QUESTION SHALL 在修正、Opt 或 Seal 前交用户裁定。已确认的基线缺陷修复必须 supplemental Review；没有有效 Seal 不得执行默认交付归档；quick 与放弃不代表 Quality 完成。
        acceptanceCases: []
      - name: 单一 Quality Record 承载意见与 Seal
        body: |-
          Quality SHALL 仅将 Review opinions、措辞澄清关联（clarification）、Opt opinions 或明确不做 Opt 的处置及当前 Seal 声明持久化在每个 Change 的一个 Git-tracked JSON 文档中。代码状态、执行过程、测试输出与恢复状态不复制进该文档；CLI 对更新执行原子写入与 revision compare-and-swap。

          Review、clarification 与 Opt opinions SHALL 保存 CLI 分配的写入 revision，复用同一个 CAS revision，不新增时间戳或第二套计数器。schemaVersion 为 5；旧版本明确拒绝并保持原样，不迁移、不补造历史顺序。
        acceptanceCases: []
  element:realization:
    declaration:
      identity: realization
      kind: perspective
      parent: project.root
      title: Realization
      definition: Realization 是将项目意图落实为项目状态的 Perspective，独立建模以从推进过程与协作结构两个互补角度组织 Semantic Model 构建和 Change 演进。在推进过程上，它通过 Semantic Model Build 构建或重建 Semantic Model，通过 Change Realization 将已授权 Change 落实为项目新状态并收束；在协作结构上，由 Participants 承担授权、判断与编排，由 Interaction Surfaces 提供配置、呈现与确定性操作。
    sections:
      - name: 通过 Semantic Model Build 构建模型
        body: |-
          Realization SHALL 通过 Semantic Model Build 构建或重建 Semantic Model。

          - **项目需要建立模型**

            - 用户授权模型构建范围与依据
            - Realization 进入 Semantic Model Build
        acceptanceCases: []
      - name: 通过 Change Realization 落实变更
        body: |-
          Realization SHALL 通过 Change Realization 将已授权 Change 落实为项目新状态并完成收束。

          - **Change 获得授权**

            - 完整 Change 可进入实现
            - Realization 推进 Change Implementation 与 Closure
        acceptanceCases: []
      - name: Participants 承担协作职责
        body: |-
          Realization SHALL 由 Participants 承担授权、判断与编排。

          - **推进需要语义判断**

            - 确定性操作不足以完成决策
            - 适用 Participant 承担判断
        acceptanceCases: []
      - name: Interaction Surfaces 提供操作支撑
        body: |-
          Realization SHALL 由 Interaction Surfaces 提供配置、呈现与确定性操作。

          - **推进需要模型操作**

            - Agent 需要查询、校验或状态转换
            - 它通过适用 Interaction Surface 完成操作
        acceptanceCases: []
      - name: 以两个维度完整描述落实
        body: |-
          Realization SHALL 由推进过程完整描述 Activity 或 Stage 的入口、推进、约束与结果，并由协作结构完整描述 Participant 或 Agent 工作身份的授权、责任、判断、操作、协调与交付。

          - **理解同一落实工作**

            - 用户或 Agent 查看一个 Realization 工作
            - 推进过程说明工作如何成立且协作结构说明主体承担什么职责
        acceptanceCases: []
      - name: 允许跨维度语义覆盖
        body: |-
          推进过程与协作结构 MAY 在各自维度表达相互覆盖的规范语义，且任一维度 SHALL NOT 被表达为另一维度的差量。

          - **Role 承担 Activity**

            - Agent 工作身份描述其承担 Activity 的相关职责
            - Activity 与 Role Contracts 分别保持各自维度的完整语义
        acceptanceCases: []
  element:realization-process:
    declaration:
      identity: realization-process
      kind: perspective
      parent: realization
      title: 推进过程
      definition: 推进过程是按落实工作如何发生的过程角度组织 Semantic Model Build 与 Change Realization 的 Perspective。它包含各阶段和活动的入口、顺序、约束与结果，不包含承担这些工作的 Participants、Agent 工作身份或 Interaction Surfaces。
    sections:
      - name: 推进过程维度组织
        body: |-
          realization-process SHALL 从过程推进角度组织 Realization 的落实活动：Semantic Model Build 构建或重建 Semantic Model，Change Realization 将已授权 Change 落实为项目新状态并收束。

          - **推进过程容纳两类落实活动**

            - 浏览 realization-process 的 descendants
            - 呈现 Semantic Model Build 与 Change Realization 及其细化阶段

          - **过程维度不定义语义来源**

            - 用户或 Agent 依据推进过程推进项目
            - 过程维度自身不构成新的语义来源
            - 规范性语义仍由 Semantic Model 与 Change 表达
        acceptanceCases: []
  element:references-home:
    declaration:
      identity: references-home
      kind: capability-specification
      parent: agent-workbench-projection
      title: 共享 Reference 交付
      definition: 共享 Reference 交付是息壤完整专项指导的项目级交付契约。它按 Agent 正在做的事分组组织唯一内容来源，承载语义写作与质量协作等独立指导，维护项目根引用、文件唯一性、工具中立、按需加载和用户模板路由；公共基础与阶段流程由 skills 承担，物理同步由工作面整体执行。
    sections:
      - name: Scope and Non-goals
        body: 共享 Reference 交付 SHALL 在项目级提供工具中立、按主题唯一维护的完整专项指导，并支持按需读取和用户模板路由。公共基础与阶段流程由 skills 承担，实际角色执行由 Agent 承担。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          四分区差量的 Definition、Guidance、Template SHALL 从 semantic-delta 制品的写作指导源文件投影到项目根 `.xirang/references/artifacts/semantic-delta.md`，文件名与工作面入口一致，Windows、macOS、Linux 上均可按项目根定位。

          内置 reference SHALL 唯一物化于项目根 `.xirang/references/<组>/<名>.md`，源文件为安装包内 `guidance/references/<组>/<名>.md`，两者一一对应；各工具 skill 目录不保存副本。子目录本身表明由 Xirang 管理，文件名不带 `xirang-` 前缀；名称与所在组及职责一致，而不是沿用旧文件名。reference 按 Agent 当下正在做的事组织：阶段专属内容按阶段分组，跨阶段内容按动作分组，共 43 份：

          | 组 | reference |
          |---|---|
          | `artifacts/` | proposal、semantic-delta、design、tasks |
          | `model/` | context、authoring、business-specification、decomposition、decomposition-authoring |
          | `records/` | use、write、compile、coverage |
          | `explore/` | summary |
          | `propose/` | drafting、closing |
          | `build/` | authoring、review、promotion |
          | `snack/` | reconcile |
          | `apply/` | isolation-branch、isolation-worktree、isolation-current-branch、design-revision、partial-review、output |
          | `quality/` | review、review-findings、optimization、optimization-failure、wording-clarification、seal、cli、recovery |
          | `testing/` | test-quality |
          | `debugging/` | diagnosis |
          | `implementation/` | code-retirement |
          | `archive/` | abandon、git-handoff、commit-boundary、commit-archive、commit-merge-summary |
          | `configuration/` | edit |

          生成入口标明 project-root file，以项目根解析路径；skill、内部 Agent 制品、reference 与共享片段中的引用使用 POSIX 记法的 `.xirang/references/<组>/<名>.md`，物理定位经 Node.js path API 完成，Windows、macOS、Linux 上交付相同的子目录结构。内容与规范生成源一致，同一完整规则只在一个位置维护。

          同步 SHALL 逐文件覆盖清单内的受管文件，按需创建组子目录，不做目录级删除；清理只作用于显式登记及受管依据可确认的对象，不按名称模式猜测所有权。用户修改的受管文件按源模板重新交付，自定义方法和模板使用独立文件，留在 `.xirang/references/` 顶层或用户自选位置。

          此前平铺交付的 31 个 `.xirang/references/xirang-*.md` 文件名 SHALL 作为显式清理清单登记在同步器中。update 时，清单内文件仅在带有 Xirang 托管标记或内容与已登记的已知版本一致时删除；清单外文件、不满足受管依据的同名文件以及 `.xirang/references/` 顶层的用户文件一律保留。

          完整专项指导 SHALL 覆盖模型导航、语义写作及业务规格、结构分解及方法编写、测试质量、配置修改、Design Record、Quality 与恢复。Design Record 指导 SHALL 按动作分为四份：`records/use.md` 承载使用记录（读取、面向用户呈现、记录决定与 Summary 门禁），开始使用记录时以及 Propose、Build 进入时读取；`records/write.md` 承载写入记录（确认即记录、条目写入标准、写入协议），需要写入或修订记录时读取；`records/compile.md` 承载编译记录（Change 记录选择与绑定、写作规则），选择、绑定记录或把记录编入 Change 或 Candidate 时读取；`records/coverage.md` 承载覆盖门禁，在收尾的覆盖检查时读取。Explore 不读取编译与覆盖指导。把记录复制为 Candidate `record-source.md` 的规则仅 Build 使用，由 `build/review.md` 承载。共享语义写作指导规定当前状态、Declaration/Contract 边界、Section/Acceptance Case 与源意图忠实性；质量协作指导规定证据、角色委派、意见、Seal 与恢复。common 直接承载基本配置使用规则，用户修改请求按需读取 `configuration/edit.md`。

          默认结构分解指导 SHALL 交付为 `.xirang/references/model/decomposition.md`，可通过默认 decomposition 值解析读取，按领域概念、能力或用户目标形成任意深度结构，区分有语义边界的 Perspective 与仅呈现的 View，使用类型化 Relationships 表达跨视角联系，在 Kind 不足时扩展元模型；不限制 C4 或固定层数。用户显式项目方法优先，框架身份、父子精化、MECE、广度优先与确认纪律由共享语义写作/工作流承担。本项目方法保留 semantic-objects/realization 及 realization-process/collaboration-structure 维度，项目专属划分不成为所有项目默认要求。

          指导 SHALL 按实际工作需要读取，当前有效可用时复用，换项目、正文丢失或指导变化时重读；common 不预加载全部 references。业务规格写作前加载完整标准，Apply 仅消费 Contract 时不额外加载 4+N 编写规则。

          Git 提交模板 SHALL 支持 git.commitMessage.boundary/archive/merge 的用户路径覆盖，路径为项目根相对 POSIX 字符串。已配置时读取用户文件，否则分别读取 `archive/commit-boundary.md`、`archive/commit-archive.md`、`archive/commit-merge-summary.md`；Agent 生成相应提交前读取对应模板，不在主 skill 内联完整格式，不以 archive CLI 的推荐文字替代读取。boundary 模板说明 subject、Why、Changes、Implementation footer 及信息来源；archive 模板说明 subject/Why/Changes；merge 模板说明 merge/squash 汇总格式。Windows、macOS、Linux 的物理定位使用平台路径解析，声明路径保持 POSIX 记法。

          调试与代码退役 SHALL 分别按实际任务提供指导，不是连续的必经步骤。两份 reference 由 Apply 和 Reviewer 共用，入口只说明何时读取；常规新功能开发、预期的 TDD 红灯及常规审查不预读。新功能开发中若出现需要调查的意外故障，转为按需读取调试指导。

          `debugging/diagnosis.md` SHALL 指导诊断者检查完整错误、失败输入和相关输出，在编辑前选择能区分候选原因的检查；沿错误数据追到首次违反契约的职责。拟在报错调用方加 guard、fallback 或特例时，先核对它是否负责容错；调用方有容错职责可在本地修，上游违约就修上游。单个调用方测试变绿不证明修对位置。偶发故障一次重跑通过只说明本次未复现；尽量保留失败输入、环境或事件时序，证据不足则说明缺口，不规定重试次数。

          `implementation/code-retirement.md` SHALL 以 Expected Semantic Model 为依据按职责而非整个文件判断去留。目标明确移除的承诺，其专用实现、入口和 fallback 随本次 Change 移除；不以迁移未完、未来退出条件或假想消费者保留旧行为。仍承担其他有效承诺的部分保留。内部旧路径无剩余职责且调用证据支持时可在范围内移除。已发布接口在仓库中无调用方，不证明外部无人依赖；当前 Change 已明确授权相应的不兼容变更则按授权执行，无须重复询问，否则先说明影响，由用户决定。

          移除功能承诺不授权迁移、覆盖或删除已有用户数据。Change 已明确约定数据处置的对象、范围与结果时按约定实现，无须重复询问；未约定就保持数据不动，只有因此无法实现目标时才提出缺口请用户裁决。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: |-
          写入前 SHALL 校验全部 reference 文件名全局唯一及内容工具中立。文件名冲突须报告文件与来源且不写入；包含需专门转换的工具语法时报告 reference 与匹配内容，不写入该 reference。未登记用户文件保持原样，受管前缀本身不证明可删除。

          非法 Git 模板路径（绝对路径、.. 上溯、反斜杠或非字符串）SHALL 告警并省略覆盖，回退内置模板；合法路径在实际读取时不可用则报告读取问题，不假称指导已取得。配置选中的结构分解指导不可读时停止结构工作，不替换方法。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。
        acceptanceCases:
          - name: 唯一物理位置
            body: 不同工具生成的 skill 都用项目根标记指向 .xirang/references，同一指南只有一个项目级文件，skill 目录没有 references 副本。
          - name: 保护用户内容
            body: 存在自定义方法及用户模板：update 后原样保留；被编辑的受管 reference 按模板刷新，显式 decomposition 配置不被替换。
          - name: 默认和用户分解方法
            body: 默认方法文件可读并支持任意深度语义精化；配置其他合法方法路径时入口读取该路径，不用默认内容覆盖。
          - name: 配置修改按需入口
            body: 普通 context 读取直接遵循 common；用户要求修改配置时，common 指向可读 edit reference，包含授权、范围、字段选择、保留内容、重读校验与报告协议。
          - name: 文件名与工具中立校验
            body: 两个模板声明同名 reference 时，生成报告冲突且不写入；reference 含未转换工具语法时定位该文件并拒绝写入。
          - name: 用户提交模板路由
            body: "git.commitMessage.archive: .xirang/references/my-boundary.md 指向合法用户文件时，归档制品提交前读取该文件，不读内置 archive 模板；未配置时读取对应内置文件。"
          - name: 跨平台与非法路径
            body: Windows/POSIX 均能按项目根定位同一 reference；commitMessage 为绝对路径或含 .. 时省略覆盖并用内置路由，不影响其他合法配置。
          - name: Design Record 指导按用途载入
            body: Explore 讨论设计时读取 `records/use.md`，记录用户确认时另读 `records/write.md`，不取得写作规则、覆盖门禁或绑定规则。Propose 进入时只读 `records/use.md`；发现 Change-context 记录需要选择、绑定或编译时读 `records/compile.md`；收尾覆盖检查时读 `records/coverage.md`。Build 进入时读 `records/use.md`，编译记录前读 `records/compile.md`，校验与审阅阶段读 `records/coverage.md`，复制 `record-source.md` 的规则只出现在 `build/review.md`。
          - name: 按组子目录交付
            body: |-
              至少配置一种 Agent 工具时，setup 或 update 交付全部 43 份分组 reference（含 `.xirang/references/debugging/diagnosis.md` 与 `.xirang/references/implementation/code-retirement.md`）。Propose 起草阶段的指导位于 `.xirang/references/propose/drafting.md`，四分区差量写作指导位于 `.xirang/references/artifacts/semantic-delta.md`；`.xirang/references/` 顶层不再生成 `xirang-*.md` 受管文件。Windows 与 POSIX 上得到相同的组目录与文件名，生成正文中的引用均为 POSIX 记法。

              `xirang setup --tools none` 只交付 15 份公共参考（含默认结构分解指导），不交付 Propose 等阶段专属参考，不安装任何工具 skill。无工具工作区的 update 不扩展交付范围。
          - name: 旧平铺文件清理
            body: 已有项目含带托管标记的 `.xirang/references/xirang-artifact-tasks.md`、无托管标记但内容与已登记已知版本一致的 `.xirang/references/xirang-model-context.md`、用户已修改且无托管标记的 `.xirang/references/xirang-test-quality.md`，以及用户文件 `.xirang/references/c4.md`：update 删除前两个，保留后两个。
          - name: 空路径的责任取决于契约
            body: 两例均为调用方收到空路径：生产方承诺永不返回空值时应修生产方；空值合法且调用方负责处理时应修调用方。各自用实际路径验证原故障与应保持的相邻行为，不能以复述根因或一律修改上游替代。
          - name: 意外故障与偶发绿灯
            body: |-
              新功能预期的 TDD 红灯不导致加载诊断 reference；随后发生独立的意外失败则读取。同一偶发故障重跑成功但没有修复证据时报告本次未复现，不报告问题已修复。

              在先退役、后来出现独立意外故障的场景，Apply 对照现状与目标后只读取退役指引；计划内红灯不触发诊断，观察到意外故障后才读取诊断。当前条件不满足却读取（包括提前读取），或条件满足而漏读，均不通过。
          - name: 同一解析器仍承担有效职责
            body: 旧解析器不再负责新格式、但目标仍承诺读取用户已有的旧格式文件：只移除重复的新格式解析逻辑，保留旧格式读取能力。
          - name: 取消 v1 支持而不处置已有文件
            body: 目标明确取消打开 v1 项目、未授权处置已有数据：删除专用 v1 读取器及 fallback，用户磁盘上的 `.v1` 文件保持原样。若受审提交仍能经旧 fallback 打开 v1，且升级时误删 `.v1` 文件，Reviewer 分别就残留路径和未授权删除报告提交证据；不代为修复。
          - name: 已发布接口在仓库内没有调用方
            body: 已发布接口没有仓库内调用者，Change 又未授权破坏兼容：说明影响交用户决定，不据此删除；已有明确的不兼容变更授权则按授权范围执行，不重新请求同一授权。
  element:relationships:
    declaration:
      identity: relationships
      kind: element
      parent: semantic-model
      title: Relationships
      definition: Relationships 是 Elements 之间显式的、类型化的语义联系。每个 Relationship 连接 source Element 与 target Element，并使用由 Metamodel 声明的 Relationship Kind，表达 Elements 之间的协作、依赖或约束；它补充 Hierarchical Elements 无法表达的联系。
    sections:
      - name: 表达跨层级语义联系
        body: |-
          Relationship SHALL 以 source Element identity、Relationship Kind identity 与 target Element identity 表达层级结构无法表达的协作、依赖或约束。

          - **建立语义联系**
            - 两个 Elements 存在需要显式表达的协作关系
            - 模型以 Metamodel 已声明的 Relationship Kind 连接二者
        acceptanceCases: []
      - name: 以全部内容确定 identity
        body: |-
          Relationship identity SHALL 由有方向的 source、kind 与 target 三元组完整确定，并且 Relationship SHALL NOT 包含其他字段或 MODIFIED 状态。

          - **改变关系端点**
            - source、kind 或 target 任一项变化
            - 该变化表示移除旧 Relationship 并新增不同 Relationship
        acceptanceCases: []
      - name: 保持容器无语义
        body: |-
          Relationship 容器 SHALL 仅包含 `relationships` 列表，条目 SHALL 仅含 `source`、`kind` 与 `target`；文件名、路径和分组方式 SHALL NOT 参与 identity 或语义。

          - **按不同 Kind 重新分组**
            - 相同 Relationship entries 被移动到不同容器文件
            - 模型比较不报告语义差异
        acceptanceCases: []
      - name: 保持关系词汇精确
        body: |-
          Relationship SHALL 使用 Metamodel 声明的 Relationship Kind；containment 派生语义（`belongs_to`、`refines`、`abstracts`）SHALL NOT 作为持久化 relationship edges。

          - **持久化 containment 关系被拒绝**
            - 模型显式声明 `belongs_to`、`refines` 或 `abstracts` edge
            - validation SHALL 返回重复语义 ERROR
        acceptanceCases: []
      - name: 校验关系端点
        body: |-
          Relationship endpoints SHALL 引用可解析 Elements，并遵守 Metamodel 可选 `sourceKinds` 与 `targetKinds`；未声明 endpoint constraint 时默认开放。

          - **Endpoint 约束违规**
            - relationship endpoint kind 不满足显式 Metamodel constraint
            - validation SHALL 返回包含 relation 与 endpoint kinds 的 ERROR
        acceptanceCases: []
  element:review:
    declaration:
      identity: review
      kind: element
      parent: quality
      title: Review
      definition: Review 是 Quality 中由 clean-context Reviewer 独立评估实现正确性的活动，独立承载基于证据的结论与修正意见。每条 Review opinion 绑定一个已提交的 Git commit；Review 不修改项目、不管理代码恢复，也不替主 Agent 决定优化价值或最终验证范围。
    sections:
      - name: 在每次 Apply 修改后执行
        body: 普通 Apply 完成所有目标与 Required Corrections 后 SHALL 在 Opt 前执行 `full-change` Review；被审查实现 SHALL 先提交为 Git commit 且本次所需测试已由主 Agent 运行通过。在此之前，主 Agent 可对一组已完成目标发起可选的 `partial` 提前审查；partial 意见只作提示，不替代本 Section 规定的任何 Review。Review 不通过时，主 Agent SHALL 处理修正、形成新的修正 commit 并重新执行完整 Change Review，直到通过。Opt 后累计保留且尚未审查的变更 SHALL 在 Seal 前通过 full-change 或 incremental Review，主 Agent 按累计影响选择范围，可累计多批后审查或提前审查，不能以低风险免审；完整 Review 漏掉的既有 Change 缺陷经修复后 SHALL 执行针对缺陷及其影响的 `supplemental` Review。
        acceptanceCases: []
      - name: 在 Clean Context 中独立评估
        body: |-
          Review SHALL 由 Reviewer 在不受 Apply 上下文影响的 clean context 中执行。

          - **Review 开始**

            - 当前状态可供评估
            - Reviewer 使用隔离上下文

          Review SHALL 独立判断当前受审状态。判断同一承诺是否再次失守时，以有关提交和当时契约为据，不将后来引入的回归误报为前轮遗漏。
        acceptanceCases: []
      - name: 读取完整评估依据
        body: |-
          Review SHALL 读取 Semantic Model、Change、当前项目状态与项目证据。

          - **Reviewer 形成判断**

            - Review 获取输入
            - 四类依据共同支持结论
        acceptanceCases: []
      - name: 评估目标实现质量
        body: |-
          Review SHALL 在受托质量维度内评估完整性、正确性、一致性、项目约束和必要清理。`full-change` 覆盖完整累计 Change；`incremental` 覆盖受托的累计 Opt 改动与受影响行为；`supplemental` 覆盖原有 Change 缺陷的修复与影响；`partial` 覆盖主 Agent 指定的一组目标及其影响的行为。按维度分工时，每位 `full-change` Reviewer 在自己的维度内仍审查完整 Change；委派覆盖不到完整 Change 时交回主 Agent 重新委派，不产生 FAIL opinion。主 Agent收齐维度结论后合并为一条意见，失败或未解决的必需维度不得合并为 PASS。

          Review SHALL 按 Apply 与 Reviewer 共用的保证检查标准，审查受托范围内的全部保证；发现某一情况失守，不结束对该保证或其他保证的检查，并按失守机制完整报告该机制在保证覆盖范围内影响的情况；所有失守或缺少证据的情况都须报告。

          Review SHALL 在受托范围核实补丁是否只是掩盖失守；单次未复现不是修复证据。移除行为或替换已有实现时，独立检查旧职责是否仍被实现及用户数据的处置是否超出授权，即使专用旧入口没有进入 diff。
        acceptanceCases: []
      - name: 先证据后结论
        body: |-
          Review SHALL 只以当前项目状态中独立获得的充分证据判定通过。

          - **只有完成声明**

            - 当前状态缺少覆盖目标行为的证据
            - Review 不推测通过
        acceptanceCases: []
      - name: 输出 Required Corrections 或证据缺口
        body: |-
          证据缺失、证据矛盾或实现不符合目标时，Review SHALL 输出 Required Corrections 或明确证据缺口。

          - **发现阻塞问题**

            - 当前实现未满足门禁
            - 问题返回 Apply

          每个问题 SHALL 标明所违反的保证，并报告有证据的原因；未确定根因不妨碍报告已证实的故障。

          Contract 或 design 决定的措辞存在多种合理读法时，Review SHALL 按明确承诺的读法判定，并把较宽读法作为范围问题与阻塞问题分开报告；保证的覆盖范围无边界时，同样作为范围问题报告并按有界读法判定。范围问题本身不构成 Required Correction，由主 Agent 交用户裁定。
        acceptanceCases: []
      - name: 通过状态具备 Checkpoint 资格
        body: 基线 Review 通过后，项目状态 SHALL 具备 baseline checkpoint 资格。优化中的 Review 通过仅满足其实际范围内的独立验证要求，最终 successful checkpoint 仍以主 Agent 确定的全部验证通过且证据当前为条件。
        acceptanceCases: []
      - name: 结论绑定被评估状态
        body: Review opinion SHALL 关联实际审查 checkout 的 HEAD Git commit、`reviewKind`、`result`、`summary` 与 `findings`。Reviewer 从不可变 `baseCommit` 与 HEAD 的提交树差异定位累计 Change，审查期间只以已提交 HEAD 内容作为实现证据；未提交内容不属于该意见。HEAD 在审查期间变化时停止并报告主 Agent，不返回意见；后续实现改变不得重绑旧意见。`partial` 审查可在固定于本 Change 分支某一提交上的独立检出中进行，其意见不写入 Quality，也不满足任何门禁。只有通过的 `full-change` Review 才允许进入 Opt 或满足 Seal 的完整审查门禁。
        acceptanceCases: []
      - name: 修改后重新 Review
        body: |-
          失败的 full-change Review 修正 SHALL 形成不同 Git commit 并重新完整 Review。Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

          已确认的基线缺陷修复 SHALL 接受 supplemental Review；该意见只证明对应缺陷及其影响，不自动代替累计优化的 full-change/incremental Review。任何类别未解决的 FAIL 不能被其他类别意见掩盖，后续意见绑定真实受审 commit。
        acceptanceCases: []
  element:reviewer:
    declaration:
      identity: reviewer
      kind: element
      parent: internal-agents
      title: Reviewer
      definition: Reviewer 是从受托 checkout 的 HEAD 独立取得已提交证据、判断项目实现是否符合 Expected Semantic Model 的只读 Internal Agent，独立于实现者与主 Agent 的风险决策。它按 full-change、incremental、supplemental 或提前的 partial 委托评估实际相关工作并交付绑定所审查 commit 的 opinion、Required Corrections 或证据缺口；不修改项目或任务，也不决定优化价值与最终验证范围。
    sections:
      - name: 独立取得 Review 证据
        body: |-
          Reviewer SHALL 从主 Agent 提供的 `changeName`、绝对 `projectRoot`、`reviewKind` 与选定的质量维度独立取证；`partial` 委派还提供需审查的目标，`incremental` 指明本次选定的累计 Opt 工作，`supplemental` 指明所审修复对应的基线缺陷。`projectRoot` 指向实际被审查的 checkout：通常为 Change 隔离元数据记录的 checkout，`partial` 时也可以是固定在本 Change 分支某一提交上的独立检出。`changeDir` 从该目录与 `changeName` 得出。Reviewer 从该 checkout 的 HEAD 读取审查 commit，从 Change 的隔离元数据读取 `baseCommit`，以 `git diff <baseCommit> HEAD --name-only` 定位累计 Change，以 HEAD 的已提交内容及必要的 Semantic Model、Change 与项目证据判断，不以未提交工作区内容或实现对话替代证据。Reviewer SHALL 根据累计差异、相关 Semantic Model 关系、仓库搜索和 Section 关键词主动识别并读取相关实现与测试文件，包括未修改文件；每个判定相关的文件均在判断前读取。

          Reviewer SHALL 在返回前核对 HEAD 是否仍为开始时取得的 commit。输入、Git 基线或委派无效，或者审查期间 HEAD 变化时，停止并向主 Agent 报告原因，不生成 opinion；有效审查的结论仅适用于实际审查的 commit 和受托工作。

          Reviewer SHALL 独立核实当前契约覆盖的连续行为，对结论所依据的受审状态负责，不用历史意见替代当前证据。

          Reviewer SHALL 在诊断失败或检查修复是否只掩盖症状时读取 `.xirang/references/debugging/diagnosis.md`，即使测试已变绿；同一机制的受影响案例仍须独立核查并报告。核对 Change 与 Expected Semantic Model 后，若 Change 或提交的实现移除行为或替换已有代码路径，读取 `.xirang/references/implementation/code-retirement.md`。即使提交没有触及目标应退役的旧实现，或替换后对外行为不变，也适用。可达性和剩余职责是核查结果而非读取条件。Reviewer 独立核查旧职责是否退役、数据处置是否越权；只报告证据，不修改实现。
        acceptanceCases: []
      - name: 交付结构化 Review 结论
        body: |-
          Reviewer SHALL 向主 Agent 交付包含 `reviewKind`、所审查 HEAD 的 `commit`、`result`、自然语言 `summary` 与 `findings` 的 Review opinion。`full-change` 在受托质量维度内审查完整累计 Change；`incremental` 审查主 Agent 指定的累计 Opt 改动及受影响行为；`supplemental` 审查完整 Change Review 漏掉的原有 Change 缺陷修复及影响；`partial` 审查指定目标及其影响的行为，意见只作提示。多个质量维度由主 Agent 汇总为一条意见；Reviewer 不把自身或 Opt 的测试结果当作其他维度已审查的证明。阻塞问题和证据缺口交由主 Agent 处理。

          Reviewer SHALL 对意见的证据范围负责：审完受托范围内的全部保证，按失守机制报告所有失守或缺少证据的情况，写明每个机制确认失守、检查后成立与未能检查的部分；每个问题标明所违反的保证，说明预期、实际结果与可证明的原因，同一保证此前失守过时予以注明；根因未定时明确区分已证实的故障和待验证的假设。措辞存在多种合理读法或保证的覆盖范围无边界时，以范围问题单独报告，交主 Agent 转用户裁定，不计为失守。证据类问题写明当前实现产生的结果、能穿过现有验证的合理回归及现有证据覆盖到哪一步。
        acceptanceCases: []
      - name: 保持只读且不修改项目与任务
        body: Reviewer SHALL 只读审查，不修改项目、Change 制品、`tasks.md`、Quality JSON、Checkpoint 或 Git history，也不创建或恢复代码状态。可用工具不限制上述职责；发现问题只返回评估结果，后续修正与任务状态由主 Agent 负责。
        acceptanceCases: []
  element:semantic-delta:
    declaration:
      identity: semantic-delta
      kind: element
      parent: change
      title: Semantic Delta
      definition: Semantic Delta 是 Change 的规范性组成，由一组相对于当前 Semantic Model 声明的 Semantic Delta Entries 构成。它与当前 Semantic Model 共同唯一确定 Expected Semantic Model；持久化于 `.xirang/changes/<change>/` 的四分区，其修改语为 ADDED、MODIFIED 与 REMOVED。
    sections:
      - name: 唯一确定目标模型
        body: |-
          Semantic Delta SHALL 由一组 Semantic Delta Entries 构成，并与当前 Semantic Model 共同唯一确定 Expected Semantic Model。

          - **应用完整 Delta**
            - 同一 Change 的全部 Entries 一并应用
            - 结果是唯一的 Expected Semantic Model
        acceptanceCases: []
      - name: 与 Model 同构存储
        body: |-
          Semantic Delta SHALL 持久化于 `.xirang/changes/<change>/` 的四个模型分区，并在 Model 单元字段基础上为每个 Entry 携带 operation。

          - **加载 Change Delta**
            - CLI 读取一个活动 Change
            - CLI 从四分区联合加载全部 Entries 而不从 Plan 推断缺失语义

          - **创建结构 delta**
            - change 修改 Metamodel、elements、containment 或 semantic relationships
            - SHALL 在 `.xirang/changes/<name>/` 对应分区（`metamodel/`、`elements/` Declaration Entry、`relationships/`）写入 delta 单元
            - 使用与 Model 同构的单元记法并携带 operation 字段

          - **结构模块与 Contract 同属一个 delta**
            - change 同时修改结构与 Element Contracts
            - Metamodel、Element Declaration 与 Relationship operations SHALL 写入对应分区单元
            - Section operations SHALL 写入对应 change-local `elements/` 单元正文
            - 系统 SHALL 共同 materialize 一个 Target Semantic Model
        acceptanceCases: []
      - name: 不污染目标状态
        body: |-
          Delta operation 与变更历史 SHALL 只属于 Change，SHALL NOT 成为 Expected Semantic Model 或同步后 Semantic Model 的组成。

          - **同步 Delta**
            - Semantic Delta 成功应用到正式模型
            - 结果只保留目标语义内容而不保留修改语
        acceptanceCases: []
      - name: 使用统一修改语
        body: |-
          Semantic Delta 的修改语 SHALL 只有 ADDED、MODIFIED 与 REMOVED；ADDED 与 MODIFIED 携带对应实体的完整目标内容，REMOVED 只声明需要移除实体的 identity。

          - **修改现有实体**
            - 一个现有实体在目标状态中内容变化
            - MODIFIED Entry 直接声明其完整目标态而不叙述变化过程

          - **改变 kind 使用 MODIFIED Declaration**
            - element 的 kind、Definition、title 或 parent 在相同稳定 identity 下发生变化
            - delta SHALL 使用携带完整目标态的 `MODIFIED` Element Declaration
            - 该 Element 的稳定 identity SHALL 保持不变

          - **identity 变化使用 REMOVED + ADDED**
            - element 的稳定 identity 本身发生变化
            - delta SHALL 使用 `REMOVED` old element 与一个完整 `ADDED` new element
            - MUST NOT 使用 `MODIFIED` 改变 identity

          - **禁止 raw extend reconciliation**
            - skill 指导 delta authoring
            - MUST NOT 将 raw LikeC4 `extend` 描述为 canonical operation
            - SHALL 指引使用 identity-level 单元记法
        acceptanceCases: []
      - name: 在 Entry 粒度表达 operation
        body: |-
          Delta 中的 Metamodel、View 与 Element Declaration Entry SHALL 在 frontmatter 携带 `operation`；Element Contract 的 Section Entries SHALL 通过 `## ADDED Sections`、`## MODIFIED Sections` 与 `## REMOVED Sections` 分节获得修改语；Relationship entries SHALL 各自携带 operation（仅 ADDED 或 REMOVED，endpoint/kind 变化以 REMOVED 旧 tuple 与 ADDED 新 tuple 表达）。

          - **仅修改 Element Contract**
            - Delta 只改变一个 Element 的 Sections
            - Element frontmatter 只用于定位且不声明 Declaration operation
        acceptanceCases: []
      - name: 支持 Element 单元内独立 Entries
        body: |-
          一个 Element Delta 单元 SHALL 能独立表达 Declaration Entry 与零到多个 Section Entries；仅修改 Declaration 时正文 SHALL 为空。

          - **同时修改声明和契约**
            - 一个 Element 的 parent 与多个 Sections 均需改变
            - 同一单元分别以 frontmatter operation 和 Sections 分节表达完整目标 Entries
        acceptanceCases: []
      - name: 禁止冲突操作
        body: |-
          同一 identity 在一个 Semantic Delta 中 SHALL NOT 出现冲突操作；`ADDED` identity 已存在、`MODIFIED`/`REMOVED` identity 不存在、声明 MODIFIED 无有效变化 SHALL 被验证拒绝。

          - **检测身份前置条件**
            - `ADDED` identity 已存在于当前模型，或 `MODIFIED`/`REMOVED` identity 不存在
            - validation SHALL 返回包含 operation、identity 与 source location 的 ERROR

          - **声明 MODIFIED 无有效变化**
            - `MODIFIED` payload 与当前模型聚合相同
            - validation SHALL 返回 operation reconciliation ERROR

          - **Operation identity precondition**
            - `ADDED` identity 已存在，或 `MODIFIED`/`REMOVED` identity 不存在
            - SHALL 返回包含 operation、identity 与 source location 的 ERROR

          - **Declared MODIFIED 无 effective change**
            - `MODIFIED` payload 与 Formal aggregate 相同
            - validation SHALL 返回 operation reconciliation ERROR

          - **同一 identity operation 冲突**
            - 同一 identity 出现多个不构成合法 structural replacement 的 operations
            - validation SHALL 返回 conflict ERROR
            - MUST NOT 依赖 source order 选择 operation
        acceptanceCases: []
      - name: 联合验证 Kind 目标
        body: |-
          Metamodel Entry 以 Element Kinds 与 Relationship Kinds 的稳定 identity 识别对象；Kind 变化 SHALL 与 Expected Semantic Model 中的 Element Declarations 与 Relationships 联合理解。

          - **修改 Kind 约束**
            - delta `MODIFIED` element kind 或 relationship kind
            - payload SHALL 包含该 identity 的完整目标 constraints
            - Expected Model 中全部 elements 与 relationships SHALL 重新验证
        acceptanceCases: []
  element:semantic-model:
    declaration:
      identity: semantic-model
      kind: element
      parent: semantic-objects
      title: Semantic Model
      definition: Semantic Model 是项目用户意图的完整结构化规范表达，独立建模以统一声明项目是什么并为 Agent 导航、验证和演进提供依据。它包含 Metamodel、Hierarchical Elements、Relationships 与 Views，不包含单次演进的 Semantic Delta、Change Plan 或落实这些意图的 Realization 过程。
    sections:
      - name: 完整表达项目语义
        body: |-
          Semantic Model SHALL 在可扩展 Metamodel 约束下，以任意深度的 Hierarchical Elements、显式 Relationships 与 Views 完整表达项目用户意图。

          - **Agent 理解项目**

            - Agent 导航或验证项目
            - Agent 可从模型获得所需层级、契约和关系而无需猜测
        acceptanceCases: []
      - name: 使用稳定 identity
        body: |-
          Semantic Model SHALL 只以稳定 identity 引用语义对象，且文件路径、目录结构与语法位置 SHALL NOT 构成 identity 或层级语义。

          - **移动存储单元**

            - 一个语义实体的文件被移动但 identity 与内容不变
            - 模型语义保持不变
        acceptanceCases: []
      - name: 完整四分区持久化
        body: |-
          Semantic Model SHALL 完整持久化于 `.xirang/model/` 的 `metamodel`、`elements`、`relationships` 与 `views` 四个分区。

          - **加载正式模型**

            - CLI 读取 `.xirang/model/`
            - CLI 联合四个分区构建完整模型
        acceptanceCases: []
      - name: 使用 Element 存储单元
        body: |-
          `elements` 中每个 Markdown 单元 SHALL 表达一个 Element Declaration 及其至多一个 Element Contract。

          - **加载 Element 单元**

            - CLI 读取 `elements` 分区中的 Markdown 单元
            - 它联合 frontmatter Declaration 与正文 Contract 构建一个 Element
        acceptanceCases: []
      - name: 使用 Metamodel 存储单元
        body: |-
          `metamodel` 中每个 Markdown 单元 SHALL 表达一个 Element Kind 或 Relationship Kind。

          - **加载 Kind 单元**

            - CLI 读取 `metamodel` 分区中的 Markdown 单元
            - 它依据 entity 加载一个 Kind
        acceptanceCases: []
      - name: 使用 Authored View 存储单元
        body: |-
          `views` 中每个 Markdown 单元 SHALL 表达一个 Authored View。

          - **加载 View 单元**

            - CLI 读取 `views` 分区中的 Markdown 单元
            - 它依据 frontmatter 加载一个 Authored View
        acceptanceCases: []
      - name: 使用 Relationship 列表容器
        body: |-
          `relationships` 文件 SHALL 仅作为任意多条 Relationship 的结构化列表容器。

          - **重组 Relationship 文件**

            - Relationship entries 在容器文件之间重新分组但三元组集合不变
            - 模型语义保持不变
        acceptanceCases: []
      - name: 自声明实体类型
        body: |-
          除 Relationship 容器文件外，每个 Markdown 单元 SHALL 在 frontmatter 以 `entity` 声明自身类型；分区 SHALL NOT 决定 entity type，错置单元 SHALL 按自声明解析并产生 `ENTITY_PARTITION_MISMATCH` WARNING。

          - **Element 单元位于错误分区**

            - 一个自声明 `element-declaration` 的单元出现在非 `elements` 分区
            - 加载器按 Element 解析、报告 warning，且不因该 warning 判定模型无效
        acceptanceCases: []
      - name: 约束 Identity 语法
        body: |-
          持久 identity SHALL 匹配 `[A-Za-z0-9._-]+`，SHALL NOT 包含路径分隔符或文件系统保留字符。

          - **Identity 含路径分隔符**

            - 一个模型实体声明不合法 identity
            - CLI 拒绝该模型
        acceptanceCases: []
      - name: 保持 Kind Identity 全局唯一
        body: |-
          Element Kind 与 Relationship Kind identities 在 Metamodel 内 SHALL 全局唯一。

          - **两类 Kind 使用相同 Identity**

            - Metamodel 声明重复 Kind identity
            - CLI 拒绝该模型
        acceptanceCases: []
      - name: 不以 LikeC4 持久化语义
        body: |-
          LikeC4 SHALL NOT 参与 Semantic Model 的规范持久化。

          - **保存正式模型**

            - 系统写入 `.xirang/model/`
            - 只写入四分区源而不写入 `.c4`
        acceptanceCases: []
      - name: 整体生成 LikeC4 缓存
        body: |-
          `.c4` SHALL 由完整 Semantic Model 整体生成到 `.xirang/.cache-likec4/`。

          - **生成可视化源**

            - CLI 为模型生成 LikeC4 表示
            - 产物只写入缓存
        acceptanceCases: []
      - name: 不回写生成期结构
        body: |-
          生成期局部名与嵌套结构 SHALL NOT 回写 Semantic Model。

          - **LikeC4 派生局部名**

            - 生成器为当前输出分配局部名
            - 该名称不成为持久 identity
        acceptanceCases: []
      - name: 只以 Identity 建立引用
        body: |-
          `parent`、Relationship endpoints、Kind 的 `parents`、`children`、`sourceKinds`、`targetKinds` 以及 View 的 `of`、`include`、`exclude` SHALL 只引用对应语义对象的 identity。

          - **被引用单元改名**

            - 一个存储文件改名但其中实体 identity 不变
            - 全部语义引用仍解析到同一实体
        acceptanceCases: []
      - name: 建立 Identity Source Index
        body: |-
          加载器 SHALL 以 entity type 与 identity 共同建立 `(entity type, identity) → source module` 索引；同一 identity 在不同实体类型下 SHALL 分别定位到各自的存储单元。

          - **定位语义实体来源**

            - CLI 需要读取或重写一个实体
            - 它 SHALL 按该实体的 entity type 与 identity 通过索引定位对应存储单元

          - **跨类型同名单元各自定位**

            - 模型同时包含同名 element 与 element-kind
            - CLI 通过索引定位其中任一实体
            - SHALL 定位到该实体所属类型的存储单元
            - MUST NOT 定位到另一类型实体的存储单元
        acceptanceCases: []
      - name: 保持文件组织非规范
        body: |-
          目录内文件名与位置 SHALL 只作为组织约定；默认可使用 `elements/<identity>.md`、`metamodel/<kind identity>.md`、`views/<view identity>.md` 并按 Relationship Kind 分组容器，但偏离默认 SHALL NOT 改变模型语义。

          - **使用非默认文件名**

            - 有效单元使用不同文件名
            - 加载与模型比较依据 entity 和 identity 正常处理该单元
        acceptanceCases: []
      - name: 保持 Section Name 唯一
        body: |-
          同一 Element Contract 内的 Section names SHALL 唯一。

          - **Contract 包含重名 Sections**

            - Validator 发现同一 Element Contract 中两个 Sections 使用相同 name
            - Validator 返回 `DUPLICATE_SECTION_NAME` ERROR
        acceptanceCases: []
      - name: 保持 Acceptance Case Name 唯一
        body: |-
          同一 Section 内的 Acceptance Case names SHALL 唯一。

          - **Section 包含重名 Acceptance Cases**

            - Validator 发现同一 Section 中两个 Acceptance Cases 使用相同 name
            - Validator 返回 `DUPLICATE_ACCEPTANCE_CASE_NAME` ERROR
        acceptanceCases: []
      - name: 验证 Element Kind 引用
        body: |-
          每个 Element Declaration 的 `kind` SHALL 引用已声明的 Element Kind。

          - **Element 使用未声明 Kind**

            - Validator 无法在 Metamodel 中解析 Element 的 kind
            - Validator 返回 `UNDECLARED_ELEMENT_KIND` ERROR
        acceptanceCases: []
      - name: 验证 Relationship Kind 引用
        body: |-
          每个 Relationship 的 `kind` SHALL 引用已声明的 Relationship Kind。

          - **Relationship 使用未声明 Kind**

            - Validator 无法在 Metamodel 中解析 Relationship 的 kind
            - Validator 返回 `UNDECLARED_RELATIONSHIP_KIND` ERROR
        acceptanceCases: []
      - name: 验证 Kind Constraint 引用
        body: |-
          Element Kind 的 `parents`、`children` 与 Relationship Kind 的 `sourceKinds`、`targetKinds` SHALL 只引用已声明的 Element Kinds；该引用闭包 SHALL NOT 要求 `parents` 与 `children` 机械对称。

          - **Constraint 引用未声明 Kind**

            - Validator 在任一 Kind constraint 字段发现无法解析的 identity
            - Validator 返回 `UNRESOLVED_KIND_REFERENCE` ERROR
        acceptanceCases: []
      - name: 验证 Authored View 引用
        body: |-
          Authored View 的 `of`、list-form `include` 与 `exclude` SHALL 只引用已声明的 Elements；`include: '*'` SHALL 不要求逐项引用检查。

          - **View 引用未声明 Element**

            - Validator 无法解析 `of`、list-form `include` 或 `exclude` 中的 Element identity
            - Validator 返回 `UNRESOLVED_VIEW_REFERENCE` ERROR
        acceptanceCases: []
      - name: 保持 Identity 命名空间独立
        body: |-
          Semantic Model SHALL 将 identity 唯一性约束在各自的实体类型命名空间内：Element identity、Metamodel Kind identity（Element Kind 与 Relationship Kind 共用）与 Authored View identity SHALL 各自独立；不同命名空间使用相同 identity SHALL 合法，MUST NOT 被报告为冲突，且引用 SHALL 按字段的实体类型解析。

          - **Element 与 Element Kind 跨类型同名**

            - 模型同时包含 element-declaration `implementation` 与 element-kind `implementation`
            - CLI 加载该模型
            - 两个实体 SHALL 各自独立存在且 MUST NOT 产生冲突诊断
            - Element 的 `kind` 引用 SHALL 解析到 element-kind，引用 MUST NOT 因同名而解析到另一类型的实体
        acceptanceCases: []
  element:semantic-model-build:
    declaration:
      identity: semantic-model-build
      kind: element
      parent: realization-process
      title: Semantic Model Build
      definition: Semantic Model Build 是 Realization 推进过程中构建或重建 Semantic Model 的过程。它在用户授权的探索范围与声明的权威依据下，由 Agent 编写完整的 Candidate Semantic Model，由 CLI 做只读确定性校验并给出 review digest，用户确认后由 CLI 原子提升为 Semantic Model 并保留必要 history；本过程不通过 Semantic Delta 演进模型，也不落实单次 Change 的项目改动。
    sections:
      - name: 遵守用户授权范围与依据
        body: |-
          Semantic Model Build SHALL 在用户授权的探索范围与声明的权威依据下推进。

          - **开始模型构建**

            - 用户明确范围与权威来源
            - Agent 只在授权边界内编译目标语义
        acceptanceCases: []
      - name: 选择探索范围与 Candidate 起点
        body: |-
          Build 启动时 SHALL 让用户选择探索范围（whole project、code and tests、documentation and current Xirang 或 custom paths and rules），并在当前 formal model 存在时显式选择 Candidate 起点（基于当前模型构建、重新构建或使用指定内容作为起点）。

          - **用户选择探索范围**

            - Build 在无 active Candidate 时启动
            - 用户声明的 source-of-truth 约束被记录在 `build.md`
            - 不静默将代码、测试、文档、配置、Git history 或当前 Xirang 指定为 source of truth

          - **用户选择基于当前模型构建**

            - 用户选择“基于当前 Xirang 构建”
            - Candidate 从当前 formal source 初始化，且 digest-confirmed promotion 前当前 formal source 保持不变

          - **用户选择重新构建**

            - 用户选择“重新构建 Xirang”
            - 初始化 clean Candidate skeleton，当前 formal source MAY 作为选定证据但不被复制到 Candidate

          - **用户指定构建起点**

            - 用户选择"使用指定内容作为起点"
            - Candidate 仅从用户批准的路径初始化
            - SHALL NOT 推断额外的 baseline 路径
        acceptanceCases: []
      - name: 产出完整 Candidate
        body: |-
          Semantic Model Build SHALL 产出一个完整四分区 Candidate Semantic Model。

          - **Candidate 可供审查**

            - 模型编写完成
            - Candidate 联合包含 Metamodel、Elements、Relationships 与 Views

          - **Candidate 按四分区编写**

            - Agent 已解决所需的 semantic decisions
            - SHALL 编写 `.xirang/candidate/{metamodel,elements,relationships,views}/`，使其共同组成一个 Candidate
            - 每个 `elements/<identity>.md` 单元 SHALL 同时承载一个 Element Declaration 与至多一个 Element Contract（正文为 `## Specification`）
            - SHALL NOT 创建 `candidate/architecture`、`candidate/contracts` 或其他平行 Contract store

          - **Required element 需要 contract**

            - Agent 编写 `contract: required` 的 element kind
            - 每个 required element SHALL 在其自身 `elements/` 单元正文中携带 Contract（至少一个 Section）
            - Agent SHALL 将缺失 Contract 视为 decision gap，不得创建 catch-all owner 或独立 Spec 单元
        acceptanceCases: []
      - name: 不通过 Change 构建模型
        body: |-
          Semantic Model Build SHALL NOT 通过 Change 或 Semantic Delta 构建或重建 Semantic Model。

          - **执行 Project Build**

            - 目标是整体构建模型
            - Agent 使用 Candidate 而不创建模型 Change
        acceptanceCases: []
      - name: 只读校验 Candidate
        body: |-
          CLI SHALL 对 Candidate 执行只读确定性校验。

          - **Candidate 存在错误**

            - 校验发现无效语义或记法
            - CLI 返回 diagnostics 且不修改 Candidate
        acceptanceCases: []
      - name: 返回 Review Digest
        body: |-
          CLI SHALL 为有效 Candidate 返回绑定该精确版本的 review digest。

          - **Candidate 校验通过**

            - Candidate 没有验证错误
            - CLI 返回可供确认的 digest
        acceptanceCases: []
      - name: 由用户确认精确版本
        body: |-
          Promotion SHALL 仅接受用户确认的 Candidate 精确版本。

          - **Candidate 在确认后改变**

            - 当前内容与用户确认的 digest 不一致
            - CLI 拒绝 promotion
        acceptanceCases: []
      - name: 原子提升并保留 History
        body: |-
          用户确认后，CLI SHALL 将 Candidate 原子提升为 Semantic Model 并保留必要 history。

          - **Promotion 成功**

            - 当前 Candidate 匹配已确认 digest
            - 正式模型整体进入新状态且历史保留
        acceptanceCases: []
      - name: 整体替换正式模型
        body: |-
          Promotion SHALL 以 Candidate 的四个分区整体替换 `.xirang/model/`；Candidate 中不存在的正式模型单元 SHALL NOT 被保留。

          - **Candidate 删除旧单元**

            - 已确认 Candidate 不包含旧模型中的实体
            - promotion 后该实体不再属于正式模型
        acceptanceCases: []
      - name: 隔离临时构建依据
        body: |-
          `build.md` 等临时 scaffolding SHALL NOT 成为提升后 Semantic Model 的组成。 已确认设计来源快照同样 SHALL 只进入 Build history，不提升为正式模型分区。

          - **提升 Candidate**

            - promotion 成功
            - `.xirang/model/` 仅包含四个规范分区
        acceptanceCases: []
      - name: 先初始化再记录构建依据
        body: |-
          Semantic Model Build SHALL 在确定 Candidate baseline 并执行 `candidate init` 后，才将授权范围、权威顺序和当前要求写入 `.xirang/candidate/build.md`。 独立的 CLI-managed 已确认设计记录 MAY 在 Candidate 初始化前建立，但不得提前写入尚不存在的 Candidate build.md；它不能绕过后续范围、依据与精确版本确认。

          - **开始新的 Build**

            - 用户已选择 Candidate baseline
            - Agent 先初始化 Candidate workspace，再写入 build.md
        acceptanceCases: []
      - name: 显式处理 Active Candidate
        body: |-
          进入 Build 时已存在 active Candidate，Semantic Model Build SHALL 向用户呈现其 baseline、inventory 与 status，并要求用户明确选择继续或授权丢弃后重新初始化。

          - **检测到 Active Candidate**

            - Candidate status 报告 active
            - Build 不静默继续或替换该 Candidate
        acceptanceCases: []
      - name: 在编写前通过 Modeling Decision Gate
        body: |-
          Semantic Model Build SHALL 在探索授权证据后、首次编写 Candidate 前解决所有会改变目标模型的未决选择，并按权威冲突、Element identity 与边界、hierarchy、Metamodel、Contracts、Relationships、Authored Views 的依赖顺序推进。

          - **多个目标模型符合现有依据**

            - 一个未决选择会改变稳定 identity、层级、契约、Kind、Relationship 或 View
            - Agent 提供受限选项并一次请求一个用户裁决
        acceptanceCases: []
      - name: 仅记录例外 Provenance
        body: |-
          `build.md` SHALL 仅在全局权威顺序之外记录用户裁决、权威冲突解决、非显然证据选择和明确排除的实现事实，并 SHALL 标识决策、依据及影响范围。

          - **语义直接来自全局权威**

            - 目标语义可从已记录权威唯一确定
            - Build 不为该语义重复创建逐条来源记录
        acceptanceCases: []
      - name: 按 BFS 语义层编写 Candidate
        body: |-
          Semantic Model Build SHALL 依次编写 Metamodel、Element Declarations 与 hierarchy、Element Contracts、Relationships、Authored Views；每个 Declaration SHALL 在对应 Contract 之前完成完整 Definition，并在每层完成后执行针对该层的 Agent 检查。

          - **中间层尚不完整**

            - required Contracts 尚未在 Declaration 层之后写入
            - Build 不对故意不完整的中间状态要求完整 candidate validate
        acceptanceCases: []
      - name: 按独立演进边界编写 Sections
        body: |-
          Semantic Model Build SHALL 以规范承诺能否独立新增、修改或移除判断 Section 边界，SHALL NOT 按句子、分句、`SHALL` 数量或目标条数机械拆分。

          - **动作与结果不可分**

            - 条件、动作、结果与保证共同构成同一不可独立演进的承诺
            - Build 将它们保留在一个 Section 中
        acceptanceCases: []
      - name: 保留独立整体约束
        body: |-
          Element Contract 中只复述 Declaration Definition 或 sibling Sections 语义并集且不增加规范承诺的条目 SHALL NOT 成为 Section；独立的不变量、顺序、原子性、一致性或完成条件 SHALL 保留为 Section。

          - **父级定义跨子能力顺序**

            - 整体 Element 需要约束多个子行为的顺序
            - Build 保留该整体 Section
        acceptanceCases: []
      - name: 确定性校验后执行独立语义审查
        body: |-
          完整 Candidate 通过 `candidate validate` 后，Semantic Model Build SHALL 启动一个新的 read-only clean-context 通用 subagent，要求其自行读取 `candidate.yaml`、`build.md`、四分区、权威来源、必要证据与 validation 结果并审查授权完整性和语义正确性。

          - **Candidate 结构有效**

            - deterministic validation 没有 ERROR
            - Build 在向用户呈现 digest 前执行独立 semantic review

          - **可选 subagent 加速探索**

            - 并行探索有助于 Agent 理解用户批准的项目范围
            - Agent MAY 使用 task-specific prompts 调用 subagents
            - Candidate validation 与 promotion SHALL NOT 依赖 subagent availability 或固定 subagent role
        acceptanceCases: []
      - name: 只以阻塞语义问题拒绝审查
        body: |-
          Candidate semantic review SHALL 只以 `BLOCKER` 或 `HIGH` findings 判定 FAIL，SHALL NOT 将措辞偏好或非阻塞样式意见送入修正循环。

          - **Review 只有样式意见**

            - Subagent 未发现授权、完整性或语义正确性问题
            - Semantic review 返回 PASS
        acceptanceCases: []
      - name: Candidate 修改后重新审查
        body: |-
          任何 Candidate 修改 SHALL 使先前 semantic review 结论失效；Build SHALL 重新运行 deterministic validation，并启动另一个新的 clean-context subagent。

          - **修正 Review Finding**

            - Agent 修改 Candidate source
            - Build 不恢复或复用原 subagent 上下文
        acceptanceCases: []
      - name: 缺少 Clean Context 时 Fail Closed
        body: |-
          当前工具无法提供 clean-context subagent 时，Semantic Model Build SHALL 暂停并报告缺失能力，SHALL NOT 退化为 authoring Agent 自审。

          - **工具不支持隔离委托**

            - Build 到达 semantic review gate
            - Build 不向用户声明 Candidate 已通过完整审查
        acceptanceCases: []
      - name: Promotion 后验证 Build 后置条件
        body: |-
          Promotion 成功后，Semantic Model Build SHALL 依次确认 Candidate inactive、`.xirang/model/` 四个分区均为真实目录且 `arch validate --json` success，才报告 Build 完成。

          - **Post-promotion Validation 有 Warning**

            - Formal validation success 且包含 warnings
            - Build 报告 warnings 但仍可完成
        acceptanceCases: []
      - name: 后置条件失败时不自动重试
        body: |-
          任一 promotion 后置条件失败时，Semantic Model Build SHALL 报告 promotion 是否成功、失败条件及当前 Formal/Candidate 状态，SHALL NOT 自动再次 promotion。

          - **Promotion 成功但 Candidate 仍 Active**

            - post-promotion status 不满足生命周期条件
            - Build 停止完成声明并报告异常
        acceptanceCases: []
      - name: 编写完整 Element Definition
        body: |-
          Semantic Model Build SHALL 结合 Element 的 parent、children 与 siblings 编写完整 Definition，使 Agent 可仅从 Declaration 与相邻层级上下文识别该 Element 的概念身份、独立理由和范围边界。

          - **Definition 只是标题换写**

            - Candidate Declaration 未完整表达 Element 的概念身份或边界
            - Build 在进入 Contract 层前修正该 Definition
        acceptanceCases: []
      - name: 独立审查 Definition 质量
        body: |-
          Candidate semantic review SHALL 检查每个 Definition 是否完整、是否混入 Contract 或实现语义，以及是否与 parent、children 或 siblings 重复、冲突或发生边界漂移。

          - **Clean-context Review 发现概念边界冲突**

            - 两个 Elements 的 Definitions 无法区分各自独立概念范围
            - review 返回阻塞 finding，Build 修正 Candidate 或返回 Modeling Decision Gate
        acceptanceCases: []
      - name: Element Kind 是语义标签不约束层级
        body: |-
          Semantic Model Build 编写 Element Declaration 时 SHALL 将 Element Kind 视为项目定义的语义标签，而非层级约束：优先选择最能准确表达该 Element 语义的最具体既有 Kind；当无合适 Kind 时，通过 Metamodel 新增或细化 Kind，而不是削弱 Element 的语义仅因能通过验证就使用泛化 Kind。任何 Kind 可出现在任意深度，父 Element 的 Kind 不限制子 Element 的 Kind。层级只表达抽象→细化。`parent` 字段必需，children 由 parents 推导获得。

          - **跨 kind 层级**

            - Agent 编写一个 element 其为任意 Kind
            - Build SHALL 接受该层级结构
            - SHALL NOT 因 kind 不匹配白名单而拒绝

          - **无合适 Kind 时通过 Metamodel 新增**

            - 项目当前没有 Kind 能准确表达 Element 的语义
            - Build SHALL 在 Metamodel 中新增或细化一个 Kind
            - SHALL NOT 使用一个虽然可验证但语义不匹配的泛化 Kind
        acceptanceCases: []
      - name: 从 legacy 文档恢复语义需 agent 选择归属
        body: |-
          Semantic Model Build 从 legacy 文档或正式模型恢复仍适用的行为时，SHALL 由 Agent 确定每段内容归属于哪个 Element、哪个层级、哪个 Contract Section。内容归属是语义选择，需要 model 理解能力，不得由文件名称、标题匹配或程序化映射自动决定。

          - **纯复制可直接做**

            - 恢复内容可直接复制且无需改写
            - Agent MAY 直接复制

          - **非复制改写必须通过 subagent**

            - 恢复内容需要改写或词汇迁移（如 `spec` → `contract`、`architecture-delta.c4` → 四分区 Semantic Delta、`.opsx` → `.xirang`）
            - Agent SHALL 通过 subagent 完成（有 subagent 时）
            - SHALL 使用初始阶段用户选择的模型

          - **已覆盖内容不重复添加**

            - Candidate 已有内容覆盖 legacy 文档的同义行为
            - Agent SHALL 跳过该内容

          - **退役行为不复活**

            - legacy 文档包含已明确排除的退役行为（如 architecture-delta.c4 持久化、Spec store/registry/frontmatter、`xirang change/spec/diff` 命令组、独立 `xirang sync` 或 `--no-sync`、impact-sweeper、operation label 接受）
            - Agent SHALL NOT 将该行为写入 Candidate
            - SHALL 在 `build.md` 中记录 covered、added 与 retired 的 sources
        acceptanceCases: []
      - name: 按项目配置形成 Candidate hierarchy
        body: |-
          Semantic Model Build SHALL 在 Modeling Decision Gate 与首次 Candidate hierarchy 写入前消费 normalized `decomposition`：完整读取解析路径指向的指导文件，并按其形成 Candidate hierarchy；文件缺失或不可读时 fail closed。CLI 解析是机械的名称到路径映射，SHALL NOT 解释方法论内容。拆分指导只决定 Element abstraction/refinement 使用的分解坐标系，SHALL NOT 覆盖用户授权、证据权威、Element Contract 或 Relationship 语义。

          - **读取解析后的指导文件**

            - 有效配置的 `decomposition` 解析出指导文件路径
            - Build 在结构决策前完整读取该文件并遵循其拆分指导
            - 对每个 sibling set 执行单维度、MECE 与 BFS 检查

          - **指导文件不可用时停止结构形成**

            - 解析路径的指导文件缺失或不可读
            - Build fail closed 并报告该解析路径
            - 不以任何默认方法继续写入 Candidate hierarchy

          - **独立语义审查检查拆分一致性**

            - Candidate 进入 clean-context semantic review
            - review 检查 hierarchy 是否一致应用已选择的拆分指导
            - 检查同一 sibling set 未混合不相容的职责、生命周期、部署或实现维度
        acceptanceCases: []
      - name: 复用确认记录形成 Candidate
        body: |-
          Semantic Model Build SHALL 使用统一中间设计记录格式及共享写作、确认权和覆盖规则，实例与 Change 记录隔离。用户确认即授权记录，只报告局部变更；记录容纳当前设计及显式决策状态，不将旧格式或 pending 当作确认。

          存在记录时重载、调和冲突，仅将已采纳且适用的规范内容编写为 Candidate；拆出条件、数值、例外、时序与原样正反例的原子细节，给出 Candidate 中的位置与摘录，经 xirang record coverage --candidate 记录。影响目标的 pending 问题先解决，不适用项说明理由；excluded 与 informative 保留必要依据，不强造义务。结构部分与 Candidate 逐字段比对。用户例子写为具体验收内容，不能泛化。

          无记录时 build.md 的授权范围须声明用户豁免或本次无 normative 内容，未声明阻塞 promotion readiness，不创建空记录。沿用 Candidate review、digest、promotion 与 history，不增加 Design Summary 门禁；覆盖记录后才复制记录来源。
        acceptanceCases: []
      - name: 复制记录来源后确认精确 Candidate
        body: |-
          Build SHALL 在覆盖结果经 CLI 记录后，将活动记录的精确字节复制为 active Candidate 的 `record-source.md`，不通过专门的 CLI 交接命令。无论首次复制或恢复已有 Candidate，复制前 SHALL 验证 Candidate 路径经过的目录真实存在且不是链接，目的文件缺失或为非链接的普通文件；不符即停止，既不改路径，也不写入链接目标。复制不直接写入已有目标文件；合法的 UTF-8 来源使用 CRLF 时也原样复制；再以 `xirang candidate validate` 校验覆盖结果与该快照及 Candidate 对应、结构逐字段一致，并对带来源的最终 Candidate 执行既有独立审查与用户 digest 确认。请求最终确认前及确认后、调用提升前，Build SHALL 以覆盖中的文件名将当前活动 Record 与来源快照逐字节比较；缺失、不可读或不一致 SHALL 阻止提升，按当前来源重新取得适用覆盖、复制、确定性校验、独立审查与确认。复制后活动记录再变化时 SHALL 重新检查覆盖并重新复制。用户或 Agent 对 Candidate 的修订均使之前的独立审查和摘要确认失效；无 Record 时也适用，用户编辑不替代确认。源或目标变化使受影响覆盖与确认失效。活动记录在复制时保留；仅当 Candidate 成功提升且活动记录与已提升快照字节一致时清理，否则保留，Build 在提升后报告实际结果。豁免或无记录时 SHALL 跳过覆盖与复制并在 promotion readiness 前核对已声明的记录决策，SHALL NOT 跳过确定性校验或独立语义审查本身。来源快照与覆盖结果 SHALL 进入 history 而不进入正式模型。

          - **确认最终带来源版本**

            - 覆盖已记录，活动记录被复制为来源快照
            - candidate validate 通过后以带来源的最终 Candidate digest 完成审查与确认

          - **复制后记录又被修订**

            - 用户在复制后修订活动记录
            - 重新检查覆盖并重新复制，旧 digest 与审查不再有效

          - **来源校验失败**

            - candidate validate 报告覆盖过期或结构不一致
            - 阻塞 promotion readiness，活动记录保持不变

          - **豁免时跳过复制但不跳过校验**

            - 来源已声明豁免或无记录
            - 跳过覆盖与复制并在 promotion readiness 前核对 `build.md` 上的记录决策
            - 确定性校验与独立语义审查仍照常执行
        acceptanceCases: []
  element:semantic-objects:
    declaration:
      identity: semantic-objects
      kind: perspective
      parent: project.root
      title: 语义对象
      definition: 语义对象是从项目规范语义构成角度组织 Semantic Model 与 Change 的 Perspective。它独立建模以将项目应该是什么及应该如何变化，与负责落实这些意图的 Realization 区分开；包含 Semantic Model 与 Change，不包含落实过程、参与者或交互界面。
    sections:
      - name: 语义对象维度组织
        body: |-
          semantic-objects SHALL 从语义角度组织 Semantic Model 与 Change：Semantic Model 表达项目当前状态下的结构化语义，Change 表达针对该模型的一次演进意图。两个维度在自身层级完整描述，跨维度语义覆盖是允许的。

          - **语义对象容纳模型与变更**

            - 浏览 semantic-objects 的 descendants
            - 同时呈现 Semantic Model 的组成（Metamodel、Hierarchical Elements、Relationships、Views）与 Change 的组成（Semantic Delta、Change Plan）

          - **维度独立演进**

            - Change 以 Semantic Delta 表达针对 Semantic Model 的演进意图
            - Semantic Model 与 Change 各自作为独立语义对象演进
            - 语义对象的组织不引入新的规范性语义
        acceptanceCases: []
  element:skill-generation:
    declaration:
      identity: skill-generation
      kind: capability-specification
      parent: agent-workbench-projection
      title: 公共与阶段 Skill 交付
      definition: 公共与阶段 Skill 交付是息壤工作指导面向用户 Agent 的投影契约。它独立承载 common 与六个阶段的入口、内容分工、配置和语义读取、按需指导、阶段行为及合法 frontmatter；共享生成与同步由工作面整体负责，内部角色和专项 reference 的完整内容由各自交付能力承担。
    sections:
      - name: Scope and Non-goals
        body: 公共与阶段 Skill 交付 SHALL 提供 common 及六个用户阶段的合法 skill 制品、入口和工作指导，组织公共依赖、阶段行为及按需协议。内部角色完整定义和专项 reference 内容由对应交付能力承担；共享同步与工具适配由工作面整体负责。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          Propose、Snack 及共享差量写作入口 SHALL 以 `semantic-delta` 标识完整 Semantic Delta，读取项目根 `.xirang/references/artifacts/semantic-delta.md`，并通过 `config project --artifact semantic-delta` 取得适用规则。制品依赖及完成状态使用同一身份。

          Skill 交付 SHALL 联合组织公共入口、阶段动作和按需指导，使独立入口获得所需依据并保留适用工作边界。

          #### 入口、公共内容与复用

          common SHALL 交付英文 Philosophy，表达结构化人类意图、统一 Semantic Model、Change 的目标状态及 Plan 的辅助角色、关键语义决策完整性和 Agent 依意图落实项目。该定义片段不承载真实编译器管线、语法细则或阶段执行步骤，不受制品 proseLanguage 覆盖。

          用户只加载 common 并表达阶段意图时，Agent SHALL 读取相应阶段 skill；直接加载阶段时补齐缺失 common，保留已选阶段。阶段正文保留职责、动作、输入权威、停止/确认条件及输出交接，完整规则仅在负责的 common/reference 维护，入口保留触发和必要提醒。用户 SHALL 可随时以自然语言切换到任一阶段，切换不要求当前阶段完成或其产出被接受；所选阶段保留自身准备、确认、校验与授权门禁。一次请求涵盖多个阶段时依序完成，不要求用户逐个调用 skill；识别或加载阶段不授权跳过门禁或自动进入下一阶段。该规则只由 common 声明，阶段正文不重复。

          skill 与 reference 中读取或加载 reference 的指令，含义为具备其完整当前内容，而不是重读；各入口不重复复用限定。同 Agent、同项目且指导仍有效可用时跨阶段复用；新 Agent、必要正文丢失或指导变化时取得所需内容。独立 Reviewer/Optimizer 从各自上下文判断公共依据是否可用，保留受托角色及权限，不重新选择用户阶段。主 Agent 已读不等于子 Agent 已读。

          #### 配置与模型读取

          common SHALL 直接包含配置使用规则和 `xirang config project --select context --json` 入口；加载后读取项目背景，同项目当前内容未变可复用，自行修改、换项目或上下文丢失后重读。不重解 raw YAML；proseLanguage/context、canonical tokens、附加且匹配的 rules 和按需 Apply/Archive 配置依各自作用域生效。

          用户请求修改配置时 SHALL 按需加载项目根 `.xirang/references/configuration/edit.md`，取得授权范围、长期/本次、字段选择、内容保留、重读校验与简短报告规则；此入口不授予只读角色写权限。

          模型导航 SHALL 按有限 search 候选、outline 整体层级、impact 局部影响和显式 identities 的 query/query --contract 展开。读取仅涵盖当前决策需要的对象，完整 Declaration/Contract 不摘要、不截断、不从名字或代码猜测。不批量 query 全部 impact 结果；snapshot 保留给必要全局诊断，默认 onboarding 不使用它。整体理解丢失时先恢复 outline，具体语义缺失时查询其 identity。

          Agent 阅读优先请求范围完整且紧凑的文本，程序需精确字段时使用 JSON，不假定两者信息等价。扩大读取前说明具体问题，代码/测试先定位拥有行为的符号或用例，再读必要范围。并发只用于独立小查询，不输出过量原始嵌套 JSON。

          #### 分解与阶段工作

          Build/Explore/Propose/Snack 仅在形成或重组 hierarchy 时，通过 `config project --select decomposition --json` 取得有效方法并完整读取；普通 Contract-only 工作不加载它。框架父子精化、同级 MECE、广度优先和用户授权纪律由 semantic-authoring 承载，项目方法决定具体分解维度；不要求每层机械等待确认。

          创建或修改项目方法时，common SHALL 路由到 decomposition-authoring 指导；方法是项目维护的独立 Markdown，通过 decomposition 选择。日常使用方法不预加载编写指南，不修改受管默认文件替代自定义方法。

          Build SHALL 确定探索范围与权威依据，编写 build.md 和四分区 Candidate，使用 candidate validate 并经用户确认提升；不依赖内部 Agent 可用性。Apply 按目标模型、任务与当前代码实施；Propose/Apply 的 tasks 以 Goals、Contract、Verify 对齐，具体测试工作由 Apply 决定。适用工作身份按需读取测试质量和语义写作指导，复用有效内容。

          Snack SHALL 明确适用于已发生代码变化，可接收显式 Change 名或检测活动 Change。证据包括 conversation context、working-tree、staged、HEAD 及用户指定 commit/range；对照模型识别影响和 Contract 覆盖，按缺失、陈旧、不一致或已一致状态有条件地调和 proposal、design、Semantic Delta，不生成 tasks.md，已一致内容不重写。描述与正文均须表达此边界。

          #### 生成与验证

          skill 的 name、description、license、compatibility、metadata SHALL 写为合法 YAML 字符串，解析后保持模板值。源模板、工具投影与行为验证一致；不以自然语言全文、标题顺序或字节快照代替关键协议、门禁和禁止操作的验证。

          上下文优化 SHALL 先取消无必要调用和读取，再删无用回执与重复内容，再缩小范围，最后选择紧凑表示。相同任务目的和场景比较 stdout/stderr、文件读取及累计开销，未运行 tokenizer 不报告 token 节省；不把同量内容从 CLI 搬到文件当收益。行为比较控制模型和设置，覆盖重复及不同场景，检查产物、加载、暂停、返工、耗时与可得 token；必要语义或确认缺失属于回归。

          #### 阶段指导加载

          stageRules SHALL 为独立于 context 和 rules 的阶段名到字符串数组映射，仅支持 explore、propose、apply、archive、build、snack 六个键。每个阶段仅加载 stageRules.<当前阶段>，作为内置指导之外的附加要求；缺失或空数组不增加义务。离开阶段后不将其作为后续阶段规则执行，不声称清除会话记忆；规则本身不自动成为 Semantic Model 或设计制品，期间用户确认的设计决定正常交接。内部 Optimizer、Reviewer、Experimenter 不设阶段规则键，也不自动继承 stageRules.apply；协调者传入与受托任务相关的项目约束。

          每个阶段入口 SHALL 在选定阶段后通过 config project --select stageRules.<阶段> --json 获取有效数据，common 统一解释作用域；直接入口与 common 路由均遵守。仅因补齐 common 不重新选阶段，也不批量预读其他阶段规则。跨阶段切换重新选择当前阶段数据；同阶段、同项目且内容仍可用未变时复用，查询失败报告，不伪称已加载。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: |-
          指导 SHALL 对实际缺口采用下列边界：缺少 context 不制造要求，查询失败报告且不伪称成功，不引入监听；无法读取配置选中的分解方法时停止结构工作，不替换方法。模型缺失/无效时，只读探索可声明限制并使用部分证据，编译或写入语义的工作不得视为空完整模型。

          来源或目标变化、相关 drift、状态未知及上下文丢失 SHALL 触发所需当前依据重读；普通阶段复用不取消 Record、模型、配置、Git 或 Quality 检查。读取输出被截断时缩小或分批取得缺失内容，不能当作完整证据。缺少实质用户决策时停在适用确认点，已进入阶段不代表获得决定授权。生成 frontmatter 含特殊字符时必须仍可解析，不能以表面无引号文本假定正确。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。
        acceptanceCases:
          - name: 双向入口不循环
            body: 只加载 common 后说“进入 Explore”：加载 Explore。直接加载 Explore 且 common 缺失：补读 common 后继续 Explore，不重新路由或要求用户手动补调。
          - name: 阶段复用与新 Agent
            body: 同项目从 Explore 到 Propose，公共指导仍有效则只补新增需求；fresh Reviewer 独立取得自己的公共依据，保持只读角色。
          - name: 配置按需消费
            body: 进入 Explore 后读取 context，不无条件加载 Apply 隔离或 Archive Git；用户请求修改配置才加载 edit reference。
          - name: 分解方法与缺口
            body: Contract-only 修改不读分解方法；结构工作取得配置路径后文件不可读，则停止该工作；用户创建方法时加载编写指南并保存独立项目文件。
          - name: 渐进模型读取
            body: impact 返回多个身份时，只 query 当前判断需要的完整语义；整体上下文丢失时恢复 outline，输出截断时取得缺失内容，不用旧摘要补猜。
          - name: Snack 证据和条件调和
            body: 仅有 staged 变更时也能定位影响；制品与实现、模型一致时不重写，缺失语义时形成 Delta；任一情形都不生成 tasks.md。
          - name: 合法 Frontmatter
            body: description 含 sync:、双引号或换行，在 setup/update 交付的 YAML 中可解析，字段值与原模板语义一致。
          - name: 直接入口与跨阶段隔离
            body: 直接进入 Propose 时加载 stageRules.propose；从 Explore 切换 Apply 时取得 stageRules.apply，不沿用 Explore 执行规则。common 的 context 可以复用，已确认的设计决定继续交接。内部 Reviewer/Optimizer 保持受托角色，不自动加载 stageRules.apply。
          - name: 随时切换阶段
            body: Propose 展示修订版本后用户说“开始实现”：直接进入 Apply 并执行其入口核对，不追问是否接受整份 Change。Apply 中用户说“取消应优先于重试，按这个改”：依序更新记录、由 Propose 更新 Change 与覆盖、再回到 Apply，不要求用户逐个调用阶段。用户只说“取消优先”：只记录设计确认，不自动开始实现。
          - name: 读取指令不等于重读
            body: 同一 Agent 在 Explore 已读取 `records/use.md`，切换到 Build 时遇到“MUST read”该文件的指令：内容仍完整可用则直接复用；上下文丢失或文件已更新则重新读取。
          - name: Propose 渐进读取
            body: 进入 Propose 时只读取 skill 与所需公共指导；准备阶段发现影响目标的决策缺口而停止时，未读取 `propose/drafting.md` 或 `propose/closing.md`。准备通过后读取起草 reference 写制品，制品全部完成后才读取收尾 reference 执行一致性门禁与覆盖。
          - name: Build 续做只读当前阶段
            body: 新会话续做一个已写完 Candidate、尚未校验的 Build：Agent 先判断处于校验与审阅阶段，只读取 `build/review.md`，不读取 `build/authoring.md` 或 `build/promotion.md`；审阅发现问题回到编写时才读取 `build/authoring.md`。
          - name: Apply 从 Seal 续做
            body: Apply 恢复时 Review 与 Opt 已完成：Agent 读取 skill 后从 Seal 开始，只另读 `quality/seal.md`，仍具备 skill 中 Quality Coordinator 的共用规则，无需读取 `quality/review.md`。
      - name: 阶段指导渐进开放
        body: |-
          阶段指导 SHALL 按“何时需要”渐进开放，而不只看“终将读取”：只有进入该阶段即需要、且仅该阶段使用的内容并入阶段 skill 正文，避免先读 skill 再为必读正文另读一次；同一阶段内后续步骤或特定条件才需要的内容拆为 reference，skill 在该步骤或条件的触发处说明读取哪份 reference，处于前一步骤时不读取后续步骤的 reference；多个阶段共用的内容保留为 reference，不并入任何一个 skill。规则长短或是否详细本身不决定拆分，同一完整规则不在 skill 与 reference 两处维护。执行者所需的规则放在执行者实际读取的位置，不要求其翻阅其他阶段的写作指导推断自身职责；执行侧已有的规则不再复制。

          | 阶段 | skill 正文 | 按步骤或条件读取的 reference |
          |---|---|---|
          | Explore | 入口与边界、设计循环（Design loop）、已有 Change 的捕获 | 准备输出 Design Summary 时读 `explore/summary.md`（总结关口与交接） |
          | Propose | 准备：开头说明、Readiness boundary、入口提示片段、阶段权限表、设计输入、Documentation and gap handling，以及 Flow 第 1–4 步（确定 ID、收集证据、判断写作条件、确定 Change） | 准备通过后读 `propose/drafting.md`（Drafting and user review、Draft review risk check、第 5–9 步）；制品全部完成后读 `propose/closing.md`（第 10–12 步） |
          | Build | 准备：开头说明、设计输入、Guardrails，以及第 1–6 步（查找记录、检查已有 Candidate、选择探索范围、选择子 Agent 模型、初始化、写 build.md） | 编写读 `build/authoring.md`（第 7–10 步，含模型记法）；校验与审阅读 `build/review.md`（第 11–13 步，含复制记录到 Candidate）；用户确认后读 `build/promotion.md`（第 14–15 步） |
          | Snack | 分析：开头说明、输入与第 1–7 步（确定 Change 与模式、收集代码证据、对应到模型、判断 Contract 与结构影响） | 确定影响范围后读 `snack/reconcile.md`（第 8–14 步与 Output Hints） |
          | Apply | 准备（每次进入含续做）、实施纪律与 Contract 保证检查、Quality Coordinator | 只读所选隔离方式的一份 `apply/isolation-*.md`；诊断缺陷或意外失败时读 `debugging/diagnosis.md`；编辑前对照契约后、选择实现前，目标移除行为或替换实现而需核对旧路径职责时读 `implementation/code-retirement.md`；提前 partial Review 条件成立时读 `apply/partial-review.md`；Review 读 `quality/review.md`；处理 QUESTION 关口或 FAIL 时读 `quality/review-findings.md`；Opt 读 `quality/optimization.md`，存在措辞裁定时读 `quality/wording-clarification.md`；Seal 读 `quality/seal.md`；输出读 `apply/output.md` |
          | Archive | 选择 Change 与模式（第 1 步）、交付（第 3–4 步）、汇总（第 7 步与输出模板）、Guardrails | 用户明确要求放弃时读 `archive/abandon.md`（第 2 步）；在 Git 仓库中且 CLI 确实完成新交付后读 `archive/git-handoff.md`（第 5–6 步），其中生成提交前按需读取 commit message 模板 |

          Propose 准备阶段因决策缺口停止时 SHALL NOT 读取起草或收尾 reference。Build 常跨会话续做：续做时 skill SHALL 先判断当前所处阶段，只读取该阶段的 reference；审阅发现问题回到编写，等待用户确认前不读取提升 reference。Apply 续做可直接从 Opt 或 Seal 开始，Quality Coordinator 因 Review、Opt、Seal 共用而留在 skill，使任一入口都具备这些规则。common 与 Reviewer、Optimizer、Experimenter 内部 Agent 制品保持整份，不拆分为 reference。

          Apply 在核对现有行为与目标 Contract 后、选择实现方案前，在同一决策点分别判定诊断与代码退役的触发条件。只读取当前证据满足条件的指引；两项都不满足时不读，出现改变当前任务判断的新证据时重新判定。

          已有缺陷报告、观察到需调查的缺陷或出现意外操作失败才读取诊断指引。为尚未实现的目标写出的预期红灯不触发诊断，包括验证 v1 应被拒绝的测试。若退役开始时没有诊断触发条件，则不读取诊断指引；途中出现意外故障时再读取。

          目标移除了现有职责，或使用替换路径后需要判定旧路径还承担什么职责，才读取退役指引；仅修复未改变的契约职责，或纯新增且不涉及旧路径，不触发退役。

          阶段转换处 SHALL 有明确的读取指引；skill、内部 Agent 制品与 reference 中出现的每个 `.xirang/references/` 路径都指向交付集合中存在的文件，且每份交付 reference 至少被一处引用。
        acceptanceCases: []
  element:snack:
    declaration:
      identity: snack
      kind: element
      parent: implementation-first-path
      title: Snack
      definition: Snack 是 Implementation-first Path 的形成阶段。它从已发生的项目实现出发，对照 Semantic Model 形成完整 Change：通过 CLI 查询 Elements、Relationships 与 Element Contracts，并结合 conversation context、working-tree / staged / HEAD 与用户指定 diff 等实现证据识别影响面；再按证据与 Semantic Model 写出或更新 Semantic Delta 以及 `proposal.md` 与 `design.md`，不生成 `tasks.md`。
    sections:
      - name: 从已发生实现开始 Formation
        body: |-
          Snack SHALL 以已经发生的项目实现作为 Change Formation 输入。

          - **实现先于 Change**

            - 项目改动已经存在
            - Snack 对该状态进行语义调和
        acceptanceCases: []
      - name: 对照模型与实现证据识别影响
        body: |-
          Snack SHALL 结合 Semantic Model 查询以及 conversation context、working tree、staged、HEAD 与用户指定 diff 等适用证据识别影响面。

          - **收集已有实现证据**

            - Snack 开始
            - 它读取可用证据并与模型对照
        acceptanceCases: []
      - name: 形成或更新 Semantic Delta
        body: |-
          Snack SHALL 按实现证据与 Semantic Model 写出或更新 Semantic Delta。

          - **实现改变规范行为**

            - 当前模型未表达已实现目标状态
            - Snack 形成对应 Delta Entries
        acceptanceCases: []
      - name: 形成或更新意图与决策说明
        body: |-
          Snack SHALL 写出或更新 `proposal.md` 与 `design.md`。

          - **解释已有实现**

            - Change 需要记录原因与关键决策
            - Snack 调和 proposal 与 design
        acceptanceCases: []
      - name: 保持已一致内容不变
        body: |-
          Snack SHALL 保持已经与实现证据和 Semantic Model 一致的 Change 内容不变。

          - **现有 Entry 已匹配实现**

            - 某项语义无需调整
            - Snack 不改写该内容
        acceptanceCases: []
      - name: 不生成 Tasks
        body: |-
          Snack SHALL NOT 生成 `tasks.md`。

          - **实现已经完成**

            - Snack 形成 Change Plan
            - Plan 不包含虚构的执行任务
        acceptanceCases: []
      - name: 完成 Formation 审查与确认
        body: |-
          Snack SHALL 在 Change Formation 内完成必要审查与确认。

          - **实现意图存在歧义**

            - 证据不能唯一确定目标语义
            - Snack 等待用户确认
        acceptanceCases: []
      - name: 移交验证与收束
        body: |-
          Snack 完成后，已有实现 SHALL 对照完整 Change 进入后续验证与 Change Closure。

          - **Snack Formation 完成**

            - Change 已完整且确认
            - 当前实现进入 Verify
        acceptanceCases: []
      - name: 遵循共享 Contract 语义
        body: |-
          Snack SHALL 按共享 Element Contract、Section 与 Acceptance Case 语义调和 Contract Delta，并以 Section 的独立演进边界确定 Entries。

          - **已有实现影响多个规范承诺**

            - 实现证据分别改变可独立演进的语义
            - Snack 将变化调和为独立 Section Entries，并保持 Acceptance Cases 从属于各自宿主 Section
        acceptanceCases: []
      - name: 仅从充分证据调和 Definition
        body: |-
          Snack SHALL 只有在已确认用户意图与实现证据足以确定稳定概念身份和边界时才创建或修改 Element Definition；文件名、类名、符号、调用关系或实现移动 SHALL NOT 单独证明 Declaration 变化。

          - **代码结构不足以确定概念边界**

            - 多个 Definition 均与当前实现证据相容
            - Snack 标记未决内容并等待用户确认，不从代码结构自动生成 Definition

          - **实现重构不改变概念**

            - 已发生修改只移动代码或重命名实现符号且 Element 概念边界不变
            - Snack 不产生 Declaration Delta
        acceptanceCases: []
  element:snack-role:
    declaration:
      identity: snack-role
      kind: element
      parent: agent
      title: Snack Role
      definition: Snack 是 Agent 在 Implementation-first Path 中、从已发生实现出发形成或调和 Change 的工作身份。它对照 Semantic Model 与实现证据写出或更新 Semantic Delta 以及 Plan 中的意图与决策说明；因实现已完成，不生成执行任务清单。
    sections:
      - name: 限定 Change 写入范围
        body: |-
          Snack Role MAY 写入或更新 Semantic Delta、`proposal.md` 与 `design.md`，SHALL NOT 生成 `tasks.md`。

          - **Snack 需要调和制品**
            - 活动识别出不一致或缺失内容
            - Agent 只写入适用的 Change 制品
        acceptanceCases: []
      - name: 保留一致制品内容
        body: |-
          Snack Role SHALL 避免改写已被 Snack 判定与模型和实现证据一致的内容。

          - **某项 Change 内容已一致**
            - Agent 执行制品更新
            - 该内容保持不变
        acceptanceCases: []
      - name: 交付当前实现供独立验证
        body: |-
          Snack Role SHALL 将完整 Change 与当前项目状态交付给 Verify。

          - **Snack 活动完成**
            - Formation 审查与确认通过
            - Agent 组织后续独立评估
        acceptanceCases: []
  element:task-decomposition:
    declaration:
      identity: task-decomposition
      kind: element
      parent: apply
      title: Task Decomposition
      definition: Task Decomposition 定义 Apply Phase 0 如何依据 `tasks.md` 中已形成的 task-level TDD 闭环执行实现工作、收集证据、更新进度并处理失败恢复。它不定义执行主体、任务调度方式或具体实现方法。
    sections:
      - name: Apply Phase 0 SHALL 依据 task-level TDD 处理 pending task
        body: |-
          Apply Phase 0 SHALL 读取 `tasks.md` 中的未完成目标及验证方向，以目标 Semantic Model、Change Plan、项目约束和当前实现证据动态确定实施步骤、代码范围、测试动作与顺序。选择下一个目标时，对用户明确要求的目标顺序 SHALL 遵守；没有明确要求时，按当前代码与测试证据决定顺序，`tasks.md` 中目标的列出顺序本身不构成要求的顺序；通常的技术依赖由 Apply 根据现场决定，不以额外编排规则替代 Contract。每个目标 SHALL 形成适用的实现和验证闭环，只有验证证据充分才更新该目标完成状态。

          - **处理未完成目标**
            - tasks.md 含待实现目标
            - Apply SHALL 读取目标与验证方向，确定具体实现与验证方式并取得证据

          - **实现纪律保持中性**
            - apply skill 被加载
            - skill SHALL 用 `Implementation Discipline` 提供不绑定执行主体、调度方式或临时材料的指导

          - **目标列出顺序不构成要求**
            - tasks.md 按 G1、G2、G3 列出目标，用户未要求先后，当前代码显示 G3 是 G1 的前置
            - Apply MAY 先实施 G3；用户明确要求先完成 G1 时 SHALL 先完成 G1

          - **准备在 skill 正文，后续步骤指向 reference**
            - Apply 进入或续做时直接按 skill 正文完成准备
            - 执行 Review、Optimization、Seal 或输出时 SHALL 读取 `.xirang/references/quality/` 或 `.xirang/references/apply/` 下对应 reference，skill 正文只保留触发条件与路径

          - **隔离方法只读取一个 reference**
            - 已选择 branch、worktree 或 current-branch
            - Apply SHALL 只读取所选的一份 `apply/isolation-*.md`，不读另两个互斥方法
        acceptanceCases: []
      - name: Checks 是任务进度源
        body: |-
          系统 SHALL 使用 `tasks.md` 的目标级 checkbox 和 Required Corrections 记录 Apply Phase 0 进度与恢复工作。目标的实现与适用验证证据均成立时 SHALL 勾选目标；证据不足时 SHALL 保持未完成，不把具体文件、命令、测试结果或执行日志回填 tasks。现有 `.quality.json` SHALL 仅用于保存 commit-bound Review 意见、Opt 处置和 Seal 的验证范围/判断摘要，不作为测试输出日志；本流程 SHALL NOT 新增持久化的逐项目标测试日志。Reviewer SHALL 从当前项目与可复现证据独立判断，而不是信任 checkbox 或摘要。

          - **完成目标后勾选**
            - 实施已完成且适用验证实际通过
            - 系统 SHALL 勾选该目标；无证据时不得勾选

          - **Required Corrections 优先**
            - tasks 包含未完成的 `## Required Corrections` 项
            - 系统优先处理相关 `[code_fix]` 或 `[artifact_fix]`，证据通过后勾选

          - **跨平台命令兼容**
            - 系统执行或生成涉及路径的命令
            - SHALL 使用 Node.js path 模块，不硬编码平台路径分隔符
        acceptanceCases: []
      - name: 任务执行失败处理
        body: |-
          目标验证失败时，Apply SHALL 保持该目标未完成，补齐证据后按恢复协议处理；恢复后只有适用验证通过才更新其完成状态。

          补充上下文时，Apply SHALL 使用 Change artifacts、formal Contracts、Semantic Model navigation 与当前 code evidence；MUST NOT 读取或要求 code-map，也 MUST NOT 使用已移除的 query navigation options。

          - **目标或验证方向不明确**
            - Apply 发现目标含糊
            - SHALL 先读取 proposal、design、Delta Contracts、formal Contracts 与项目代码；使用 `xirang arch impact` 和针对性 `xirang arch query --contract` 查明语义，不因首次模糊立即询问用户

          - **项目上下文不足**
            - Apply 无法找到相关现有代码或测试
            - SHALL 使用 CodeGraph 或 `rg`/`read` 获取实现证据，将探索转为当前目标的可验证步骤，不从模型猜 code paths
        acceptanceCases: []
  element:text-presentation:
    declaration:
      identity: text-presentation
      kind: element
      parent: view-presentation
      title: Text Presentation
      definition: Text Presentation 是通过人类可读文本向用户传达 View 所组织语义信息的呈现方法。它可以使用标题、段落、列表、表格或文本差异等形式组织内容，使用户能够阅读、引用和审查 View；文本的排版、措辞与输出载体只服务于呈现。
    sections:
      - name: 以人类可读文本传达 View
        body: |-
          Text Presentation SHALL 通过标题、段落、列表、表格或文本差异等人类可读形式组织并传达 View 的语义信息，使用户能够阅读、引用和审查该 View。

          - **阅读 Change-derived View**

            - 系统以 Text Presentation 呈现一个 Change-derived View
            - 用户可从文本中识别该 View 组织的语义变化
        acceptanceCases: []
      - name: 排除程序化结构数据
        body: |-
          文本的排版、措辞与输出载体 SHALL 只服务于呈现且 SHALL NOT 构成规范性语义；仅供程序消费的结构化数据 SHALL NOT 属于 Text Presentation。

          - **CLI 返回 JSON IR**

            - CLI 输出仅供程序消费的结构化结果
            - 该结果不因采用文本编码而成为 Text Presentation
        acceptanceCases: []
  element:tool-invocation-references:
    declaration:
      identity: tool-invocation-references
      kind: element
      parent: agent-tool-integration
      title: Tool Invocation References
      definition: Tool Invocation References 定义 workflow 引用在不同工具表面上的渲染规则：通过显式工具表面元数据渲染用户可调用 workflow 引用，缺少精确语法时使用中性 skill invocation 文案，不通过字符串猜测生成引用。
    sections:
      - name: Workflow 引用 SHALL 通过显式工具表面元数据渲染
        body: |-
          系统 SHALL 按 `workflowId` 识别共享清单中已登记的阶段，使用其显式 `skillDirName` 渲染工具 guidance 中的引用。阶段标识和交付名称各有一个来源，不另设同义阶段标识，不拼接或猜测 skill 名。只转换交付 skill 源中显式标记且阶段已登记的引用；未知阶段标记和普通文本原样保留。不为任意 Markdown 代码、转义或嵌套示例推断同形标记是否作为字面文字。

          对 `workflowId: archive`，实际交付名是 `xirang-archive-change`。下列提示以全新安装实际提供的入口为准，不依赖用户目录中可能残留的旧命令：

          | 工具 | 归档阶段的调用提示 |
          |---|---|
          | Codex | `$xirang-archive-change` |
          | Claude Code | `/xirang-archive-change`（工具原生 skill 调用） |
          | Pi | `/skill:xirang-archive-change` |
          | OpenCode 或其他没有已确认原生快捷语法的工具 | 中性文字明确写出 `xirang-archive-change`，不提示依赖旧命令文件的 `/xirang-archive`。 |

          整份交付指令 SHALL 对动作、触发条件和阶段切换授权保持一致，参数在 Markdown 中可见，且提示能定位实际安装的 skill。未获得有效 Seal 时，CLI 拒绝默认归档，Change 保持活动。此保证不包含真实 Agent 在不同客户端、模型或会话中必然遵循。以 OpenCode 的两个入口为例：

          - Apply 完成全部任务且 Seal 通过，给出归档指引，保留自然语言入口和 Change 名，不自动归档：Archive ready. Request Archive in natural language or invoke the `xirang-archive-change` skill with `<change-name>` to complete the workflow.
          - Propose 就绪检查发现孤立决策时留在当前阶段；需要较多设计工作时建议 Explore，不自动切换：confirm an isolated decision here or recommend the `xirang-explore` skill for substantial design work.

          Apply 与 Propose SHALL 各自以阶段 skill 的交接决策表为唯一规则来源，其他交付指令引用该表。Apply 无有效 Seal 时不走默认交付；Seal 有效时，仅授权 Apply 则提示用户可请求归档，不自行执行；已授权归档（包括同一请求中明确授权）则按 Archive 的门禁交付，不要求再次授权。Propose 的孤立决策留在本阶段；较大设计缺口只建议 Explore，未授权时停在 Propose，不写依赖缺口的内容，授权后才切换。
        acceptanceCases: []
      - name: 公共 skill 与阶段 skill 的定位
        body: |-
          系统 SHALL 通过显式登记的 skill 名称与工具路径元数据交付 common 与阶段 skills 的加载入口。Agent SHALL 使用所在工具已发现的 skill 位置，或生成面明确给出的路径读取指导，不猜测名称、目录或调用语法。common 路由使用显式阶段到 skill 的对应关系；阶段入口以显式 common 标识补齐依赖，已选阶段保持不变。

          精确用户调用语法存在时 SHALL 按工具元数据呈现；缺少时使用含明确 skill 名称的中性加载文案。自然语言表达阶段意图不要求用户再输入工具调用语法。生成路径 SHALL 使用 Node.js path API；内置 reference 引用仍明确以 project root 为基准。

          - **跨工具入口**：同一用户意图在各工具中定位对应 skill，补 common 后继续既定阶段。
          - **Windows 路径**：Windows、macOS、Linux 上按工具目录元数据解析文件，路径分隔符不改变依赖加载结果。
        acceptanceCases: []
  element:user:
    declaration:
      identity: user
      kind: element
      parent: participants
      title: 用户
      definition: 用户表达并确认用户意图，裁决无法仅从 Semantic Model、Change 与项目证据确定的语义与范围问题，并授权需要用户判断的重要决策与状态转换；用户不必亲自执行项目修改或确定性 CLI 操作。
    sections:
      - name: 表达用户意图
        body: |-
          用户 SHALL 表达项目或 Change 的用户意图。

          - **发起项目演进**
            - 用户希望建立项目或改变目标状态
            - 用户说明期望意图
        acceptanceCases: []
      - name: 确认用户意图
        body: |-
          用户 SHALL 确认将被落实的用户意图。

          - **Agent 形成目标表达**
            - Agent 将意图编译为 Candidate 或 Change
            - 用户确认该目标表达
        acceptanceCases: []
      - name: 裁决证据无法确定的问题
        body: |-
          用户 SHALL 裁决无法仅从 Semantic Model、Change 与项目证据确定的语义与范围问题。

          - **存在多个合理解释**
            - 不同解释会改变目标语义
            - 用户选择目标解释
        acceptanceCases: []
      - name: 授权重要决策与状态转换
        body: |-
          用户 SHALL 授权需要用户判断的重要决策与状态转换。

          - **提升 Candidate**
            - Candidate 已验证并呈现 digest
            - 用户决定是否授权 promotion
        acceptanceCases: []
      - name: 无需亲自执行落实操作
        body: |-
          用户 SHALL NOT 被要求亲自执行项目修改或确定性 CLI 操作。

          - **已完成必要授权**
            - 后续步骤可由 Agent 与 CLI 确定推进
            - Agent 代表用户完成操作
        acceptanceCases: []
  element:view-presentation:
    declaration:
      identity: view-presentation
      kind: perspective
      parent: views
      title: View Presentation
      definition: View Presentation 是 Views 按语义信息如何传达给用户划分的呈现维度。View 可以采用 Visual Presentation、Text Presentation，或者同时提供两种呈现方法；呈现方法不改变 View 的呈现视角、组成方式或所依据的规范性语义。
    sections:
      - name: 支持一种或多种呈现方法
        body: |-
          View Presentation SHALL 允许一个 View 采用 Visual Presentation、Text Presentation 或同时采用两种方法。

          - **同时提供视觉与文本呈现**

            - 一个 View 需要支持浏览和引用
            - 系统可同时提供 Visual Presentation 与 Text Presentation
        acceptanceCases: []
      - name: 不改变 View 语义依据
        body: |-
          同一个 View 的不同呈现方法 SHALL 表达同一呈现视角，并 SHALL NOT 改变该 View 的组成方式或规范性依据。

          - **切换呈现方法**

            - 用户在同一 View 的视觉与文本形式之间切换
            - View 选择和组织的语义保持一致
        acceptanceCases: []
  element:views:
    declaration:
      identity: views
      kind: element
      parent: semantic-model
      title: Views
      definition: Views 是 Semantic Model 面向用户的呈现层。View 面向特定的理解、讨论、审查或决策目的，选择、组织并呈现 Semantic Model 的语义对象及与 Change 相关的派生信息；Views 不引入规范性语义，也不改变或替代 Semantic Model 与 Change 所表达的规范性语义。
    sections:
      - name: 组织面向用户的模型视角
        body: |-
          View SHALL 从 Semantic Model 中选择并组织 Elements 与 Relationships，以形成面向用户的特定视角。

          - **用户切换视角**

            - 用户选择一个 View
            - 系统按该视角组织相关 Elements 与 Relationships
        acceptanceCases: []
      - name: 不承载规范性语义
        body: |-
          View SHALL NOT 引入规范性语义，且 View 的变化 SHALL NOT 改变 Semantic Model 的语义。

          - **调整 View 布局**

            - View 的选择或布局发生变化
            - 模型规范性语义保持不变
        acceptanceCases: []
      - name: 区分 Authored 与 Derived Views
        body: |-
          Views SHALL 由 Authored Views 与 Derived Views 组成。

          - **确定 View 来源**

            - 系统提供一个 View
            - 该 View 要么由用户声明，要么由语义输入派生
        acceptanceCases: []
      - name: 区分 View Composition 与 View Presentation
        body: |-
          Views SHALL 以 View Composition 表达呈现视角如何形成，并以 View Presentation 表达语义信息如何传达给用户；两个维度 SHALL 相互独立。

          - **同一 View 采用多种呈现方法**

            - 一个 Authored View 或 Derived View 同时提供 Visual Presentation 与 Text Presentation
            - 两种方法表达同一呈现视角且不改变该 View 的组成方式
        acceptanceCases: []
      - name: 排除纯程序化数据
        body: |-
          仅供程序消费的结构化数据 SHALL NOT 属于 Views。

          - **CLI 输出结构化结果**

            - CLI 输出仅供程序消费的 JSON 结果
            - 该结果不因文本编码而成为 View
        acceptanceCases: []
  element:visual-presentation:
    declaration:
      identity: visual-presentation
      kind: browser-specification
      parent: view-presentation
      title: Visual Presentation
      definition: Visual Presentation 是通过图形元素、空间组织与视觉编码向用户传达 View 所组织语义信息的呈现方法。它可以提供选择、导航和下钻等交互，使用户能够观察整体结构并查看局部语义；图形布局、视觉样式与交互状态只服务于呈现。
    sections:
      - name: Scope and Non-goals
        body: Visual Presentation SHALL 通过图形元素、空间组织与视觉编码传达 View 的语义信息，并 MAY 提供选择、导航和下钻交互；负责布局与关系呈现、尺度相关可读性和嵌套对比，不改变 View composition 或模型规范性语义。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          Visual Presentation SHALL 通过以下规则保持原生布局、业务样式、关系身份与运行时可读性。

          #### 视觉选择不构成规范性语义

          图形布局、视觉样式与 runtime interaction state SHALL 只服务于呈现，SHALL NOT 成为 Semantic Model 或 Change 的规范性语义。持久 presentation MAY 存在于 Metamodel，作为 Element Kind 的 `nodePresentation` 或 Relationship Kind 的 `presentation` 全局默认值；它不改变 Kind 的规范语义、View composition 或 Relationship identity。Renderer SHALL 使用 LikeC4 默认值补全缺失字段，且非法值 SHALL 在 Xirang 输入校验阶段被拒绝。

          #### 原生布局管线

          Visual Presentation SHALL 基于由官方 LikeC4 parser 与 validator 建立的 base model，让每个 Web runtime projection 通过官方 compute-view 与 Graphviz layout 产生最终 geometry 与 Relationship routing；正常呈现 SHALL NOT 在 layout 后使用另一套固定网格或手工 spline 替换结果。

          #### 叠加差异而不覆盖业务呈现

          Visual Presentation SHALL 将 Element Kind 与 Relationship Kind presentation 作为前景业务样式，并通过独立 overlay 呈现 ADDED、MODIFIED 与 REMOVED；diff state SHALL 同时使用非颜色视觉标记，SHALL NOT 仅通过覆盖业务 color、line、head、tail、shape 或 border 表达。

          #### 分离 Relationship Edges

          Visual Presentation SHALL 为每个 Xirang Relationship 保留独立 visual edge，分别使用各自 identity、Kind presentation、diff state、label、arrow 与 details mapping。布局前，映射到相同可见 endpoints 的同向 Relationships 聚合为单条携带全部 relation identities 的官方 Graphviz edge 以复用 geometry，避免平行关系数导致的布局/内存爆炸；布局后，Xirang 依据聚合 edge 携带的 identities 恢复独立 visual edges，并重新应用各自的 Kind presentation 与 diff state。A→B 与 B→A 作为不同方向由 Graphviz 分别 routing，不得方向合并；同向不同 Kind 或同向不同 diff operation 的 Relationships 保持独立 identity、label、presentation 与详情映射，共享 geometry 不改变语义或交互身份。

          #### 在重新布局时保持视觉锚点

          Graphviz 在 focus、展开或 Mode 变化后 MAY 重新排列 projection；Visual Presentation SHALL 以触发 Element 或当前 focus 作为视觉锚点，尽量保持其屏幕位置与 viewport，并以平滑过渡更新其他节点。系统 SHALL NOT 在每次交互后自动 fit 全图。

          #### Compound endpoint 布局预处理

          Visual Presentation SHALL 在官方 Graphviz layout 之前，对包含 compound endpoint edges 的 Element View projection 跳过 `unflatten` 的 disconnected-node chaining 预处理，直接使用 LikeC4 printer 生成的 DOT 进入 Graphviz layout；Full Model 的折行候选与普通候选均遵守该约束；对不包含 compound endpoint edges 的 Element View projection，SHALL 保留既有 `unflatten` 预处理。判定 SHALL 基于 layout 前已建立的 compound endpoint 拓扑，不依赖 View 来源、focus、expanded set 或 Presentation Mode。

          #### 可读性与安全布局选择

          Visual Presentation SHALL 随观察尺度调整内容密度和文字大小，在可用边界内保持节点与容器文字可读，并在多层嵌套中保持标题和边框可辨识。Full Model SHALL 仅在原生折行布局安全且改善参考视口可读性、边长增长处于约定范围内时采用折行，否则保留普通 Graphviz 布局；Authored、dynamic 与 deployment views 保持既有布局行为。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: 当前 projection 无法完成普通 Graphviz layout 时，Browser SHALL 显示结构化错误与 retry，不静默切换其他 renderer。折行候选路由失败或收益不足时 SHALL 使用普通候选；文本空间不足时 SHALL 优先保持节点边界，必要时截断。非法 Kind presentation SHALL 在 Xirang 输入校验阶段拒绝，缺失字段使用 LikeC4 默认值。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 系统 SHALL 通过以下验收案例验证本 Contract 的承诺。
        acceptanceCases:
          - name: 以视觉形式传达 View：浏览层级结构
            body: |-
              - 用户通过 Visual Presentation 查看一个层级 View
              - 用户可观察整体结构并导航到局部语义
          - name: 视觉选择不构成规范性语义：调整视觉布局
            body: |-
              - 同一 semantic projection 的节点位置、routing 或 viewport 发生变化
              - View Selection 与模型规范语义保持不变
          - name: 视觉选择不构成规范性语义：Kind presentation 不改变语义
            body: |-
              - Element Kind 声明 `nodePresentation` 或 Relationship Kind 声明 `presentation`
              - 该 Kind 实例的职责、行为、层级与 Relationship 语义保持不变
              - presentation 不参与 View Selection 决策
          - name: 视觉选择不构成规范性语义：缺失 Relationship presentation 字段
            body: |-
              - Relationship Kind 未声明 `presentation` 或只声明部分子字段
              - 缺失内容分别使用 LikeC4 默认值
          - name: 使用原生 LikeC4 布局管线：呈现 Model 与等价 Authored View
            body: |-
              - Model Selection 与 Authored View Selection 形成相同可见语义集合
              - 两者使用相同 LikeC4/Graphviz 管线
              - Full Model MAY 在该管线的 DOT 生成阶段启用兄弟单元折行择优；Authored View 保留既有布局配置
              - 两者均不在 layout 后替换 Graphviz geometry 或 spline
          - name: 使用原生 LikeC4 布局管线：Graphviz 失败
            body: |-
              - 当前 projection 无法完成 Graphviz layout
              - Browser 显示结构化错误与 retry
              - 不静默回退低质量 renderer
          - name: 叠加差异而不覆盖业务呈现：呈现修改的 Relationship
            body: |-
              - 一个具有 Kind presentation 的 Relationship 为 MODIFIED
              - 前景 edge 保持该 Kind 的 color、line、head 与 tail
              - 更宽的半透明 underlay 与状态图标表达 MODIFIED
          - name: 叠加差异而不覆盖业务呈现：呈现 REMOVED Element
            body: |-
              - diff-capable projection 包含 REMOVED Element
              - Element 保留 before-state 业务样式并降低主体透明度
              - 状态描边与图标明确表示 REMOVED
          - name: 叠加差异而不覆盖业务呈现：非颜色识别
            body: |-
              - 用户无法依赖颜色区分 diff state
              - 状态图标、形态与 tooltip 仍可区分 ADDED、MODIFIED 与 REMOVED
          - name: 分离 Relationship Edges：同时呈现两个方向
            body: |-
              - 当前 projection 包含 A→B 与 B→A
              - 两个方向的路径由 Graphviz 分别 routing，且任一 edge 可独立 hover、选择和打开详情
          - name: 分离 Relationship Edges：一个方向发生变化
            body: |-
              - reciprocal pair 中只有一个 Relationship 携带 diff operation
              - diff overlay 只作用于该方向
              - 另一方向的业务 presentation 保持不变
          - name: 分离 Relationship Edges：同向 Relationships 具有不同 Kind presentation
            body: |-
              - 多个同向 Relationships 映射到相同可见 source/target 且使用不同 Kind presentation
              - 每个 Relationship 保留独立 visual edge、label 与业务 presentation
              - 一个 edge 的 diff operation 不改变其他 edge
          - name: 在重新布局时保持视觉锚点：就地展开 Element
            body: |-
              - 用户展开一个具有 children 的 Element并收到新 layout
              - 该 Element 尽量保持原屏幕锚点
              - viewport 不被自动重置为全图
          - name: 在重新布局时保持视觉锚点：首次打开 projection
            body: |-
              - 一个 projection 首次显示且没有既有视觉锚点
              - Browser MAY 执行初始 fit view
          - name: 跳过 Compound Projection 的 disconnected-node chaining 预处理：呈现 Compound Projection
            body: |-
              - 当前 Element View projection 至少一条 visual edge 的 source 或 target endpoint 是 compound container
              - 布局前 SHALL NOT 执行 `unflatten`
              - 该 projection 的 printer DOT 直接进入 Graphviz layout，折行候选与普通候选均不执行 `unflatten`
          - name: 跳过 Compound Projection 的 disconnected-node chaining 预处理：呈现非 Compound Projection
            body: |-
              - 当前 Element View projection 不含 compound endpoint edges
              - 布局前 SHALL 执行既有 `unflatten` 预处理
              - Full Model 的候选择优不改变该预处理判定
          - name: 跳过 Compound Projection 的 disconnected-node chaining 预处理：Compound 存在但 edges 均为 leaf-to-leaf
            body: |-
              - 视图包含 compound nodes，但所有 visual edges 的 endpoints 均不是 compound
              - 布局前 SHALL 执行既有 `unflatten` 预处理
              - 判定依据为 edge endpoints 而非视图是否包含 compound nodes
          - name: 子能力保持父层可读性保证
            body: |-
              - **GIVEN** 用户在有多层容器的 Full Model 中缩小画布
              - **WHEN** 浏览全图并选择一条关系
              - **THEN** 总览隐藏节点摘要和空闲关系标签，选中关系标签仍可查看，文字保持在节点可用边界内
  element:web:
    declaration:
      identity: web
      kind: browser-specification
      parent: interaction-surfaces
      title: Web
      definition: Web 是息壤在浏览器中的可视化交互界面，以经 Xirang 改造的 LikeC4 为技术支撑，与 CLI 并列作为 Interaction Surface，向用户呈现 Semantic Model、active Candidate 与 active Changes 的层级浏览与差异审查。它独立建模以承接面向用户的浏览编排语义；不包含 CLI 的配置维护与确定性操作，不构成规范性语义来源，不负责规范语义持久化、Candidate promotion 与 Change Closure。
    sections:
      - name: 启动边界：项目根发现与无项目失败
        body: "`xirang view` SHALL 从嵌套目录沿父目录向上发现最近的 `.xirang/` 项目根，并仅在该项目根下启动嵌入式浏览器；不存在 `.xirang/` 项目时 SHALL 以非零状态失败。"
        acceptanceCases: []
      - name: 支持分层语义浏览
        body: |-
          Web SHALL 在单一 route 中使用 Full Model 或 Authored View Selection，并可结合 Model Selection（active Candidate 或活动 Change 的 Expected Semantic Model），在被浏览 Model 实例内呈现不同抽象层级的 Elements、Element Contracts 与 Relationships；普通 Browser 的当前层 SHALL 由 View Selection 边界、focus、direct children、已就地展开后代与可映射到不同可见 endpoints 的 Relationships 共同确定。

          交互式 Browser SHALL 为所有 Model Selection 提供当前 focus 的 breadcrumb，包括 Candidate 与活动 Change，并保持 ancestor 导航可用。原生视图缺少标题时，导航栏与视图详情 SHALL 使用当前 View Selection 的可读名称；focus 不为视图 root 时附带 focus Element 标题。
        acceptanceCases: []
      - name: 保持 Authored View 声明视角
        body: Authored View SHALL 以持久化 `include`、`exclude` 与可选 `of` 确定 View Selection 边界，并 SHALL 在该边界内支持与 Model 相同的 focus、下钻、breadcrumb 与就地展开；这些 runtime 状态 SHALL NOT 修改 View Definition。
        acceptanceCases: []
      - name: focus 失效时确定性回退
        body: Semantic Model、Candidate 或 Semantic Delta 刷新使当前 focus 不再存在时，Web SHALL 沿刷新前的 ancestor 链回退到最近仍存在的 Element，并在没有可用 ancestor 时回退 Project Root。
        acceptanceCases: []
      - name: URL 编码导航状态并响应浏览器前进后退
        body: Web SHALL 在单一 route 的 URL 中编码 `view`、`model`、`mode` 与 `focus`，并将三维选择与 focus 变化呈现为浏览器历史步；expanded set SHALL 只存储于 Controller 会话和 browser history state，不进入 URL。浏览器前进/后退 SHALL 恢复对应状态，且同步 SHALL NOT 产生循环或重复历史条目。
        acceptanceCases: []
      - name: focus breadcrumb 可拖动
        body: Web 的 focus breadcrumb 导航 SHALL 可通过拖动手柄在 diagram 容器内移动，使用户可将它移开以避免遮挡编辑器控件；拖动 SHALL NOT 触发 diagram 平移，且 breadcrumb 内元素按钮的 focus 导航 SHALL 保持可用。
        acceptanceCases: []
      - name: 提供当前 view 的层级树导出
        body: Web SHALL 为当前 view 提供层级树导出：按视图内呈现元素的父子层级构建树，根为视图根元素，子元素按声明层级嵌套，且树 SHALL 仅包含当前 view 呈现的元素。
        acceptanceCases: []
      - name: 层级树多格式与字段选择
        body: 层级树导出 SHALL 支持三种序列化格式——纯文本缩进树（`├──`/`└──` 树形线）、Markdown 嵌套列表与 JSON 结构化层级——由用户在导出页选择；文本与 Markdown 每行内容 SHALL 按 `title`/`fqn`/`kind` 字段组合呈现，JSON SHALL 恒包含 `title`、`fqn`、`kind` 与 `children`。
        acceptanceCases: []
      - name: 图片导出所见即所得
        body: Web SHALL 通过既有图片导出入口导出当前 layouted projection：PNG/JPG SHALL 包含当前 View Selection、optional Change、Presentation Mode、focus、direct children 与已就地展开后代对应的画布内容；交互式 Browser chrome SHALL 被排除，在没有可用 snapshot 时 SHALL 回退到既有默认导出行为。
        acceptanceCases: []
      - name: 文件类导出保持完整模型结构
        body: Web 的 dot、d2、mmd、puml、Draw.io 与层级树导出 SHALL 导出当前所选 source 的完整模型结构（全部 Elements 与其层级），SHALL NOT 反映当前 focus 与就地展开状态；该行为是导出能力的既定范围而非缺陷，图片导出（PNG/JPG）按“图片导出所见即所得”呈现当前视图。
        acceptanceCases: []
      - name: 提供三维独立控制
        body: Web SHALL 在单一 Browser route 中以持久可见且相互独立的 Model Selection、View Selection 与 Presentation Mode 控件形成当前浏览状态。Model Selection SHALL 为 baseline、active Candidate（若存在，`model=candidate`）或一个活动 Change 的 Expected Semantic Model（`model=change:<identity>`），Candidate 不存在时 SHALL NOT 出现该值；View Selection SHALL 只选择 Full Model 或一个对当前 Model 实例解析非空的 Authored View；Presentation Mode SHALL 在非 baseline Model 时提供 `complete`、`complete-with-diff` 与 `diff-only`，baseline 时锁定为 `complete`。
        acceptanceCases: []
      - name: 协调 View Selection 运行时状态
        body: Web SHALL 在切换 View Selection 时保留仍属于新选择边界的 focus，并将 expanded set 限制为新选择中仍有效且可达的 Elements；focus 不再有效时 SHALL 回到新 View 默认 root，Model Selection 与 Presentation Mode SHALL 保持不变。
        acceptanceCases: []
      - name: 静态渲染不呈现交互式 Browser Chrome
        body: Web 的三个控制器、breadcrumb、loading/error controls 与其他交互式 Browser chrome SHALL 只在交互页面呈现；首页卡片、悬停预览与 PNG/JPG 导出 SHALL 只呈现当前 layouted projection。
        acceptanceCases: []
      - name: 首页提供 Candidate 与活动 Change 快速入口
        body: |-
          Web 首页 SHALL 为 active Candidate（若存在）与每个活动 Change 提供快速入口卡片；Candidate 卡片 SHALL 以 `model=candidate` 状态打开单一 route 并省略 `mode`；活动 Change 卡片 SHALL 以 `model=change:<name>&mode=diff-only` 状态打开单一 route；活动 Change 与 Candidate SHALL NOT 因首页入口而形成独立 View source。

          首页卡片与 Browser 差异面板 SHALL 使用相同的实体分类与操作计数口径：Elements 只统计 Element Declaration entries，Relationships 统计 Relationship entries，Sections 统计 Section entries，Metamodel 统计 Element Kind 与 Relationship Kind entries，Views 统计 Authored View entries；Acceptance Cases 与其他内部子项 SHALL NOT 独立计数。零计数分类 SHALL 不显示。
        acceptanceCases: []
      - name: 切换 View、Model 或 Mode 后自动适配视口
        body: Web SHALL 在 View Selection、Model Selection 或 Presentation Mode 切换产生的新 projection 应用后，自动缩放并居中，使该 projection 的全部内容完整可见；由 focus 下钻或就地展开引起的 projection 更新 SHALL NOT 触发自动适配，SHALL 保持用户当前视口。
        acceptanceCases: []
      - name: 呈现 Model 目标与差异
        body: Web SHALL 将 Model Selection、View Selection 与 Presentation Mode 确定性组合并呈现对应 projection；非 baseline Model SHALL 提供 `complete`、`complete-with-diff` 与 `diff-only` 三种 Presentation Mode，默认值按 Model 值区分（Candidate 为 `complete`，活动 Change 为 `complete-with-diff`），baseline SHALL 锁定为 `complete`；系统 SHALL NOT 为每个 Model 值创建独立可选 View source。`complete` 与 `complete-with-diff` projection SHALL 使用该 Model 的 target-only sources，`diff-only` projection SHALL 使用 baseline 与该 Model 的 union sources；REMOVED elements SHALL 仅在 `diff-only` 中以 ghost 保留。
        acceptanceCases: []
      - name: Scope and Non-goals
        body: Web SHALL 作为与 CLI 并列的 Interaction Surface，提供 Semantic Model、active Candidate 与活动 Change 的分层浏览和差异审阅；不构成规范性语义来源，不负责规范语义持久化、Candidate promotion 或 Change Closure。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          Web SHALL 将 Model Selection、View Selection 与 Presentation Mode 组合为单一 route 中的浏览状态，依据 View 边界和 focus 呈现层级、详情与差异，维持 URL 与导航历史一致。交互式页面 SHALL 提供可识别的视图标题、各 Model 的 breadcrumb、差异审阅入口和可收起的 minimap；静态呈现 SHALL 排除交互 chrome。当前状态、导出与刷新 SHALL 分别遵循本 Contract 的对应独立承诺。

          正文中的模型内相对 Markdown 文档引用 SHALL 定位到当前 Model Selection 内目标 Element 的 Contracts，文件名不得作为 identity；源 Markdown 保持原样，外部网页链接保持正常行为。目标在当前 View 边界之外时也 SHALL 可阅读其 Contracts，且 Model、View、Mode、focus 与图形视口保持不变，不把目标加入当前图形。带标题 fragment 的引用 SHALL 在正文加载完成后定位到对应标题。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: |-
          找不到 Xirang 项目时 SHALL 以非零状态失败且不启动服务器；focus 失效时 SHALL 沿旧 ancestor 链回退至最近仍存在的 Element，无可用 ancestor 时回退 Project Root。新 View 不含当前 focus 时 SHALL 使用该 View 默认 root；新组合没有差异时 SHALL 显示空差异状态而不修改选择。没有可用图片 snapshot 时 SHALL 沿用默认导出行为。

          点击无法解析的本地文档引用、当前所选模型中不存在的目标或无 Contract 的目标时，Web SHALL 在正文附近显示“无法定位引用目标”，保留当前页面，不跳入无效 diagram 路由。目标 Contract 存在而标题 fragment 不存在时 SHALL 打开目标正文并提示未找到定位位置；该反馈为界面提示。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 系统 SHALL 通过以下验收案例验证本 Contract 的承诺。
        acceptanceCases:
          - name: 启动边界：项目根发现与无项目失败：项目根向上发现
            body: |-
              - 用户从 `.xirang/changes/some-change/` 等子目录运行 `xirang view`
              - CLI 沿父目录向上查找最近包含 `.xirang/` 的目录作为项目根
              - 使用该项目根的 Formal source 与 active changes
          - name: 启动边界：项目根发现与无项目失败：未找到项目
            body: |-
              - 用户在不包含 `.xirang/` 的目录运行 `xirang view`
              - CLI 报错："未找到 Xirang 项目"
              - 以非零状态退出且不启动服务器
          - name: 支持分层语义浏览：下钻 Full Model 或 Authored View
            body: |-
              - 用户在 Full Model 或 Authored View Selection 中进入具有 children 的 Element
              - Browser 保持当前 View Selection，更新 focus、runtime projection、breadcrumb 与导航历史
          - name: 支持分层语义浏览：浏览 Element 详情
            body: |-
              - 用户选择没有 children 的 Element
              - Browser 展示其声明、Contract、Relationships 与 refinement context
              - 不创建新的 View identity 或空 route
          - name: 支持分层语义浏览：在 Change 中导航层级
            body: |-
              - 用户在活动 Change 的 Full Model 中下钻
              - breadcrumb 呈现当前层级，点击 ancestor 更新 focus
              - 缺少原生标题时使用当前视图名称，而不是 `Untitled View`
          - name: 保持 Authored View 声明视角：浏览 Authored View 子树
            body: |-
              - 用户在 Authored View 中 focus 或展开具有 children 的 Element
              - Browser 只显露该 View 选择闭包内且未被 `exclude` 剪除的 descendants
              - Authored View 文件保持不变
          - name: 保持 Authored View 声明视角：切换后呈现声明边界内内容
            body: |-
              - 用户从 Model View 切换到 Authored View
              - 投影只呈现该 View 选择闭包内的 Elements，边界外 Elements 不呈现
              - 初始 focus 为该 View 的根 Element，不引用 View 外 Element
          - name: 保持 Authored View 声明视角：在 Authored View 内就地展开
            body: |-
              - 用户在 Authored View 内就地展开选择闭包内的 Element
              - Browser 以与 Model View 一致的方式呈现其 children
          - name: 保持 Authored View 声明视角：在 Authored View 内显示 focus breadcrumb
            body: |-
              - 用户在 Authored View 内下钻到闭包内 Element
              - focus breadcrumb 以该 View 根为起点呈现路径
              - 路径在该 View 边界处截断，不包含 View 外祖先
          - name: focus 失效时确定性回退：Change 更新移除当前 focus
            body: |-
              - 用户正在 Change-derived View 中浏览的 Element 被更新后的 Semantic Delta 移除
              - Browser 选择最近仍存在的 ancestor、更新布局和 breadcrumb，且旧请求不得恢复已移除 focus
          - name: focus 失效时确定性回退：Candidate 更新移除当前 focus
            body: |-
              - 用户正在 Candidate 目标模型中浏览的 Element 被更新后的 Candidate 移除
              - Browser 选择最近仍存在的 Candidate ancestor、更新布局和 breadcrumb，且旧 source 内容不得恢复已移除 focus
          - name: URL 编码导航状态并响应浏览器前进后退：下钻与 breadcrumb 跳转
            body: |-
              - 用户下钻 Element 或点击 breadcrumb ancestor
              - Browser 将新 focus 写入 URL 并新增历史步
              - 浏览器后退恢复先前 focus 与 projection
          - name: URL 编码导航状态并响应浏览器前进后退：控件变化
            body: |-
              - 用户改变 View Selection、Model Selection 或 Presentation Mode
              - Browser 将对应 `view`、`model` 或 `mode` 写入 URL
              - 一次用户操作只形成一个历史步
          - name: URL 编码导航状态并响应浏览器前进后退：expanded 不进入 URL
            body: |-
              - 用户就地展开任意数量的 Elements
              - URL 不增加 expanded identities
              - 前进后退可通过 history state 恢复，刷新后使用当前 focus 的默认折叠状态
          - name: URL 编码导航状态并响应浏览器前进后退：深链恢复
            body: |-
              - 用户直接打开携带有效 `view`、`model`、`mode` 或 `focus` 的 URL
              - Controller 建立对应合法状态
              - 不存在的 identity 触发确定性默认回退而不是空白画布
          - name: focus breadcrumb 可拖动：拖动 breadcrumb
            body: |-
              - 用户按住 breadcrumb 拖动手柄并在 diagram 容器内移动指针
              - breadcrumb 跟随指针移动
              - diagram 视图 SHALL NOT 随之平移或缩放
          - name: focus breadcrumb 可拖动：breadcrumb 按钮仍可导航
            body: |-
              - 用户点击 breadcrumb 内的元素按钮
              - 对应元素成为 focus
              - 该点击 SHALL NOT 启动拖动
          - name: 提供当前 view 的层级树导出：导出当前 view 层级树
            body: |-
              - 用户从导出菜单选择层级树导出
              - 打开层级树导出页，内容为当前 view 的元素层级树
              - 根节点为当前 view 的根元素，子孙按父子关系嵌套
          - name: 提供当前 view 的层级树导出：树仅含当前 view 元素
            body: |-
              - 当前 view 只呈现模型的一部分元素
              - 层级树 SHALL 只包含该 view 呈现的元素及其层级
              - SHALL NOT 混入 view 之外的模型元素
          - name: 层级树多格式与字段选择：切换导出格式
            body: |-
              - 用户在层级树导出页选择纯文本、Markdown 或 JSON 格式
              - 内容按所选格式重新渲染
              - 复制与下载的文件扩展名与所选格式一致（`.tree.txt`/`.tree.md`/`.tree.json`）
          - name: 层级树多格式与字段选择：选择每行字段
            body: |-
              - 用户勾选 `title`、`fqn` 与 `kind` 字段
              - 文本与 Markdown 的每行按选中字段组合呈现
              - 未选中的字段不出现在行内容中
          - name: 层级树多格式与字段选择：JSON 输出全字段
            body: |-
              - 格式为 JSON
              - 输出为嵌套 JSON，每个节点包含 `title`、`fqn`、`kind` 与 `children`
              - 不受字段选择影响
          - name: 图片导出所见即所得：导出聚焦且就地展开的 Authored View
            body: |-
              - 用户在 Authored View Selection 中 focus 并展开部分后代后导出 PNG 或 JPG
              - 导出节点和 edges 与屏上 projection 一致
              - 不包含三个控制器或 breadcrumb
          - name: 图片导出所见即所得：导出 Complete with diff
            body: |-
              - 用户在 `complete-with-diff` 中导出 PNG 或 JPG
              - 导出图片保留业务 presentation、diff overlay 与 REMOVED ghosts
          - name: 图片导出所见即所得：无前置 snapshot
            body: |-
              - 用户直接打开导出页且没有交互 Browser 写入的 snapshot
              - 导出回退到既有默认行为且不产生错误
          - name: 文件类导出保持完整模型结构：导出 dot/mmd/puml/d2/Draw.io 文件
            body: |-
              - 用户在聚焦并就地展开后导出 dot、d2、mmd、puml 或 Draw.io
              - 导出内容为完整模型结构，包含全部 Elements 与其层级，与当前 focus 和就地展开无关
          - name: 文件类导出保持完整模型结构：导出层级树
            body: |-
              - 用户在聚焦后导出层级树
              - 树包含当前 source 的完整模型层级，而非仅当前 focus 视图
          - name: 提供三维独立控制：三维独立切换
            body: |-
              - 用户改变 Model Selection、View Selection 或 Presentation Mode
              - 另外两个维度的选择保持不变
              - 新的组合状态立即生成对应 projection
          - name: 提供三维独立控制：Candidate 提供三态 Mode
            body: |-
              - Model Selection 为 active Candidate
              - Presentation Mode 控件列出 `complete`、`complete-with-diff` 与 `diff-only`
              - 默认为 `complete`
          - name: 协调 View Selection 运行时状态：切换到仍包含当前 focus 的 Authored View
            body: |-
              - 当前 focus 与部分 expanded Elements 仍属于新 Authored View 的选择边界
              - Browser 保留 focus 与仍有效的 expanded Elements
              - 使用新 projection key 重新布局
          - name: 协调 View Selection 运行时状态：切换后 focus 不可用
            body: |-
              - 当前 focus 不在新选择中或被 `exclude` 剪除
              - Browser 回到新 View 默认 root
              - 被排除或不可达的 expanded Elements 不得重新出现
          - name: 协调 View Selection 运行时状态：当前 Model 在新 View 中无差异
            body: |-
              - 保留的非 baseline Model Selection 与新 View Selection 没有交集
              - Browser 显示明确的空差异状态
              - 不自动修改 View、Model 或 Mode
          - name: 静态渲染不呈现交互式 Browser Chrome：导出当前 projection
            body: |-
              - 用户从交互 Browser 导出 PNG 或 JPG
              - 图片包含当前 projection 内容
              - 不包含 View、Change、Mode 控件、breadcrumb 或 diagnostics chrome
          - name: 首页提供 Candidate 与活动 Change 快速入口：点击 Candidate 卡片
            body: |-
              - 用户在首页点击 Candidate 入口卡片
              - Browser 以 `model=candidate` 状态打开，URL 不含 `mode`
              - Model Selection 显示 Candidate，Mode 为 `complete`
          - name: 首页提供 Candidate 与活动 Change 快速入口：点击活动 Change 卡片
            body: |-
              - 用户在首页点击一个活动 Change 卡片
              - Browser 以 `model=change:<name>&mode=diff-only` 状态打开
              - View Selection 保持 Full Model
          - name: 首页提供 Candidate 与活动 Change 快速入口：首页与面板计数一致
            body: |-
              - 一个 Change 含一条 MODIFIED Section，但没有 Element Declaration entry
              - 首页卡片与面板均计为 Sections `~1`，不增加 Elements 计数
              - 该 Section 的宿主仍可在修改节点列表中定位
          - name: 切换 View、Model 或 Mode 后自动适配视口：切换 View 后适配
            body: |-
              - 用户在交互式 Browser 中切换 View Selection
              - 新 projection 应用后视口自动缩放并居中
              - 该 projection 的全部内容完整可见
          - name: 切换 View、Model 或 Mode 后自动适配视口：切换 Model 后适配
            body: |-
              - 用户切换 Model Selection
              - 新 projection 应用后视口自动缩放并居中
              - 该 projection 的全部内容完整可见
          - name: 切换 View、Model 或 Mode 后自动适配视口：切换 Mode 后适配
            body: |-
              - 用户切换 Presentation Mode
              - 新 projection 应用后视口自动缩放并居中
              - 该 projection 的全部内容完整可见
          - name: 切换 View、Model 或 Mode 后自动适配视口：快速入口进入后适配
            body: |-
              - 用户通过首页快速入口卡片以 `view`/`model`/`mode` 状态打开单一 route
              - 首个 projection 应用后视口自动缩放并居中
              - 该 projection 的全部内容完整可见
          - name: 切换 View、Model 或 Mode 后自动适配视口：下钻与就地展开不触发适配
            body: |-
              - 用户下钻 focus 或就地展开后代
              - 视口保持用户当前位置
              - 不自动缩放或居中
          - name: 呈现 Model 目标与差异：Complete 模式
            body: |-
              - 用户使用 `complete`
              - baseline 呈现当前模型，非 baseline Model 呈现其目标模型
              - 不添加 diff overlay
          - name: 呈现 Model 目标与差异：Complete with diff 模式
            body: |-
              - 用户使用 `complete-with-diff`
              - Browser 呈现该 Model 的 target projection
              - 可见节点与边叠加 ADDED、MODIFIED 与 REMOVED 差异标记
              - REMOVED elements 不属于 target projection，不在该模式中呈现
          - name: 呈现 Model 目标与差异：Diff only 模式
            body: |-
              - 用户使用 `diff-only`
              - Browser 仅保留 changed objects、必要 ancestors、Relationship endpoints 与 removed ghosts
              - unchanged context 不计入 diff counts
          - name: 呈现 Model 目标与差异：浏览 Candidate 默认目标态
            body: |-
              - 用户以 `model=candidate` 打开
              - Browser 呈现 Candidate 目标模型，Mode 为默认 `complete`，无差异标记
          - name: 提供可收起的交互式缩略图：在桌面使用缩略图
            body: |-
              - 用户在交互式 Browser 浏览一个较大的 projection
              - minimap 呈现节点与当前视口，用户可平移、缩放或收起 minimap
          - name: 提供可收起的交互式缩略图：窄屏与静态呈现
            body: |-
              - 用户在窄屏打开 Browser
              - minimap 默认隐藏，仍可通过开关展开
              - 静态预览与图片导出不包含 minimap 或开关
          - name: 正文跨 View 阅读证据
            body: |-
              - 当前页面为 `/view/full-model/?view=scenario`，正文含 `[ftape 驱动迁移案例](ftape-linux-timing.md)`，当前所选模型存在目标 Contract，但当前 View 不含该证据 Element。
              - 点击 SHALL 打开 `ftape-linux-timing` 的 Contracts，保持当前 Model、View、Mode、focus 与图形视口；不访问 `/view/full-model/ftape-linux-timing.md`，源 Markdown 保持原样。
          - name: 正文标题定位与失败反馈
            body: |-
              - 目标 Contract 存在且 fragment 对应标题存在时，点击 SHALL 在正文加载后定位到该标题。
              - 目标正文存在而标题缺失时 SHALL 打开正文并提示未找到定位位置。
              - 本地引用目标不存在、无法解析或无 Contract 时 SHALL 在正文附近显示“无法定位引用目标”，保留当前页面，不进入无效 diagram 路由。
          - name: 当前模型内的证据阅读
            body: |-
              - Semantic Model、Candidate 或 Change 中的同一目标 identity 有不同正文，用户正在其中一个 Model Selection 阅读。
              - 点击有效本地引用 SHALL 打开当前所选模型的目标正文并保持该选择；外部网页引用保持正常行为。
      - name: 提供可收起的交互式缩略图
        body: |-
          Web SHALL 在交互式 diagram 中提供可收起的 minimap，展示当前 projection 的节点分布与当前视口，并允许通过 minimap 平移和缩放画布。变化节点 SHALL 使用对应操作颜色，未变化节点 SHALL 使用中性灰色，容器 SHALL 使用透明填充以保留子节点辨识度；缩略图背景 SHALL 跟随明暗主题。

          窄于或等于 48em 的视口 SHALL 默认隐藏 minimap，并提供展开按钮；其他视口默认显示。minimap 与其开关 SHALL NOT 出现在静态预览或 PNG/JPG 导出中。
        acceptanceCases: []
  element:workspace-init-update:
    declaration:
      identity: workspace-init-update
      kind: capability-specification
      parent: project-tooling-configuration
      title: 工作区初始化与更新
      definition: 工作区初始化与更新是 CLI 中初始化和更新息壤工作区的能力。它通过 `xirang setup` 与 `xirang update` 创建或保留 `.xirang` durable workspace、安装固定 Agent workflow 集合、刷新受管 Agent surfaces，并维护配置默认值与退役 workspace 的迁移。
    sections:
      - name: Scope and Non-goals
        body: 工作区初始化与更新 SHALL 建立并维护 durable workspace、项目配置及所选工具的受管工作面，区分首次创建和已有工作区维护。它不从项目证据推断 Candidate 语义，也不将初始化声明为 Project Build 完成。
        acceptanceCases: []
      - name: Business Logic
        body: |-
          setup SHALL 创建或保留 .xirang durable core、模型四分区骨架、changes、references 和项目配置；新配置含 configVersion 基线及字段说明。已有模型、配置和用户内容保持，用户明确选择工具后刷新对应工作面。

          setup/update SHALL 交付固定六阶段 skills：propose、explore、apply、archive、build、snack，连同 common、适用内部角色及 references。工具检测和适配以显式元数据与受管 skills 为依据。非交互 setup 使用明确 supported --tools；跨平台操作使用路径 API。

          只有 setup SHALL 创建项目配置。update 只处理已有、可解析且版本合法的 .yaml 或 .yml，优先 .yaml；完整迁移链预检后执行最近 10 次操作支持范围内的迁移，全部成功后原子写回内容和版本。按明确清单补必要结构/说明及清理内容，保护用户值、注释、排版，报告实际修改，重复 update 不重复修改或报告。

          受管工作面按当前模板同步，必要数据写 stdout，具体警告/错误和必要生效引导写 stderr，无必要结果的成功操作保持静默。受管清理按明确名单与所有权依据保留用户内容。对明确支持迁移的非活动 workspace，用户确认后完整移动到 .xirang/history/legacy-<timestamp>/ 并以 manifest 记录原始相对路径，运行时使用当前活动路径。
        acceptanceCases: []
      - name: Edge Cases and Exception Handling
        body: |-
          无工作区的 update SHALL 失败并指引 setup，不创建部分 workspace。非交互 setup 缺少合法 tools 选择时报告可操作错误。项目配置缺失、损坏或版本不可用时诊断并保留，不恢复或猜测版本；链不全、超窗口或执行失败不保留部分迁移。

          超窗口 SHALL 报告当前、目标及最低起始版本，由用户先用旧 CLI 分段中转。用户拒绝非活动 workspace 迁移时 setup/update 失败，不删除或部分移动该目录。文件权限/写入错误须定位路径；用户文件不因名字相同而成为清理对象。
        acceptanceCases: []
      - name: Key Acceptance Cases
        body: 以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。
        acceptanceCases:
          - name: 首次与已有项目
            body: 新项目 setup 创建四分区、配置、changes/references 和所选工作面；已有项目再次 setup 保留模型及用户配置，不推断项目 Elements 或 Contracts。
          - name: 非交互与跨平台
            body: 无 prompts 环境显式传 supported --tools 可完成初始化；无效工具值失败。Windows/POSIX 的逻辑目录与生成内容一致。
          - name: 十步迁移边界
            body: 目标 15、保留 5→6 至 14→15 时，版本 5 可成功升至 15；版本 3 保持原样并提示旧 CLI 中转；版本 15 不重复迁移。
          - name: 缺失配置与重复更新
            body: 删除配置后 update 不创建文件；已有配置成功更新后再次 update 无重复清理或无意义成功回执。
          - name: 非活动工作区确认
            body: 支持迁移的 workspace 在用户确认后完整进入 history 且 manifest 记录原路径；用户拒绝时命令失败、原目录完整不变。
  relationship-kind:constrains:
    identity: constrains
    body: ""
  relationship-kind:consumes:
    identity: consumes
    body: ""
  relationship-kind:invokes:
    identity: invokes
    body: ""
  relationship-kind:precedes:
    identity: precedes
    body: ""
  relationship-kind:produces:
    identity: produces
    body: ""
  relationship-kind:responsible-for:
    identity: responsible-for
    body: "`responsible-for` 从 Participant 或工作身份指向其承担职责的 Activity 或 Stage。该关系表示职责关联，不表示 source 独占或独自执行 target，也不转移用户、CLI 或其他 Participants 在该过程中的职责。"
  relationship-kind:supports-presentation:
    identity: supports-presentation
    body: "`supports-presentation` 从 Interaction Surface 指向其支持的 View Presentation，表示该交互界面能够通过目标呈现方法向用户传达 Views。该关系不表示排他归属，也不改变 View 的组成方式、呈现视角或规范性依据。"
  relationship-kind:validates:
    identity: validates
    body: ""
  "relationship:agent\0invokes\0deterministic-operations":
    source: agent
    kind: invokes
    target: deterministic-operations
  "relationship:apply\0consumes\0semantic-delta":
    source: apply
    kind: consumes
    target: semantic-delta
  "relationship:apply\0precedes\0review":
    source: apply
    kind: precedes
    target: review
  "relationship:apply-role\0responsible-for\0apply":
    source: apply-role
    kind: responsible-for
    target: apply
  "relationship:archive-role\0responsible-for\0change-closure":
    source: archive-role
    kind: responsible-for
    target: change-closure
  "relationship:change-closure\0consumes\0semantic-delta":
    source: change-closure
    kind: consumes
    target: semantic-delta
  "relationship:change-closure\0invokes\0deterministic-operations":
    source: change-closure
    kind: invokes
    target: deterministic-operations
  "relationship:change-closure\0produces\0semantic-model":
    source: change-closure
    kind: produces
    target: semantic-model
  "relationship:change-formation\0consumes\0semantic-model":
    source: change-formation
    kind: consumes
    target: semantic-model
  "relationship:change-formation\0precedes\0change-implementation":
    source: change-formation
    kind: precedes
    target: change-implementation
  "relationship:change-formation\0produces\0change":
    source: change-formation
    kind: produces
    target: change
  "relationship:change-implementation\0consumes\0change":
    source: change-implementation
    kind: consumes
    target: change
  "relationship:change-implementation\0precedes\0change-closure":
    source: change-implementation
    kind: precedes
    target: change-closure
  "relationship:change-realization\0consumes\0change":
    source: change-realization
    kind: consumes
    target: change
  "relationship:cli\0supports-presentation\0text-presentation":
    source: cli
    kind: supports-presentation
    target: text-presentation
  "relationship:delivery-validation\0validates\0framework-identity":
    source: delivery-validation
    kind: validates
    target: framework-identity
  "relationship:design-exploration\0consumes\0confirmed-design-record":
    source: design-exploration
    kind: consumes
    target: confirmed-design-record
  "relationship:design-record\0produces\0confirmed-design-record":
    source: design-record
    kind: produces
    target: confirmed-design-record
  "relationship:deterministic-operations\0consumes\0change":
    source: deterministic-operations
    kind: consumes
    target: change
  "relationship:deterministic-operations\0consumes\0confirmed-design-record":
    source: deterministic-operations
    kind: consumes
    target: confirmed-design-record
  "relationship:deterministic-operations\0consumes\0semantic-model":
    source: deterministic-operations
    kind: consumes
    target: semantic-model
  "relationship:deterministic-operations\0produces\0confirmed-design-record":
    source: deterministic-operations
    kind: produces
    target: confirmed-design-record
  "relationship:deterministic-operations\0validates\0semantic-delta":
    source: deterministic-operations
    kind: validates
    target: semantic-delta
  "relationship:deterministic-operations\0validates\0semantic-model":
    source: deterministic-operations
    kind: validates
    target: semantic-model
  "relationship:explore\0invokes\0deterministic-operations":
    source: explore
    kind: invokes
    target: deterministic-operations
  "relationship:explore\0precedes\0propose":
    source: explore
    kind: precedes
    target: propose
  "relationship:explore-role\0responsible-for\0explore":
    source: explore-role
    kind: responsible-for
    target: explore
  "relationship:framework-identity\0constrains\0workspace-init-update":
    source: framework-identity
    kind: constrains
    target: workspace-init-update
  "relationship:metamodel\0constrains\0hierarchical-elements":
    source: metamodel
    kind: constrains
    target: hierarchical-elements
  "relationship:metamodel\0constrains\0relationships":
    source: metamodel
    kind: constrains
    target: relationships
  "relationship:neovim\0consumes\0cli":
    source: neovim
    kind: consumes
    target: cli
  "relationship:neovim\0supports-presentation\0text-presentation":
    source: neovim
    kind: supports-presentation
    target: text-presentation
  "relationship:optimization\0consumes\0change":
    source: optimization
    kind: consumes
    target: change
  "relationship:optimizer\0responsible-for\0optimization":
    source: optimizer
    kind: responsible-for
    target: optimization
  "relationship:post-propose-validation\0invokes\0deterministic-operations":
    source: post-propose-validation
    kind: invokes
    target: deterministic-operations
  "relationship:project-build-role\0responsible-for\0semantic-model-build":
    source: project-build-role
    kind: responsible-for
    target: semantic-model-build
  "relationship:propose\0consumes\0confirmed-design-record":
    source: propose
    kind: consumes
    target: confirmed-design-record
  "relationship:propose\0invokes\0deterministic-operations":
    source: propose
    kind: invokes
    target: deterministic-operations
  "relationship:propose\0precedes\0apply":
    source: propose
    kind: precedes
    target: apply
  "relationship:propose-role\0responsible-for\0propose":
    source: propose-role
    kind: responsible-for
    target: propose
  "relationship:quality\0validates\0change-implementation":
    source: quality
    kind: validates
    target: change-implementation
  "relationship:review\0consumes\0change":
    source: review
    kind: consumes
    target: change
  "relationship:review\0precedes\0optimization":
    source: review
    kind: precedes
    target: optimization
  "relationship:review\0validates\0change-implementation":
    source: review
    kind: validates
    target: change-implementation
  "relationship:reviewer\0responsible-for\0review":
    source: reviewer
    kind: responsible-for
    target: review
  "relationship:semantic-delta\0constrains\0apply":
    source: semantic-delta
    kind: constrains
    target: apply
  "relationship:semantic-model-build\0consumes\0confirmed-design-record":
    source: semantic-model-build
    kind: consumes
    target: confirmed-design-record
  "relationship:semantic-model-build\0invokes\0design-record":
    source: semantic-model-build
    kind: invokes
    target: design-record
  "relationship:semantic-model-build\0produces\0semantic-model":
    source: semantic-model-build
    kind: produces
    target: semantic-model
  "relationship:snack\0invokes\0deterministic-operations":
    source: snack
    kind: invokes
    target: deterministic-operations
  "relationship:snack\0precedes\0quality":
    source: snack
    kind: precedes
    target: quality
  "relationship:snack-role\0responsible-for\0snack":
    source: snack-role
    kind: responsible-for
    target: snack
  "relationship:user\0constrains\0agent":
    source: user
    kind: constrains
    target: agent
  "relationship:web\0supports-presentation\0visual-presentation":
    source: web
    kind: supports-presentation
    target: visual-presentation
-->
