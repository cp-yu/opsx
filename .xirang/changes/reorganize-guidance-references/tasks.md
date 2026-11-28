## Goals

- [x] G1: 按渐进开放重组静态指导源文件并更新全部引用
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `skill-generation` / Section "Business Logic"
  - Contract: `skill-generation` / Section "Key Acceptance Cases"
  - Contract: `explore-brainstorming` / Section "Explore 设计循环与总结关口的指导分配"
  - Contract: `explore-brainstorming` / Section "Explore 通过 referenceFiles 暴露行为引导"
  - Contract: `explore-brainstorming` / Section "Explore 使用 todo 跟踪流程"
  - Contract: `apply-workflow` / Section "Apply 准备阶段按覆盖状态分流"
  - Contract: `task-decomposition` / Section "Apply Phase 0 SHALL 依据 task-level TDD 处理 pending task"
  - Contract: `instruction-loader` / Section "向工作面交付静态制品指导"
  - Contract: `agent` / Section "按用户意图修改项目配置"
  - Contract: `business-specification-standard` / Section "结构门禁与语义审查"
  - Contract: `change-archive` / Section "Boundary commit SHALL 覆盖完整 diff 清单与承载 commits"
  - Contract: `project-tooling-configuration` / Section "Business Logic"
  - Verify: 只搬移与拆分；一次性对所有支持工具在迁移前后完整同步并比较全部 skill、内部 Agent 与 reference 正文的段落集合，除路径引用更新、阶段转换处的读取指引与目标顺序规则外，每段原文恰好出现一次，不作为持久测试。Explore 不再交付 `explore-supperpowers-style` reference，也不再以 referenceFiles 引用它。Build 续做与 Apply 从 Opt、Seal 续做时，读取的指导包含该步骤所需规则。目标顺序规则不加精确措辞断言。

- [x] G2: 同步器按组子目录交付 references 并清理旧平铺文件
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `agent-workbench-projection` / Section "指导源文件与组装"
  - Verify: 旧的 31 个文件名按显式清单判断，只删除带托管标记或内容匹配已知版本的文件；未知文件与 `.xirang/references/` 顶层用户文件保留。一致性验证覆盖引用路径存在与每份 reference 至少被引用一次。Windows 路径分隔符下得到相同的组目录与文件名。直接断言旧文件名或旧路径的现有测试改为新路径。

- [x] G3: decomposition 默认值迁入子目录并升级配置版本
  - Contract: `project-config-loading` / Section "Business Logic"
  - Contract: `project-config-loading` / Section "Key Acceptance Cases"
  - Contract: `workspace-init` / Section "Business Logic"
  - Contract: `workspace-init` / Section "Key Acceptance Cases"
  - Contract: `workspace-update` / Section "Business Logic"
  - Contract: `workspace-update` / Section "Edge Cases and Exception Handling"
  - Contract: `workspace-update` / Section "Key Acceptance Cases"
  - Verify: 默认 decomposition 值解析到交付集合中存在的 `model/decomposition.md`。迁移只改写恰为 `xirang-semantic-refinement.md` 的值，`.yml` 原文件迁移、注释保留且重复 update 幂等；断言 configVersion 1 默认值的现有测试改为 2。

## Required Corrections

- [x] [code_fix] 普通 update 处理同版本旧工作面，交付成功后再清理受管旧路径；重跑 setup 不切断旧配置，其他 skill 的同名用户副本保留。
- [x] [code_fix] 按有效 YAML 值迁移，只改变目标字段；配置检查报告实际支持起点与不可读的旧分解引用。
- [x] [code_fix] 校验登记的 reference 组，验证真实交付路径及各阶段触发分支。
- [x] [code_fix] 修正 Design Record 呈现规则、Build 回退、Apply Seal 续做及 partial QUESTION 的读取路径。
- [x] [artifact_fix] Explore 的目标 Contract 不再指向退役文件；保留 checklist 的入口时序和权限边界。

- [x] [code_fix] 普通 update 恢复只剩内部 Agent 未刷新的中间状态，并刷新同版本被编辑的阶段 references。
- [x] [code_fix] 合并校验完整 reference 登记后再交付；工具专用调用或默认分解目标被占用时给出明确错误，保留用户对象及未迁移的旧默认工作面。
- [x] [code_fix] YAML 按有效字段键定位，包括别名键；损坏文件中的可确定别名引用也可诊断。拒绝跨平台不可安全解析的盘符相对路径。
- [x] [code_fix] Build 无适用 Record 时不加载覆盖门禁；Snack 以工具 Skill 方式继续调用；测试各阶段触发与目标文件的对应关系。

