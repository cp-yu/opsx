---
entity: element-declaration
identity: propose
kind: element
parent: intent-first-path
title: Propose
definition: Propose 是 Intent-first Path 的收成阶段。它承接 Explore 形成的 Design Summary，以及存在时的已确认设计记录，按 Design Record 的写作规则将规范性确认内容（含用户确认的例子、数值、时序与例外）编译为完整 Semantic Delta，并以 Change Plan 解释意图、决策与实现路径。它在开始处理目标 Change 时绑定适用记录，每次更新 Change 后完成记录到目标语义的原子细节覆盖检查并经 CLI 记录，并完成目标语义到任务的覆盖复核与必要审查，使 Change 可进入实现；它不实现项目、不更新正式模型，也不关闭 Change。
---

## Specification

### Section: 复用已确认 Design Summary

Propose SHALL 承接并复用 Explore 形成的已确认 Design Summary，以完整文档化为主要职责，不静默重做设计。 存在确认记录时 SHALL 核对 Summary 所依赖的记录版本；受影响内容变化或冲突未决时，先调和和重新确认，不能直接沿用旧 Summary。

- **Design Summary 已存在**

  - Propose 接收完整 Summary
  - Agent 忠实编译已确认决策

### Section: 补足最低语义就绪条件

缺少有效 Design Summary 时，Propose SHALL 通过项目证据与针对性提问主动建立对问题、期望结果、约束、影响范围、方案及验证方式的理解，不把用户提供的路线当成完整意图。SHALL 解决影响目标的重大缺口，包括 Definition、Contract 与结构范围上的未决 Semantic Delta 决策；已明确内容直接复用，不使用固定问卷。

- **用户直接进入 Propose**：对话中没有完整 Summary，用户只说“加一个缓存。”时，先理解要解决的问题及路线是否为明确约束，再判断语义就绪，不直接猜定目标。

### Section: 查缺补漏与决策确认

Propose SHALL 思考并与用户交互，组织实际 Change 草稿，提出想法并讨论成文时发现的问题。

Propose SHALL 复用已确认决定及仍适用的证据，在推荐方案或认定方案就绪前，独立判断方案是否可行、能否在约束下达成预期结果。SHALL 主动获取缺失证据并检查其可靠性与适用性，不限定证据来源，并向用户表达自己的判断和关键理由。MAY 依据已确认意图和建模规则自主完成局部模型组织，并处理既定范围和方案内的细枝末节、案例组织与表达或推导修正；不得以合理补充为名自主大量扩写或替用户形成实质设计。补出的分支、默认值、错误结果及限制 SHALL 对照确认来源，不能静默改变承诺。

改变已确认承诺或结构决定、扩大范围或涉及重大业务及架构权衡时，先说明缺口、选项与推荐理由，一次一问等待确认。小范围内容或方案调整可在 Propose 内讨论确认并继续，不因任何设计讨论或记录修订都切回 Explore。需要设计实验重新判断可行性、重选方向或大幅重做设计时，SHALL 返回 Explore 完成实验与设计调整，再继续 Propose。

用户说“细枝末节的内容点的话，我觉得可以放权”时，Agent 可处理局部细节，但不能自行写很多实质内容；允许交互不等于无需确认。直接要求 Propose、不追问或 override 就绪建议都不提供缺失决策，无法确认时报告阻碍。

- **局部组织存在多个合理方案**：方案均符合确认意图与框架约束，差异不构成实质权衡；Agent 比较后作出有依据的组织选择并提交审阅，不因答案不唯一或新增/重组层级自动暂停。
- **变更取消职责**：移除某个 Element 同时意味着取消已确认承诺；Agent 在编写依赖该决定的目标内容前询问用户，不能以结构精简代替授权。

### Section: 编写完整 Semantic Delta

Propose SHALL 以 Semantic Delta 表达 Change 的完整目标语义。

- **目标设计已明确**

  - Agent 编译目标状态
  - Delta 完整表达新增、修改或移除的语义

### Section: 编写完整 Change Plan

