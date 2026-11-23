## Goals

- [x] G1: 提供 Record 与 Change 的绑定命令，并在列表中报告归属
  - Contract: `design-record-operations` / Section "绑定记录到 Change"
  - Verify: 首次绑定成功且 `record list` 显示所属 Change；重复绑定同一 Change 无变化；绑定到另一 Change、目标不存在或 Record 为 build context 时拒绝且不写入；rename 后绑定保留。

- [x] G2: 按绑定 Record 分别记录覆盖，并按相关范围绑定指纹
  - Contract: `design-record-operations` / Section "记录覆盖检查结果"
  - Verify: 同一 Change 先后记录 r1、r2 的覆盖后两份结果并存；未绑定或绑定到其他 Change 的 Record 被拒绝；只改 tasks.md 不使覆盖失效；结构不一致时拒绝且不替换已有结果。

- [x] G3: status 报告每份绑定 Record 的覆盖状态与相关 drift
  - Contract: `status-command` / Section "报告绑定 Record 的覆盖状态"
  - Verify: Record 或 Delta 变化后对应 Record 报告 stale、其余仍为 current，未记录时为 missing；其他 Change 归档修改无关 Element 不报 drift，修改覆盖位置所在 Section 时报 drift 及该 identity；无绑定时不输出记录项；`ready` 语义与 `--no-quality` 行为不变。

- [x] G4: 移除 consume 命令
  - Contract: `design-record-operations` / Section "管理统一确认记录生命周期"
  - Verify: `xirang record consume` 为未知命令且不转发；其余 record 命令与帮助不再提及 consume；已绑定 Record 仍可 update，discard 后不再属于任何 Change。

- [x] G5: candidate validate 检查来源快照的覆盖新鲜度与结构
  - Contract: `candidate-commands` / Section "Candidate validation SHALL 确定性且只读"
  - Verify: 快照与覆盖对应时返回 digest；快照或 Candidate 单元在覆盖后改变时报告覆盖过期并失败；快照结构字段与 Candidate 不一致时逐项报告并失败；校验不写入任何文件。

- [x] G6: candidate promote 成功后按字节一致性清理活动 Build Record
  - Contract: `candidate-commands` / Section "Candidate promotion SHALL 保留 history 并原子替换 formal source"
  - Verify: 活动 Record 与已提升快照字节一致时提升后被删除；复制后被修订时保留并报告，缺失时报告缺失，提升失败不清理；history 仍保存快照与覆盖结果。

- [x] G7: 三种归档模式随 Change 封存绑定 Record
  - Contract: `change-archive` / Section "Business Logic"
  - Verify: 默认、`--quick`、`--abandon` 归档后绑定 Record 位于归档目录且不在活动列表中，覆盖过期不阻止或提示，未绑定 Record 不受影响；Record 移动失败时撤回模型写入与 Change 移动；Record 路径冲突或 symlink 在写入前拒绝。

- [x] G8: Propose 工作面绑定 Record 并保持覆盖为当前版本，不再要求整单接受
  - Contract: `propose` / Section "保持绑定记录覆盖为当前版本"
  - Verify: 生成的 Propose skill 在确定目标后触发绑定，compilation reference 承载绑定命令与每次更新后重新记录覆盖的门禁，且不再出现等待用户接受最终 Change 或 `record consume`；权限表、入口、Step 2/4/11 与确认原文一致。

- [x] G9: Propose 审阅时披露自行补充与影响判断的信息
  - Contract: `propose` / Section "审阅时披露自行补充与影响判断的信息"
  - Verify: 生成的 propose skill 在审阅段包含确认的三句披露指令与合并后的 Track 句、WARNING 句；结束总结不再要求四类复述或“无补充”声明。

- [x] G10: Apply 每次进入时按覆盖状态分流
  - Contract: `apply-workflow` / Section "Apply 准备阶段按覆盖状态分流"
  - Verify: 生成的 Apply 准备 reference 含每次进入（含恢复）读取覆盖状态、missing/stale 回 Propose、相关 drift 先解决设计的门禁，并删除 “Reuse current guidance;”；不在交给 Review 前追加核对。

- [x] G11: Build 用复制替代 consume 并在提升后报告清理结果
  - Contract: `semantic-model-build` / Section "复制记录来源后确认精确 Candidate"
  - Verify: 生成的 build skill 入口载入两份 Design Record reference，Step 1、覆盖/复制/校验子项与 Step 15 与确认原文一致，且不再出现 `record consume`。

