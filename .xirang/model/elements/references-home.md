---
entity: element-declaration
identity: references-home
kind: capability-specification
parent: agent-workbench-projection
title: 共享 Reference 交付
definition: 共享 Reference 交付是息壤完整专项指导的项目级交付契约。它按 Agent 正在做的事分组组织唯一内容来源，承载语义写作与质量协作等独立指导，维护项目根引用、文件唯一性、工具中立、按需加载和用户模板路由；公共基础与阶段流程由 skills 承担，物理同步由工作面整体执行。
---

## Specification

### Section: Scope and Non-goals

共享 Reference 交付 SHALL 在项目级提供工具中立、按主题唯一维护的完整专项指导，并支持按需读取和用户模板路由。公共基础与阶段流程由 skills 承担，实际角色执行由 Agent 承担。

### Section: Business Logic

四分区差量的 Definition、Guidance、Template SHALL 从 semantic-delta 制品的写作指导源文件投影到项目根 `.xirang/references/artifacts/semantic-delta.md`，文件名与工作面入口一致，Windows、macOS、Linux 上均可按项目根定位。

内置 reference SHALL 唯一物化于项目根 `.xirang/references/<组>/<名>.md`，源文件为安装包内 `guidance/references/<组>/<名>.md`，两者一一对应；各工具 skill 目录不保存副本。子目录本身表明由 Xirang 管理，文件名不带 `xirang-` 前缀；名称与所在组及职责一致，而不是沿用旧文件名。reference 按 Agent 当下正在做的事组织：阶段专属内容按阶段分组，跨阶段内容按动作分组，共 45 份：

| 组 | reference |
|---|---|
| `artifacts/` | proposal、semantic-delta、design、tasks |
| `model/` | context、authoring、business-specification、decomposition、decomposition-authoring |
| `records/` | use、write、compile、coverage |
| `explore/` | summary |
| `propose/` | drafting、closing |
| `build/` | authoring、review、promotion |
| `snack/` | reconcile |
| `apply/` | isolation-branch、isolation-worktree、isolation-current-branch、design-revision、partial-review、implementation、repeated-failure、output |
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

### Section: Edge Cases and Exception Handling

写入前 SHALL 校验全部 reference 文件名全局唯一及内容工具中立。文件名冲突须报告文件与来源且不写入；包含需专门转换的工具语法时报告 reference 与匹配内容，不写入该 reference。未登记用户文件保持原样，受管前缀本身不证明可删除。

非法 Git 模板路径（绝对路径、.. 上溯、反斜杠或非字符串）SHALL 告警并省略覆盖，回退内置模板；合法路径在实际读取时不可用则报告读取问题，不假称指导已取得。配置选中的结构分解指导不可读时停止结构工作，不替换方法。

### Section: Key Acceptance Cases

以下 Acceptance Cases SHALL 验证本 Contract 的机制、边界及可观察结果。

#### Acceptance Case: 唯一物理位置

不同工具生成的 skill 都用项目根标记指向 .xirang/references，同一指南只有一个项目级文件，skill 目录没有 references 副本。

#### Acceptance Case: 保护用户内容

存在自定义方法及用户模板：update 后原样保留；被编辑的受管 reference 按模板刷新，显式 decomposition 配置不被替换。

#### Acceptance Case: 默认和用户分解方法

默认方法文件可读并支持任意深度语义精化；配置其他合法方法路径时入口读取该路径，不用默认内容覆盖。

#### Acceptance Case: 配置修改按需入口

普通 context 读取直接遵循 common；用户要求修改配置时，common 指向可读 edit reference，包含授权、范围、字段选择、保留内容、重读校验与报告协议。

#### Acceptance Case: 文件名与工具中立校验

两个模板声明同名 reference 时，生成报告冲突且不写入；reference 含未转换工具语法时定位该文件并拒绝写入。

#### Acceptance Case: 用户提交模板路由