Propose SHALL 以 Change Plan 分别解释意图与范围、关键方案决策、待完成目标及验证方向，而不以任务重新定义目标语义。`proposal.md` SHALL 表达动机、范围和语义来源影响；`design.md` SHALL 表达关键决策、理由和取舍，可保留用户确认的技术落点；`tasks.md` SHALL 用于与用户对齐实施目标和应验证的行为、边界及可观察结果。Propose SHALL NOT 预先猜测具体待修改的代码或测试文件、执行命令与一般技术实施顺序；用户明确要求的次序 SHALL 保留在 Plan 中。

- **Change 需要审查与执行**
  - Agent 形成 Plan
  - Plan 提供职责清晰且不重复维护目标语义的三份文档

### Section: 完成 Formation 审查与确认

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

### Section: 不实现项目

Propose SHALL NOT 实现项目。

- **Change 已完整形成**

  - Propose 到达出口
  - 项目实现仍由后续 Apply 落实

### Section: 不更新或关闭 Change 状态

Propose SHALL NOT 将 Semantic Delta 同步到 Semantic Model，也 SHALL NOT 关闭 Change。

- **Delta 校验通过**

  - 完整 Change 可进入 Change Implementation
  - 正式模型与活动 Change 状态保持未收束

### Section: 遵循共享 Contract 语义

Propose SHALL 按共享 Element Contract、Section 与 Acceptance Case 语义编写 Contract Delta，并以 Section 的独立演进边界确定 Entries。

- **编写多个 Section 义务**

  - 已确认设计包含可独立变化的规范承诺
  - Propose 将其表达为独立 Section Entries，并仅以 Acceptance Cases 具体化各自宿主 Section

Propose SHALL 在完整目标模型上下文中联合审视受影响 Elements 的 Declaration、Contract 与关系，并按共享写作规则调整表达。影响范围包含承接或细化原有语义的 Elements，不限于新增或删除的节点；不因此改写无关内容。

### Section: 编写完整 Definition 目标态

Propose SHALL 为每个 ADDED 或 MODIFIED Element Declaration 编写完整目标态 Definition，SHALL NOT 以本次变化摘要、proposal 动机、design 实现方案或 Contract 义务代替 Definition；Contract-only Change SHALL NOT 顺带改写 Definition。

- **已有确认边界**：复用 Design Summary 或记录中的确认依据，按建模规则完成完整目标 Definition。
- **局部组织可确定**：有多个合适的表达或组织方案，但没有待用户裁决的实质选择；按本阶段的决策规则自主处理并提交审阅。
- **存在实质决策缺口**：概念身份、职责边界或结构选择会改变已确认承诺或构成重大权衡；按本阶段决策规则处理，不猜测目标语义。

### Section: 处理已确认设计记录

Propose SHALL 在入口读取共享 Design Record reference，通过 `xirang record list --json` 主动发现相关 Change-context 记录，不以 Summary 是否提及为前提。适用记录为已绑定到目标 Change 的记录及适用的未绑定 Change-context 记录；绑定到其他 Change 的记录不适用。目标 Change 确定后 SHALL 经 `xirang record bind <filename> --change "<name>"` 绑定所选的未绑定记录，绑定后记录保持活动。开始 Formation 时按共享 **Inputs and authority** 完整读取最新记录、状态与校验结果，核对上下文与 Summary；覆盖检查前再次完整读取。编写相关部分确需核对时 MAY 使用 `record show <filename> --entry ... --json` 选择条目，不要求每段或每次局部更新前重读全文。

Propose 与 Explore 共用记录。MAY 自主写入和维护 pending 问题、假设、建议；accepted、excluded 及既有确认的实质修改 SHALL 获用户允许，再经 CLI 局部更新，不将自行推导写成用户确认。有效上下文未发生变化时 SHALL 复用完整最新的记录内容；局部更新以 CLI 返回的本次差异及已知条目为依据。无法确定当前记录状态时重新加载后调和，不猜测或覆盖。

完整 `record show/status/validate` SHALL 只用于阶段入口、恢复入口与覆盖检查门禁。发生上下文压缩、会话切换、相关 Semantic Model drift 或无法确定当前记录状态时，重新建立完整依据。只编译已采纳且适用的规范内容，保留条件、数值、时序、例外与具体例子；结构部分编成匹配 Delta 或确认 no-op，不按实现关系重新派生。记录不是完整 Semantic Delta；说明材料按性质进入 Plan 或 provenance。