- [x] [code_fix] setup 在首次持久写入前拒绝无效登记；共享 reference 被用户对象阻断时停止更新，不迁移配置或清理旧文件。
- [x] [code_fix] 用完整生成内容识别受管制品漂移，原子写入指导文件，并在检测时跳过同名用户目录；修复 YAML 转换异常的旧引用诊断。
- [x] [artifact_fix] Apply 定点设计修订的目标 Contract 使用实际交付路径。
- [x] [code_fix] 测试 Apply 的隔离方法与路径配对，以及 Propose 同时存在正确和提前读取入口时拒绝错误路由。

- [x] [code_fix] setup 在权限探测（可能创建父目录）前校验登记，并覆盖尚不存在的多级目标。
- [x] [code_fix] 更新把正文发布与受管旧副本清理分别收敛；仅剩清理时不写已同步的制品，报告实际移除，同名用户目录不触发重复刷新。
- [x] [code_fix] 损坏 YAML 若仍能按合并顺序与显式覆盖确定退役分解路径，则报告其不可读；不猜测不确定的继承值。
- [x] [code_fix] 持久验证覆盖旧版实际交付的完整 31 文件清单，Build 测试拒绝另加的提前提升路由。
- [x] [code_fix] 统一工具受管所有权判断：用户文件、目录和链接不构成已配置 skill；退役 skill、Agent、command 与局部 reference 在无正文刷新时也独立收敛。
- [x] [code_fix] 统一 YAML 1.1 合并键与有效配置解析，避免对 `!!str <<` 漏报或对非有效继承误报。
- [x] [code_fix] Build 各阶段与 Explore todo 清单的触发、顺序、唯一性和权限边界加入变异验证。
- [x] [code_fix] 使用工具 ID 关联既有历史清理路径；清理部分成功时先报告已移除文件，再报告后续失败路径。
- [x] [code_fix] setup 与 update 在共享指导目录路径包含链接或非目录时拒绝交付，保留原配置与旧平铺文件。
- [x] [code_fix] 受损 YAML 的字段诊断按解析器顺序处理合并源内别名键覆盖，不推断解析器实际拒绝的重复键。
- [x] [code_fix] Explore 清单先于 common 的 context 查询；持久测试覆盖真实 context 入口、清单权限及 Build 续做和提升门禁。
- [x] [code_fix] 迁移步骤仅在写入成功后报告实际改动；decomposition 重写与仅升级版本的诊断明确区分。
- [x] [code_fix] 受损 YAML 的退役引用诊断使用解析器的重复键错误否决直接键与合并键；独立的显式值仍可诊断。
- [x] [code_fix] 持久测试拒绝 Build 的 Record 适用性反转、Explore 的 todo 可用性及完成时机反转；验证等价改写仍通过。
- [x] [code_fix] Build 审阅交接在请求 digest 确认前核对活动 Record；确认后提升前复核。需修改 Candidate 语义时先回编写并取得规则。
- [x] [code_fix] 损坏 YAML 诊断按解析器的重复标量键分组，排除引入歧义的合并；独立集合键不阻断可确定的显式值。
- [x] [code_fix] 保留并报告未能确认所有权的登记旧平铺参考；静态与 CLI 回归覆盖续做、Summary、可选视觉辅助及迁移写失败不报成功。
- [x] [code_fix] 受损 YAML 仅把最后一个显式声明后的未知键视为可能遮蔽该值；覆盖根映射及嵌套合并源。
- [x] [code_fix] Build 审阅与来源漂移恢复共用修改前的编写门禁；静态验证两次核对的有来源条件、活动记录路径及漂移回退。
- [x] [code_fix] 迁移保留合法带标签整数的块与引号形态；工具发现区分无对应文件与读取失败，失败时不迁移或退休旧指导。
- [x] [code_fix] Build 两次来源核对的静态测试分别保护缺失、不可读和字节不一致三个阻断原因。
- [x] [code_fix] 保留带标签版本双引号续行，迁移合法整数值的浮点标量；按旧版实交付正文恢复登记参考的归属识别。
- [x] [code_fix] 将 Build 发起确认、调用提升动作显式绑定于来源门禁，并以绕行变异验证静态回归检查。
- [x] [code_fix] 按用户裁决澄清 41 份参考的工具配置前提，并验证无工具 setup/update 保留 15 份公共参考且不创建 skills。
- [x] [code_fix] 迁移版本值保留浮点指数、精度及续行布局；补齐末版 30 份无标记参考正文的登记路径退役回归。
- [x] [code_fix] Build 提升文本独立定位活动 Record 与快照；静态测试覆盖仅提升上下文及额外确认、提升旁路。
- [x] [code_fix] 按 YAML 完整键标记插入合并覆盖，按解码宽度保留带转义的数值续行；显式 setup 路径受阻时报告失败并保留用户文件。
- [x] [code_fix] 恢复 Build 在请求确认前的 Candidate 重新校验，并以变异分别验证确认前与提升前均不可复用旧结果。
- [x] [code_fix] 解析并保留角色的真实用户模型值，覆盖 Codex TOML 字符串形式及 Pi/Codex 特殊字符，验证同版本更新收敛。
- [x] [code_fix] 逐工具阻止分组参考重复物化；覆盖 common 等共享前置指导提前加载 Build 提升参考的静态旁路。
- [x] [code_fix] 普通 update 恢复旧版受管 Codex 角色已识别的生成正文截断，保留完整模型设置，不猜测损坏设置。
- [x] [code_fix] Seal-only 恢复按需加载 QUESTION 和措辞协议；Build 的公共前置指导不得绕过任一阶段入口。
- [x] [code_fix] 工具发现、受管替换和旧路径退休按实际生成者证据判定；损坏 YAML 的分解诊断保留合并来源键的身份和顺序。
- [x] [code_fix] 持久校验保护 Propose 起草、Build 编写、Apply Opt 的触发条件不被反转。
- [x] [code_fix] 静态回归校验覆盖 Propose 起草与共享指导的收尾旁路、Explore 读记录时的 Summary 旁路，以及 Archive 默认或 quick 交付不能触发放弃指导。
- [x] [code_fix] 迁移写入安全跳过符号链接并诊断；保留链接及配置目标，手工迁移后正常收敛。Propose 准备阶段使用已加载的决策缺口规则；静态测试拒绝 Archive 提前进入 Git 交接。
- [x] [code_fix] 配置迁移与受损配置诊断使用 YAML 的显式标量键记法；合并来源保留不同解码键的身份与覆盖顺序。Explore 补齐 Propose 逻辑交接；持久验证遍历可达共享参考并覆盖 Build 和 Snack 的共享旁路。
- [x] [code_fix] 读取、检查、迁移与 setup 共用活动配置路径选择；悬空的优先 .yaml 不触发 .yml 回退。Apply 的三种隔离方式不会通过方法参考或共享前置指导加载另一方式。
- [x] [code_fix] 静态回归保护 Apply 输出参考的唯一入口及 Seal 后顺序；归档、边界、合并三种提交模板各自仅在未配置用户路径时读取内置参考。
- [x] [code_fix] 受损 YAML 的未知根键只能写入同值时，仍诊断独立可确定的退役引用；静态回归约束 Build/Propose 覆盖读取及 Archive 模板适用时机和提交顺序。
- [x] [code_fix] 按合并来源的键身份与顺序诊断可确定的退役引用，覆盖未知键同值、不同值和嵌套覆盖；静态回归拒绝 Build 分支内绕过覆盖读取条件、Archive 提前提交边界消息及无条件读取合并模板。
- [x] [code_fix] 同一映射内重复未解析别名保留首次位置与最终写入，不把已覆盖值当成独立候选；静态回归核对 Build/Propose 编译与各阶段记录写入指导的触发条件和共享旁路。
- [x] [code_fix] 损坏合并来源内的序列键转换失败时保留其余确定项；核对 Archive 用户模板配置项与内置回退使用同一 Git 交接及对应消息门禁。
- [x] [code_fix] 按 YAML 转换后的集合类型排除损坏序列键内不可能命中的映射成员；静态回归同时按读取动作和模板用途检测 Archive 的提前读取。
- [x] [code_fix] 损坏配置诊断按 YAML 库实际的 Set 合并成员处理退役引用，区分后续写入的键身份；以 Archive 自有指导的读取动作清单检出不指名模板的提前读取。
- [x] [code_fix] 局部损坏的 YAML Set 按成员保留可确定的退役分解引用及先占键优先级；验证无关损坏、同键优先级、外层显式写入和仍有歧义的对照。
- [x] [code_fix] 局部损坏的 YAML Set 中，同一未解析别名代表同一键且保留首次值；反序及独立别名仍按结果歧义处理。