git.commitMessage.archive: .xirang/references/my-boundary.md 指向合法用户文件时，归档制品提交前读取该文件，不读内置 archive 模板；未配置时读取对应内置文件。

#### Acceptance Case: 跨平台与非法路径

Windows/POSIX 均能按项目根定位同一 reference；commitMessage 为绝对路径或含 .. 时省略覆盖并用内置路由，不影响其他合法配置。

#### Acceptance Case: Design Record 指导按用途载入

Explore 讨论设计时读取 `records/use.md`，记录用户确认时另读 `records/write.md`，不取得写作规则、覆盖门禁或绑定规则。Propose 进入时只读 `records/use.md`；发现 Change-context 记录需要选择、绑定或编译时读 `records/compile.md`；收尾覆盖检查时读 `records/coverage.md`。Build 进入时读 `records/use.md`，编译记录前读 `records/compile.md`，校验与审阅阶段读 `records/coverage.md`，复制 `record-source.md` 的规则只出现在 `build/review.md`。

#### Acceptance Case: 按组子目录交付

至少配置一种 Agent 工具时，setup 或 update 交付全部 45 份分组 reference（含 `.xirang/references/debugging/diagnosis.md`、`.xirang/references/implementation/code-retirement.md`、`.xirang/references/apply/implementation.md` 与 `.xirang/references/apply/repeated-failure.md`）。Propose 起草阶段的指导位于 `.xirang/references/propose/drafting.md`，四分区差量写作指导位于 `.xirang/references/artifacts/semantic-delta.md`；`.xirang/references/` 顶层不再生成 `xirang-*.md` 受管文件。Windows 与 POSIX 上得到相同的组目录与文件名，生成正文中的引用均为 POSIX 记法。

`xirang setup --tools none` 只交付 15 份公共参考（含默认结构分解指导），不交付 Propose 等阶段专属参考，不安装任何工具 skill。无工具工作区的 update 不扩展交付范围。

#### Acceptance Case: 旧平铺文件清理

已有项目含带托管标记的 `.xirang/references/xirang-artifact-tasks.md`、无托管标记但内容与已登记已知版本一致的 `.xirang/references/xirang-model-context.md`、用户已修改且无托管标记的 `.xirang/references/xirang-test-quality.md`，以及用户文件 `.xirang/references/c4.md`：update 删除前两个，保留后两个。

#### Acceptance Case: 空路径的责任取决于契约

两例均为调用方收到空路径：生产方承诺永不返回空值时应修生产方；空值合法且调用方负责处理时应修调用方。各自用实际路径验证原故障与应保持的相邻行为，不能以复述根因或一律修改上游替代。

#### Acceptance Case: 意外故障与偶发绿灯

新功能预期的 TDD 红灯不导致加载诊断 reference；随后发生独立的意外失败则读取。同一偶发故障重跑成功但没有修复证据时报告本次未复现，不报告问题已修复。

在先退役、后来出现独立意外故障的场景，Apply 对照现状与目标后只读取退役指引；计划内红灯不触发诊断，观察到意外故障后才读取诊断。当前条件不满足却读取（包括提前读取），或条件满足而漏读，均不通过。

#### Acceptance Case: 同一解析器仍承担有效职责

旧解析器不再负责新格式、但目标仍承诺读取用户已有的旧格式文件：只移除重复的新格式解析逻辑，保留旧格式读取能力。

#### Acceptance Case: 取消 v1 支持而不处置已有文件

目标明确取消打开 v1 项目、未授权处置已有数据：删除专用 v1 读取器及 fallback，用户磁盘上的 `.v1` 文件保持原样。若受审提交仍能经旧 fallback 打开 v1，且升级时误删 `.v1` 文件，Reviewer 分别就残留路径和未授权删除报告提交证据；不代为修复。

#### Acceptance Case: 已发布接口在仓库内没有调用方

已发布接口没有仓库内调用者，Change 又未授权破坏兼容：说明影响交用户决定，不据此删除；已有明确的不兼容变更授权则按授权范围执行，不重新请求同一授权。
