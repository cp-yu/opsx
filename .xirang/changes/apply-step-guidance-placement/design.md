## Context

Apply Skill 正文由开头、Flow Outline、Preparation（约 5,100 字）、Quality Coordinator（约 1,500 字）、保证检查片段与 Implementation Discipline（约 10,300 字）和 Stage handoff 决策表（约 800 字）组成，生成后为 20,206 字符。11-28 的 `2b0c429e` 把原 `apply-step-1-preparation.md` 移回正文，属于“进入即需要”的正确归位；之后持续增量使正文逼近并超过 20,000 字符。与 references 的重复约占 10–12%，集中在 Quality Coordinator；其余多为只在某一步才需要、却每次都读入的内容。

`skill-generation` 已规定“同一阶段内后续步骤或特定条件才需要的内容拆为 reference”，但其 Apply 分配仍把实施纪律放在正文。`agent-workbench-projection` 已规定每个 workflow SKILL.md 不超过 20,000 字符。

## Goals / Non-Goals

**Goals:**
- Apply Skill 正文只保留进入即需要的内容，从任一步骤续做都不读入无关步骤的规则。
- 生成的 Apply Skill 回到 20,000 字符以内，且长度测试恢复为 20,000。
- 每条规则只在一处维护；移动内容时不改变规则含义。

**Non-Goals:**
- 不调整其他阶段 Skill。
- 不统一全仓库中小写 “change” 实指 Xirang Change 的约 30 处写法，另行处理。
- 不修改 Apply 的授权、记录覆盖、隔离、Review、Opt、Seal 等门禁本身。

## Decisions

### D1. 放置规则按“何时需要”划分

进入阶段即需要的内容放 Skill 正文；同一阶段内到某一步骤或某一条件才需要的内容放 reference，即使该步骤每次必经。Skill 中只保留触发条件与读取路径。不按长度切分。

备选：按“是否每次都执行”划分。未采用：实施纪律每次实施都执行，但从 Review、Opt、Seal 续做时完全不需要，留在正文会占用注意力。

### D2. Apply 正文与 reference 的分配

| 位置 | 内容 | 读取时机 |
|---|---|---|
| Skill 正文 | 开头、Flow Outline、Preparation、Quality Coordinator | 进入 Apply 即读 |
| `apply/implementation.md`（新增） | `{{contract-behavior-guidance}}` 片段 + Implementation Discipline | 实施循环首次编辑或修正前；Step 3 送审前保证检查 |
| `apply/repeated-failure.md`（新增） | “同一保证修正后再次失守”的三段处理 | 自查或 Review 发现同一保证修正后再次失守，再次编辑前 |
| `apply/output.md` | 原 Stage handoff 决策表与工具中立的 Archive 指引 | Step 6 |

reference 同样支持片段展开，保证检查片段随实施纪律一起移动，且仍位于 Implementation Discipline 之前（与 `agent-prompt-guidance` 的取得顺序一致）。Apply skill frontmatter 的 `references` 增加两份新文件。

备选：“再次失守”并入 `debugging/diagnosis.md`。未采用：该文件由 Apply 与 Reviewer 共用，再次失守涉及主 Agent 调整修正策略与向用户给出选项，Reviewer 不做修正；且普通诊断每次多读约 1.5K。备选：作为 `implementation.md` 一节。未采用：再次失守是条件触发，放入会让每次实施多读。

### D3. 已确认的措辞

**Flow Outline 第 3 项开头新增：**

> 3. Implementation loop — before the first edit or correction, read `.xirang/references/apply/implementation.md`. Process all pending goals and Required Corrections until they are complete. …（其余原文不变）

一句覆盖首次编辑与处理 Required Corrections 两个触发点；同一上下文按 common 复用规则不重复读取。

**授权后推进规则移到 Preparation 第 5 项**，紧接 “Selecting Apply or confirming the design is not implementation authorization.” 之后，措辞逐字保留：

> Once implementation is authorized, carry the flow through Step 6, including after completing a user-requested adjustment. Report progress alongside your next action, not as a standalone reply; a reply without a tool call ends your turn. End the turn only when a user decision is required, a gate blocks, you are waiting for a delegated child that will resume this session, or Step 6 output is complete.

不放回 Flow Outline（现有测试要求大纲只含步骤行），不放入 `implementation.md`（从 Review/Opt/Seal 续做时不读取）。

**Quality Coordinator 整段替换为：**

> Main owns Review scope and consolidation, Opt authorization and follow-up, boundary decisions and final verification, judged from actual code and evidence. `xirang-reviewer` independently assesses committed checkout HEAD in a fresh context; its instructions stay read-only though its tool permissions match yours. `xirang-optimizer` discovers, implements and tests only within its delegation. The CLI records and validates Quality data; it does not choose work or judge quality. Wait for complete child responses; a slow child has not failed, and terminating one requires asking the user.

删除内容的承载位置：Review 委派与合并 → `quality/review.md`；Opt 基线、授权、提交、累计 Review → `quality/optimization.md`；Seal → `quality/seal.md`；Optimizer 报告内容 → Optimizer 自身指令；Step 3/4/5 归属 → Flow Outline；中断 Opt 恢复 → Flow Outline 第 1 步与 `quality/recovery.md`；CLI 字段 → `quality/cli.md`。

**`quality/review.md`：** “Complete the guarantee check in Implementation Discipline before delegating.” 改为 “Before delegating, read `.xirang/references/apply/implementation.md` if not already available and complete its guarantee check.” 直接从 Step 3 进入时读取整份文件；保证检查条目分散于实施纪律且实施时也要用，不单独拆分。

