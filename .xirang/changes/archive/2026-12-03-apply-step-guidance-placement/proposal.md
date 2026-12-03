## Why

生成的 Apply Skill 已达 20,206 字符，超过 `agent-workbench-projection` 规定的 20,000 字符上限；`5bb3aff2` 将长度测试放宽到 20,300，掩盖而非解决了超限。超限的主因不是措辞冗长，而是只在实施循环、再次失守或输出步骤才需要的内容仍留在 Skill 正文，进入任何步骤都要读入。

## What Changes

- 按“何时需要”重新划分 Apply 指导：Skill 正文只保留进入即需要的准备、授权后推进规则与 Review/Opt/Seal 共用的 Quality Coordinator；实施纪律与保证检查移入实施循环时读取的 `apply/implementation.md`，“同一保证修正后再次失守”的处理移入按条件读取的 `apply/repeated-failure.md`，Archive 交接决策表与工具中立的归档指引移入 `apply/output.md`。
- Quality Coordinator 去除与 Step 3–5 references 重复的流程叙述。
- 将可能被读作 Xirang Change 的 4 处小写 “change”（指代码修改）改为 “edit”。
- 长度测试上限恢复为 Contract 规定的 20,000 字符。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `skill-generation`: 阶段指导按步骤渐进开放的划分规则明确包含每次必经的固定步骤；Apply 正文与按步骤读取的 reference 分配改变；续做与实施读取的验收结果更新。
- `references-home`: `apply/` 组新增 implementation、repeated-failure，配置工具时交付的分组 reference 由 43 份变为 45 份。
- `task-decomposition`: 实施纪律由实施循环读取的 reference 提供，不再由 Skill 正文提供。
- `tool-invocation-references`: Apply 的交接决策表唯一规则来源由阶段 Skill 改为 `apply/output.md`，Apply 输出不再列工具专属的 Archive 快捷命令；Propose 不变。

- `apply-workflow`: Apply 汇总在仅授权 Apply 且 Seal 有效时提供标准归档 skill 与目标 Change，不再要求按客户端生成快捷命令。

### Architecture Source

#### Added Elements

None

#### Modified Elements

None

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- 指导源：`guidance/skills/apply-change.md`、新增 `guidance/references/apply/implementation.md` 与 `guidance/references/apply/repeated-failure.md`、`guidance/references/apply/output.md`、`guidance/references/quality/review.md`、`guidance/references/quality/review-findings.md`、`guidance/references/quality/optimization.md`、`guidance/agents/optimizer.md`。
- 交付与生成：Apply skill 的 reference 登记、共享 reference 交付清单及本仓库 Pi 投影与 `.xirang/references/`。
- 测试：Skill 长度上限、实施纪律位置断言、Apply reference 数量、配置工具时交付的 reference 数量、Apply 交接决策表定位。