- [x] G12: common 统一声明随时切换阶段与 reference 复用含义
  - Contract: `skill-generation` / Section "Business Logic"
  - Verify: 生成的 common 含确认的 Stage entry 段与 Load and reuse 新句；Explore 两处收尾不再出现“accepts the Summary”；guidance-loading 入口与 Explore 风格参考入口不再带 “unless already available and current”；各阶段不重复切换规则。

- [x] G13: Design Record 指导拆为维护与编译两份 reference
  - Contract: `references-home` / Section "Business Logic"
  - Verify: `xirang update` 后存在 `xirang-design-record-compilation.md`，含 Writing rules、Coverage gate、Output and handoff（按确认修订）；`xirang-design-record.md` 不再含这三节；common 按需加载表含编译 Record 的触发行；文件名唯一且工具中立。

- [x] G14: Archive 工作面声明随 Change 移走绑定 Record 且不检查覆盖
  - Contract: `change-closure` / Section "原样归档 Change 制品"
  - Verify: 生成的 archive skill 在 Quick 说明后含 “Every mode moves bound records with the Change; do not check record coverage.”。

- [x] G15: 文档与项目定义反映新的 Record 生命周期
  - Contract: `confirmed-design-record` / Section "按 Change 绑定并随归档封存"
  - Verify: `docs/cli.md` 不再给出 consume 用法并说明 bind 与 status 记录字段；`AGENTS.md` 中涉及 consume、接受最终 Change 与交接快照的描述改为绑定、随 Archive 封存与 Build 复制。

- [x] G16: 本 Change 的设计记录按新生命周期绑定并记录覆盖
  - Contract: `confirmed-design-record` / Section "按 Change 绑定并随归档封存"
  - Verify: `propose-supplements-before-acceptance.md` 绑定到本 Change，按新布局记录覆盖，`xirang status --change record-lifecycle-and-free-stage-switching` 报告其为 current。

## Required Corrections