**`implementation.md` 中的再次失守触发句：**

> If your own check or a Review finds the same guarantee broken after a correction, read `.xirang/references/apply/repeated-failure.md` before editing again.

三段原文逐字搬入 `repeated-failure.md`，唯一例外是 “before making another change” 改为 “before editing again”。

**“change” 改为 “edit”（只改语境中可能被读作 Xirang Change 的名词用法）：**

| 位置 | 原文 | 改后 |
|---|---|---|
| 原实施纪律（搬入 `repeated-failure.md`） | before making another change | before editing again |
| `quality/review-findings.md` | a later change broke it | a later edit broke it |
| `agents/optimizer.md` | Structural signals alone do not justify a change. | Structural signals alone do not justify an edit. |
| `quality/optimization.md` | even if a change reverted earlier work | even if an edit reverted earlier work |

动词用法与 `full-change`、`--change`、`<change-name>` 不改。

### D4. Apply 交接决策表移入 output.md

决策表三行规则不变，整体移入 `apply/output.md`，原 “Follow `xirang-apply-change#stage-handoff`” 改为本地表。`tool-invocation-references` 改为 Apply 以 `apply/output.md` 中的表为唯一规则来源；Propose 的表仍在其 Skill。

交接提示统一写在 `apply/output.md`：仅提示调用 `xirang-archive-change` skill，保留可见的 `<change-name>`；无需另列通过自然语言发起归档的路径。共享 reference 不接受 invocation 标记，也不按工具复制；不改生成器或其他入口的转换。备选：只移动表并将原工具专属示例留在 Skill。未采用（用户裁定）：明确 skill 名已足够。

### D5. 长度上限

`test/helpers/guidance-length.ts` 的 `MAX_SKILL_CHARACTERS` 恢复为 20,000，与 `agent-workbench-projection` 一致。测试从实际工具同步产物读取完整文件并按 Unicode 码点计数，包括当前包版本、frontmatter 和受管 reference 标记；reference 上限保持 12,500。

### D6. 续做时的读取边界

准备期间用 Quality 状态选择入口，不提前读取后续步骤指引；完成 Change、记录、制品、语义、隔离和证据适用性检查后才读所选步骤。仅缺 Seal 时允许当前步骤的依赖，成功后读输出，不读未执行的实施、Review 或 Opt 指引。处理 Review findings 时若发现同一保证在修正后再次失守，在修正或提出覆盖裁定之前读取原恢复规则。

### Test Maintenance

- 删除将实施纪律锁定于逐字散文的断言；保留协议标记与已退役规则的断言。用入口和场景核对触发条件、先后顺序及行为。
- Apply skill reference 数量断言由 16 改为 18；配置工具时交付的共享 reference 数量由 43 改为 45；无工具交付 15 份不变。
- Apply 交接决策表定位断言由 `xirang-apply-change#stage-handoff` 改为 `apply/output.md` 中的表；全新安装核对同一份工具中立的归档提示及可见参数，不再要求 Apply Skill 渲染各工具的 Archive 快捷命令。Propose 的定位与渲染验证不变。
- 按项目规则，提示词只为协议记号、失败关闭门禁、禁止操作和明确退役的记号保留精确文本断言，不为说明性散文、标题顺序或示例措辞新增持久测试。

### One-time Verification

使用项目级 `.pi/skills/harness-optimization-methodology/`，模型固定 `llmgw/gpt-6.2-sol`，只运行新版，以实际文件读取判定：

1. 新进入 Apply 实施一个小目标：首次编辑前读取 `apply/implementation.md`。
2. 从 Seal 续做（Review 与 Opt 已完成）：准备通过后才读取 Seal 指引；不读取实施、Review 或 Opt 指引；完成 Seal 后输出标准 skill 入口而不执行归档。

复审后复用上述两个合格轨迹，不重跑。最多补四个同模型隔离场景：仅 Opt 续做（准备通过后才读 Opt）；首次待修正及 Review 再次失守（编辑前读实施与再次失守指导）；直接从 Review 续做（送审前读实施指导）；已有默认归档授权（Seal 有效时进入 Archive，不再次询问）。缺 Seal 的默认归档拒绝另以真实 CLI 验证。模型不可用时报告证据缺口，不换模型。不运行旧版对照，不使用 CI。

模型行为验收以以上六条隔离轨迹为限，不另跑。保留所有指导规则；同会话第二次修正时复用、首次 Review 失败不加载重复失守指引、实施自查发现再次失守，以及未验证改动导致旧证据不能直接用于 Seal，均不声称已有实际模型轨迹。

## Risks / Trade-offs

- [模型在实施前未读取 `implementation.md`，TDD、保证清单与 Review 门禁静默失效，测试不会失败] → Flow Outline 在实施循环入口写明读取时机，写法与 Step 3–6 一致；One-time Verification 场景 1 直接观察首次编辑前是否读取。
- [从 Seal 续做时仍读入实施纪律，拆分没有带来注意力收益] → One-time Verification 场景 2 观察不读取。
- [直接从 Step 3 重新验证时为保证检查读入整份 `implementation.md`] → 接受；该入口少见，单独拆分保证检查会让每次实施读取两份文件。
- [授权后推进规则随实施纪律移走，续做时失效] → 规则放在每次进入都执行的 Preparation 第 5 项。
