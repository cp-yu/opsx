---
entity: element-declaration
identity: skill-generation
kind: capability-specification
parent: agent-workbench-projection
title: 公共与阶段 Skill 交付
definition: 公共与阶段 Skill 交付是息壤工作指导面向用户 Agent 的投影契约。它独立承载 common 与六个阶段的入口、内容分工、配置和语义读取、按需指导、阶段行为及合法 frontmatter；共享生成与同步由工作面整体负责，内部角色和专项 reference 的完整内容由各自交付能力承担。
---

## Specification

### Section: Scope and Non-goals

公共与阶段 Skill 交付 SHALL 提供 common 及六个用户阶段的合法 skill 制品、入口和工作指导，组织公共依赖、阶段行为及按需协议。内部角色完整定义和专项 reference 内容由对应交付能力承担；共享同步与工具适配由工作面整体负责。

### Section: Business Logic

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

### Section: Edge Cases and Exception Handling

指导 SHALL 对实际缺口采用下列边界：缺少 context 不制造要求，查询失败报告且不伪称成功，不引入监听；无法读取配置选中的分解方法时停止结构工作，不替换方法。模型缺失/无效时，只读探索可声明限制并使用部分证据，编译或写入语义的工作不得视为空完整模型。

来源或目标变化、相关 drift、状态未知及上下文丢失 SHALL 触发所需当前依据重读；普通阶段复用不取消 Record、模型、配置、Git 或 Quality 检查。读取输出被截断时缩小或分批取得缺失内容，不能当作完整证据。缺少实质用户决策时停在适用确认点，已进入阶段不代表获得决定授权。生成 frontmatter 含特殊字符时必须仍可解析，不能以表面无引号文本假定正确。

### Section: Key Acceptance Cases

以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。

#### Acceptance Case: 双向入口不循环

只加载 common 后说“进入 Explore”：加载 Explore。直接加载 Explore 且 common 缺失：补读 common 后继续 Explore，不重新路由或要求用户手动补调。

#### Acceptance Case: 阶段复用与新 Agent

同项目从 Explore 到 Propose，公共指导仍有效则只补新增需求；fresh Reviewer 独立取得自己的公共依据，保持只读角色。

#### Acceptance Case: 配置按需消费

进入 Explore 后读取 context，不无条件加载 Apply 隔离或 Archive Git；用户请求修改配置才加载 edit reference。

#### Acceptance Case: 分解方法与缺口

Contract-only 修改不读分解方法；结构工作取得配置路径后文件不可读，则停止该工作；用户创建方法时加载编写指南并保存独立项目文件。

#### Acceptance Case: 渐进模型读取

impact 返回多个身份时，只 query 当前判断需要的完整语义；整体上下文丢失时恢复 outline，输出截断时取得缺失内容，不用旧摘要补猜。

#### Acceptance Case: Snack 证据和条件调和

仅有 staged 变更时也能定位影响；制品与实现、模型一致时不重写，缺失语义时形成 Delta；任一情形都不生成 tasks.md。

#### Acceptance Case: 合法 Frontmatter

description 含 sync:、双引号或换行，在 setup/update 交付的 YAML 中可解析，字段值与原模板语义一致。

#### Acceptance Case: 直接入口与跨阶段隔离

直接进入 Propose 时加载 stageRules.propose；从 Explore 切换 Apply 时取得 stageRules.apply，不沿用 Explore 执行规则。common 的 context 可以复用，已确认的设计决定继续交接。内部 Reviewer/Optimizer 保持受托角色，不自动加载 stageRules.apply。

#### Acceptance Case: 随时切换阶段

Propose 展示修订版本后用户说“开始实现”：直接进入 Apply 并执行其入口核对，不追问是否接受整份 Change。Apply 中用户说“取消应优先于重试，按这个改”：依序更新记录、由 Propose 更新 Change 与覆盖、再回到 Apply，不要求用户逐个调用阶段。用户只说“取消优先”：只记录设计确认，不自动开始实现。

#### Acceptance Case: 读取指令不等于重读

同一 Agent 在 Explore 已读取 `records/use.md`，切换到 Build 时遇到“MUST read”该文件的指令：内容仍完整可用则直接复用；上下文丢失或文件已更新则重新读取。

#### Acceptance Case: Propose 渐进读取

进入 Propose 时只读取 skill 与所需公共指导；准备阶段发现影响目标的决策缺口而停止时，未读取 `propose/drafting.md` 或 `propose/closing.md`。准备通过后读取起草 reference 写制品，制品全部完成后才读取收尾 reference 执行一致性门禁与覆盖。

#### Acceptance Case: Build 续做只读当前阶段

新会话续做一个已写完 Candidate、尚未校验的 Build：Agent 先判断处于校验与审阅阶段，只读取 `build/review.md`，不读取 `build/authoring.md` 或 `build/promotion.md`；审阅发现问题回到编写时才读取 `build/authoring.md`。

#### Acceptance Case: Apply 从 Seal 续做

Apply 恢复时 Review 与 Opt 已完成、尚无 Seal：Agent 先完成当前 Change、Record 覆盖、制品、语义就绪、隔离和证据适用性检查，再读取 `quality/seal.md`。允许读取准备所需的公共指导及当前步骤需要的依赖（例如 Quality CLI schema）；Seal 成功后读取输出指引。期间仍具备 skill 中 Quality Coordinator 的共用规则与授权后推进至输出步骤的规则，不读取 `quality/review.md` 或 `apply/implementation.md`，也不读取 `quality/optimization.md`。若有影响交付的改动未经验证，不能用旧证据直接 Seal。

#### Acceptance Case: Apply 实施前读取实施指导