- [x] [code_fix] 交付归档的制品预检不读取 Record 覆盖，默认与 quick 一致。
- [x] [code_fix] Apply 准备阶段在实现前明确检查完整 Change 与实施授权。
- [x] [code_fix] 已接受的 Record 文件名可绑定并单独记录覆盖；用同一文件名身份报告状态。
- [x] [code_fix] Candidate 提升失败时报告未清理活动 Build Record，并保留失败诊断。
- [x] [artifact_fix] 项目指导允许在 Propose 维护已有 Record，不要求为普通修订返回 Explore。
- [x] [code_fix] 验证案例如实区分精确覆盖位置、显式关联对象及结构对象的正式模型 drift。
- [x] [code_fix] 损坏的 Record 路由头须报告，归档拒绝逃逸受控根目录的路径。
- [x] [code_fix] 只改变文件名大小写也能重命名并保留绑定，旧名称覆盖不适用于新名称。
- [x] [code_fix] Candidate 清理期间的新 Record 修订不能被删除，已确认快照内容改变时须报告 digest 不符。
- [x] [code_fix] Propose 审阅本身解释覆盖例外原因，并区分观察、语义判断与证据缺口。
- [x] [code_fix] CLI 写操作互斥，绑定不被并发操作覆盖，Candidate 按相同边界保护条件清理。
- [x] [code_fix] Candidate 单元字节改变须重新取得覆盖，即使模型语义不变。
- [x] [code_fix] 改名再改回不能复用旧名称的覆盖。
- [x] [code_fix] 交互式 Propose 逐组展示、等待反馈；最终整单仍执行收尾校验与覆盖。
- [x] [code_fix] Candidate 覆盖与提升 digest 按精确路径寻址，不折叠 POSIX 文件名中的反斜线。
- [x] [code_fix] Apply Worktree 传递并核对源工作区绑定 Record 的集合、文件状态及覆盖。
- [x] [code_fix] 覆盖凭据缺 disposition 或缺相关范围基准时，status 不报告 current。
- [x] [code_fix] Delta 无效 UTF-8 时，status 报告 stale，覆盖写入仍拒绝该 Delta。
- [x] [code_fix] rename/discard 失败保留覆盖，绑定目标缺失时可以维护 Record。
- [x] [code_fix] 无效 UTF-8 或引用与快照值不匹配的凭据报告 stale，不误报 drift。
- [x] [code_fix] 归一化后为空的摘录不能成为 Change 或 Candidate 的覆盖证据。
- [x] [code_fix] 首次绑定只插入归属，保留其余原始字节。
- [x] [code_fix] Worktree 测试锁定发现不匹配后必须在清理和实施前停止的门禁。
- [x] [code_fix] 交付 Git 归档提交同时保留 Record 副本与准确的活动路径删除；合并后不留下活动 Record 或待删除的 Worktree 修改。
- [x] [code_fix] status 和所有 Archive 模式拒绝无效 UTF-8 路由头，Archive 不解码正文或覆盖凭据。
- [x] [code_fix] rename/discard 尚未发布时，活动 Record 的覆盖仍向并发 status 可见；后续失效失败撤回维护动作。
- [x] [code_fix] Explore 不定义第二份已加载指导的复用条件。
- [x] [code_fix] 状态校验已记录凭据的内容完整性，能识别格式正确的损坏。
- [x] [code_fix] 有效的 CRLF Build Record 原样复制后可验证与提升，历史保留原始字节。
- [x] [code_fix] Worktree 隔离提交已验证的 Record 路径变更，交付后清除隔离前改名的跟踪旧路径。
- [x] [code_fix] 归档 Git 交接包含隔离后改名的已跟踪旧路径删除，不纳入无关删除。
- [x] [code_fix] Git 有 LF 等过滤规则时，归档提交与合并仍保留 Record 原始字节。
- [x] [code_fix] Record 写锁释放失败仅警告，保留 bind、Candidate 和 Archive 的真实结果及原操作错误。
- [x] [code_fix] Archive 核对 Git 有效检出字节及合并后的实际归档副本，再宣布交付或清理 Worktree。
- [x] [code_fix] Apply 工作树提交校验暂存、提交与检出字节并复查覆盖，失败保留源。
- [x] [code_fix] Build 在最终确认前和提升前重新比较活动 Record 字节，变化时重新覆盖、审查与确认。
- [x] [code_fix] Tracked Record 没有 Git 暂存差异时仍核对 HEAD blob、检出字节及覆盖。
- [x] [code_fix] Propose 中途创建的首份适用记录在完整版本审阅前绑定并覆盖。
- [x] [code_fix] Candidate 覆盖成功写入 NFC 凭据，不改动原始 Record。
- [x] [code_fix] Candidate 全部已审文件删除时，提升同时报告 digest 不符和校验错误。
- [x] [code_fix] 覆盖回归独立锁定校验和匹配时缺条目或缺相关快照的拒绝路径。
- [x] [code_fix] Candidate NFC JSON 保留解码值，包括与目标实际匹配的摘录。
- [x] [code_fix] 已暂存的 Record 旧路径删除只随归档副本提交，不进入实现或 semantic boundary。
- [x] [code_fix] 候选工作区有完整脚手架但四分区为空时报告缺 Project Root，不给 digest。
- [x] [code_fix] Build 中无论用户或 Agent 修改 Candidate，都须独立复审并确认新 digest，无 Record 也不例外。
- [x] [code_fix] Worktree 通过源暂存区识别隔离前改名的已跟踪 Record，验证旧路径删除随传递提交和合并。
- [x] [artifact_fix] 明确用户授权丢弃是绑定 Record 在归档前移出活动集合的例外。
- [x] [code_fix] 用实际 CLI 文本输出验证绑定记录覆盖与相关 drift。
- [x] [code_fix] 验证 default、quick、abandon 均不输出覆盖警告，包括已过期、损坏和缺失的凭据。
- [x] [code_fix] Apply 与 Archive 用相应待提交树及实际提交树的属性校验 Record 检出字节，不读现场属性。
- [x] [code_fix] Candidate 元数据改动使旧 digest 失效，Build 重新独立审查并确认。
- [x] [artifact_fix] 对齐确定性操作与 Record 契约的显式丢弃例外。
- [x] [artifact_fix] 移除 Explore、Propose 相关 Contract 对公开记录版本的依赖。
- [x] [code_fix] 恢复 Build 时在更新覆盖或复制前拒绝不安全的来源快照路径。
- [x] [code_fix] 安全传递源暂存新增或随后改名的绑定 Record，并清除旧源索引项与工作副本。
- [x] [code_fix] 保留源端忽略分类，只传递源端忽略且未跟踪 Record 的工作区字节，不纳入 Checkpoint。
- [x] [code_fix] Candidate 校验与提升拒绝占用来源或覆盖文件路径的目录。
- [x] [code_fix] Candidate 仅在来源及覆盖成对存在且有效，或都不存在时才有资格获得 review digest。
- [x] [code_fix] Change 与 Candidate 摘录比对保留字面标点，合法 Markdown 排版仍可匹配。
- [x] [code_fix] Change 与 Candidate 摘录保留 GFM 链接字面标点，接受精确截取的行内代码内容。
- [x] [code_fix] Candidate CLI 读取和提升恢复前拒绝链接形式的受管理工作区，保持被链接目录的状态。
