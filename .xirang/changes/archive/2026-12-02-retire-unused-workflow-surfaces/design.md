## Context

`feedback` 是已发布的公开命令，不能把它当成普通死代码；查不到仓库内调用也不能证明没有外部脚本使用。`feedback-command` 没有须先迁移的子级或关系。另一项用户可见的变化是 OpenCode 的调用提示：旧文案依赖安装流程并不交付的命令文件。其余清理保持现有行为。

## Goals / Non-Goals

一个 Change、六个独立验收点。每项先取得本项证据再勾选；所有目标完成后对累计改动做 full-change Review，统一归档。不修改历史归档，不重写其他命令的规格，不移除未被本次点名的按需指导或共享字段。

## Decisions

| 目标 | 删除的内容 | 保留及理由 |
| --- | --- | --- |
| G1 退役 feedback 与旧模板 | 命令注册与实现、补全位置参数、文档介绍和示例、`getFeedbackSkillTemplate()` 及其内部导出、`ARCHITECTURE_GENERATE_DELTA`、仅检查上述内容的测试 | 不留兼容别名或替代 skill。旧调用走正常的未知命令路径，不执行 `gh` 或提交 Issue。Snack 继续读 `references/artifacts/semantic-delta.md`，不改实际安装的 skill 集合。不删除普通“反馈”讨论和用于识别旧文件的摘要。 |
| G2 工作流清单 | `modeMembership`、`promptMeta.name`、`commandSlug` 及失去生产用途的查询、映射、别名与转导出 | 保留 `promptMeta.description`：common 用它介绍六个阶段；六个阶段由既有 `workflowId` 识别，工具引用读取登记的 `skillDirName`，不另换名字保留一份相同标识。把旧消费者切到共享清单，避免删字段后生成器无法工作。 |
| G3 调用文本 | 不参与选择的 `ToolProfile.transforms` 列表和 `src/utils/command-references.ts` 的旧改写实现 | 从全新安装的工具入口判断提示是否有效，不以文本和旧实现完全相同为准。保留有效原生语法；无精确语法用具名 skill 提示。 |
| G4 内部 Agent 元数据 | Reviewer、Optimizer 源文件中不进入生成结果的 `metadata` 块 | 模板仍允许可选 metadata；生成器写入的受管标记继续用于区分用户文件。固定版本及其余输入，两个角色在 Claude、Pi、OpenCode、Codex 的八份输出均应逐字节相同。 |
| G5 slash command 生成器 | `src/core/command-generation/` 的生成器、适配器、专属测试以及生成侧恒空/恒零字段 | 新装后以磁盘实际文件为证，不看“生成 0 个”。升级仍按显式名单和受管证据识别历史文件并报告实际清理，不从新的阶段名反推旧路径。保持 setup/update 的 CLI 输出行为。 |
| G6 校验 schema | 仅测试使用的 `SectionSchema`、`AcceptanceCaseSchema` 及其孤儿引用 | 以正式 CLI 校验路径为准；保留 Section 正文的规范关键词检查以及关键验收案例的非空要求。 |

G1 的“正常未知命令路径”是指：裸 `xirang feedback`、旧消息位置参数及 `--body` 提交均报未知命令并退出 `1`，不调用 `gh`。显式全局 `--help` 和 `--version` 与其他未知命令一致，分别显示根帮助和版本并退出 `0`，不暴露或执行 `feedback`；不为退役命令添加特殊分支。

### 调用提示和通用文档

以 `archive` 为例，显式名称为 `xirang-archive-change`，并非从阶段名推得的 `xirang-archive`。同一残留命令文件在升级机器上可能掩盖错误，不能拿它作为 OpenCode 新安装可调用的证据。在真实 skill 生成管线按场景渲染可读的句子，而非把命令字符串机械替换成另一个字符串（避免 `run invoke ...`）。已确认的两处 OpenCode 文案：

- `guidance/skills/apply-change.md` 的 Seal 后指引：Archive ready. Request Archive in natural language or invoke the `xirang-archive-change` skill with `<change-name>` to complete the workflow.
- `guidance/skills/propose.md` 的就绪检查：confirm an isolated decision here or recommend the `xirang-explore` skill for substantial design work.

同类文案保留条件、动作、参数和授权边界，无需逐句重新确认。README 和现行 `docs/` 的通用用法改以实际 skill 名或自然语言举例，工具目录表删除 `Command path pattern` 列；原生 skill 写法可带 `/`，不把它当删除条件。CLI 子命令和历史材料不因含有同名词而被移除。

G3 按交付制品验证：比较整个相关 skill 和引用指令的同一入口条件、动作、实参及授权，不用一处匹配推断全文一致。通过实际安装路径和 Markdown 渲染确认入口与可见参数，另从真实 CLI 验证未 Seal 的默认归档门禁。不以这些检查推断 Agent 是否实际遵循。转换仅解析交付 skill 源中的显式引用，不做通用 Markdown 上下文解释。

阶段交接按有限决策表验证：Apply 与 Propose 的阶段 skill 各维护一份交接规则，按需 references 指回相应阶段，不复写条件。保留已安装目标、表格条件与动作标识、引用、可见实参和真实 CLI 门禁的验证，不固定普通连接词。对两张表逐行阅读实际交付指令，独立审查核对动作短句与该行条件、授权和动作标识一致，同时核对中性调用确实要求传参；本次审查确认即可，不新增纯文本断言、快照或语义识别测试。整份指导的一致性仍由人工核对，不引入任意文本推理、Agent 实际遵循测试或新的归档权限。

### 生成侧统计与迁移边界

G5 删除 `commandFiles`、`commandsSkipped`、`commandsWritten` 及只传递生成数的 `totalCommandsWritten`、`generatedCommandCount`。删除只证明这些字段为空或为零的断言。不要把 `commandsRemoved` 等实际迁移计数当作同类残留：配置了相应工具并有明确受管依据的旧文件才清理；同名用户文件保持原字节。只有旧 command 文件、没有受管 skills 的目录不据此认定已配置。

## Risks / Trade-offs

- **命令入口跨越注册、补全、文档**：只删实现会继续引导用户执行失效命令。将三者作为 G1 同一验收点；在发布说明标明公开命令退役，建议直接到 GitHub 提 Issue。
- **阶段登记、句子渲染和文档要一致**：如果目录登记正确但提示仍用旧命令，新装用户会被引向不存在的入口。先以六个阶段的显式映射核对登记，再用生成的各工具 skill 验证；通用文档不能充当工具调用已验证的证据。
- **生成与迁移边界不同**：把旧文件识别随旧生成器一起删，会让升级残留；按名字猜所有权则可能误删用户文件。保留现有显式名单和所有权检查，新装与升级分别验证。路径通过平台路径 API 构造；Windows 和 POSIX 的逻辑目标一致，不按硬编码分隔符匹配。
- **测试通过不一定说明当前入口正确**：删除只覆盖退役实现的测试；有价值的断言复用或迁移到实际生成或校验入口，不为无效字段保留一份替身实现。

### One-time Verification

核对删除后的生产引用和构建；对固定输入比较 G2 的阶段列表与说明、G4 的八份输出，以及 G6 代表性合法和非法输入的 CLI 结果与诊断。这些是本次变动的证据，不把整段文案或整份制品新增为持久快照。