新进入 Apply 并获准实施一个目标：Agent 完成准备后、首次编辑前读取 `apply/implementation.md`；同一会话中后续修正复用已读内容，不重复读取。实施中自查发现同一保证在修正后再次失守时，Agent 在再次编辑前读取 `apply/repeated-failure.md`；未出现再次失守的实施不读取该文件。

### Section: 阶段指导渐进开放

阶段指导 SHALL 按“何时需要”渐进开放，而不只看“终将读取”：只有进入该阶段即需要、且仅该阶段使用的内容并入阶段 skill 正文，避免先读 skill 再为必读正文另读一次；同一阶段内后续步骤（包括每次必经的固定线性步骤）或特定条件才需要的内容拆为 reference，进入阶段时不读入当前步骤用不到的规则，skill 在该步骤或条件的触发处说明读取哪份 reference，处于前一步骤时不读取后续步骤的 reference；多个阶段共用的内容保留为 reference，不并入任何一个 skill。规则长短或是否详细本身不决定拆分，同一完整规则不在 skill 与 reference 两处维护。执行者所需的规则放在执行者实际读取的位置，不要求其翻阅其他阶段的写作指导推断自身职责；执行侧已有的规则不再复制。

| 阶段 | skill 正文 | 按步骤或条件读取的 reference |
|---|---|---|
| Explore | 入口与边界、设计循环（Design loop）、已有 Change 的捕获 | 准备输出 Design Summary 时读 `explore/summary.md`（总结关口与交接） |
| Propose | 准备：开头说明、Readiness boundary、入口提示片段、阶段权限表、设计输入、Documentation and gap handling，以及 Flow 第 1–4 步（确定 ID、收集证据、判断写作条件、确定 Change） | 准备通过后读 `propose/drafting.md`（Drafting and user review、Draft review risk check、第 5–9 步）；制品全部完成后读 `propose/closing.md`（第 10–12 步） |
| Build | 准备：开头说明、设计输入、Guardrails，以及第 1–6 步（查找记录、检查已有 Candidate、选择探索范围、选择子 Agent 模型、初始化、写 build.md） | 编写读 `build/authoring.md`（第 7–10 步，含模型记法）；校验与审阅读 `build/review.md`（第 11–13 步，含复制记录到 Candidate）；用户确认后读 `build/promotion.md`（第 14–15 步） |
| Snack | 分析：开头说明、输入与第 1–7 步（确定 Change 与模式、收集代码证据、对应到模型、判断 Contract 与结构影响） | 确定影响范围后读 `snack/reconcile.md`（第 8–14 步与 Output Hints） |
| Apply | 准备（每次进入含续做，含获得实施授权后推进至输出步骤的规则）、Quality Coordinator（Review、Opt、Seal 共用的职责边界与等待完整子代理响应的规则；各步骤流程只在其 reference 中维护） | 只读所选隔离方式的一份 `apply/isolation-*.md`；实施循环首次编辑或修正前、送审前保证检查时读 `apply/implementation.md`（实施纪律与 Contract 保证检查）；自查发现同一保证在修正后再次失守时，再次编辑前读 `apply/repeated-failure.md`；处理此类 Review findings 时，在决定修正或向用户提出覆盖范围裁定前按条件读取同一指引；诊断缺陷或意外失败时读 `debugging/diagnosis.md`；编辑前对照契约后、选择实现前，目标移除行为或替换实现而需核对旧路径职责时读 `implementation/code-retirement.md`；提前 partial Review 条件成立时读 `apply/partial-review.md`；Review 读 `quality/review.md`；处理 QUESTION 关口或 FAIL 时读 `quality/review-findings.md`；Opt 读 `quality/optimization.md`，存在措辞裁定时读 `quality/wording-clarification.md`；Seal 读 `quality/seal.md`；输出读 `apply/output.md`（含 Archive 交接决策表） |
| Archive | 选择 Change 与模式（第 1 步）、交付（第 3–4 步）、汇总（第 7 步与输出模板）、Guardrails | 用户明确要求放弃时读 `archive/abandon.md`（第 2 步）；在 Git 仓库中且 CLI 确实完成新交付后读 `archive/git-handoff.md`（第 5–6 步），其中生成提交前按需读取 commit message 模板 |

Propose 准备阶段因决策缺口停止时 SHALL NOT 读取起草或收尾 reference。Build 常跨会话续做：续做时 skill SHALL 先判断当前所处阶段，只读取该阶段的 reference；审阅发现问题回到编写，等待用户确认前不读取提升 reference。Apply 续做可直接从 Opt 或 Seal 开始，Quality Coordinator 与授权后推进至输出步骤的规则因 Review、Opt、Seal 共用而留在 skill 正文，使任一入口都具备这些规则；实施纪律只在实施循环与送审前保证检查时需要，不留在 skill 正文。common 与 Reviewer、Optimizer、Experimenter 内部 Agent 制品保持整份，不拆分为 reference。

Apply 在核对现有行为与目标 Contract 后、选择实现方案前，在同一决策点分别判定诊断与代码退役的触发条件。只读取当前证据满足条件的指引；两项都不满足时不读，出现改变当前任务判断的新证据时重新判定。

已有缺陷报告、观察到需调查的缺陷或出现意外操作失败才读取诊断指引。为尚未实现的目标写出的预期红灯不触发诊断，包括验证 v1 应被拒绝的测试。若退役开始时没有诊断触发条件，则不读取诊断指引；途中出现意外故障时再读取。

目标移除了现有职责，或使用替换路径后需要判定旧路径还承担什么职责，才读取退役指引；仅修复未改变的契约职责，或纯新增且不涉及旧路径，不触发退役。

阶段转换处 SHALL 有明确的读取指引；skill、内部 Agent 制品与 reference 中出现的每个 `.xirang/references/` 路径都指向交付集合中存在的文件，且每份交付 reference 至少被一处引用。