无记录时 SHALL 核对用户明确豁免或本次无 normative 内容声明；未声明不得当作隐式豁免或默认已覆盖，先取得记录决策，不建立空记录。记录维护本身不要求返回 Explore；需要重新实验或方向重探时返回 Explore。

### Section: 验证确认内容到目标语义的覆盖

Propose 每次更新完整 Change 后、展示该完整版本供审阅前，SHALL 完整读取每份受影响的绑定记录，按内容性质、决策状态及当前 Change 适用性执行共享覆盖检查。已采纳且需落实的规范内容逐项保留条件、例外、数值、时序及正反例，并给出具体位置与当前位置摘录；无落位或摘录只含泛化规则仍算未覆盖。既有语义满足可确认 no-op，不制造 Delta。

影响当前 Change 的 pending 问题须解决，不能忽略后宣布就绪；不影响当前目标时记录理由。excluded 仅保留必要理由，informative 进入 Plan 或来源历史，不强写为 Contract 承诺。输出简明语义判断与未覆盖身份，不以位置存在或 CLI 通过证明语义完整；缺义务先补 Contract，缺决策先询问用户。豁免或无 normative 内容时显式声明无条目需覆盖。

### Section: 审阅时披露自行补充与影响判断的信息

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

### Section: 保持绑定记录覆盖为当前版本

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

### Section: 标识跨机制的高风险保证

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

### Section: 写明保证的适用边界

保证的适用范围取决于入口、输入形式或环境时，Propose SHALL 在其 Contract 或 design 决定中写明覆盖与排除的部分，使 Apply 与 Review 无需推测其范围；不要求每项保证都附边界说明。Propose SHALL NOT 写出覆盖范围无边界的保证，判定使用与 Apply、Reviewer 保证检查相同的无边界判据：自行将其约束为有界范围；约束会改变已确认承诺或用户意图不明时，作为决策缺口询问用户。验收 SHALL 检查可区分的决策场景中的实际行为：已确认意图足以确定边界时自行写明有界保证；用户意图不明或划界会改变已确认承诺时先询问，不自行定稿。验收不要求穷举任意自然语言措辞或外部格式特性组合。

- **环境相关的保证**
  - 保证为“partial 独立检出可复现自查依据”，其结果取决于 Git 配置与文件名编码
  - Propose 写明覆盖本组自查实际读取的已跟踪文件、未跟踪文件与目录内容，以及是否排除仓库本地 Git 配置覆盖与非 UTF-8 文件名；是否排除由用户决定

- **损坏输入不推断**
  - 已确认设计为“update 不改写无法解析的配置；check 报告引用不可读”
  - Propose 将 check 的引用诊断限定于可解析的配置，损坏配置只报告不可读；不写“损坏时仍推断可确定的旧引用”

### Section: Apply 中的定点修订

用户在 Apply 中要求或裁定的设计修改局限于其点名的 Section、无需新增 Element、改结构或新增目标时，Agent SHALL 以 Propose 职责完成定点修订，而不执行整份 Change 的形成流程与收尾门禁：读取 `stageRules.propose`；只改写受影响措辞，未修改的现有 Contract Section 作为 MODIFIED 加入 Delta 并列入 proposal Behavior Source；核对同一 Element 的相关 Section、验收案例与引用该 Section 的 tasks 验证方向；运行 Change 校验；对绑定记录增量重新保存覆盖；只向用户报告本次改动，随后回到 Apply。用户的裁定即授权本次修订与继续实施，不再追问。同轮的裁定按合并后的范围一次修订、校验并重存覆盖；不能拆分裁定，以规避正常 Propose。定点修订只在 Apply 中触发；Propose 阶段内对已就绪 Change 的局部修订沿用局部修订后复查受影响机制的规则。核对发现冲突超出该 Element，或裁定需要新增 Element、改结构或新增目标时，对受影响部分转入正常 Propose。

- **局部裁定**
  - Apply 中用户对 QUESTION 裁定采用较窄读法，只涉及一个 Section
  - Agent 改写该 Section，同步修正仍按宽读法书写的验收案例，校验并重存覆盖，报告改动后继续 Apply，不重新展示整份草稿

- **冲突超出 Element 时升级**
  - 改写后另一个 Element 的 Contract 仍按被替换的读法承诺
  - Agent 对受影响部分转入正常 Propose，不以定点修订处理
