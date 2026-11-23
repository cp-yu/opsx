## Why

普通 Change 目前以“用户接受整份 Change”为 Propose 出口，并在该时刻通过 `record consume` 冻结并移走活动 Record。Apply 中发现问题需要回到 Explore 或 Propose 时，记录已不能直接沿用，阶段切换也被人为的接受节点阻挡。同时，覆盖结果绑定整个目标模型，任何无关归档都会使其失效；Explore 每次都载入只有编译阶段才用得到的覆盖与交接规则。

## What Changes

- 用户可随时在阶段间切换，切换不要求上一阶段完成或其产出被接受；普通 Change 不再设整单接受动作。各阶段只检查自身动作所需的授权与依据，规则统一由 common 声明。
- Propose 开始处理目标 Change 时用新命令 `xirang record bind <filename> --change "<name>"` 绑定适用 Record（一个 Change 可绑定多份，一份 Record 只属于一个 Change）；绑定后 Record 保持活动、可继续修改。
- Propose 每次更新 Change 后为每份绑定 Record 重新取得覆盖结果；每份 Record 的覆盖结果分别保存、分别判断是否失效。覆盖只在 Record、本 Change 的 Delta 或相关范围的正式模型内容变化时失效。
- 每次进入 Apply（含恢复）时，`xirang status --change` 报告各绑定 Record 的覆盖状态；Apply 据此决定开始实现或返回 Propose / 设计讨论。Apply 仍以整个 Change 为单位开工。
- Archive 在默认、`--quick` 与 `--abandon` 三种模式下都把绑定 Record 随 Change 一起封存，不检查覆盖。
- Build 直接把 Record 原样复制为 Candidate 来源快照，由 `xirang candidate validate` 检查覆盖新鲜度与结构；提升成功且活动 Record 与快照字节一致时才清理活动 Record。
- **BREAKING**：删除 `xirang record consume`，不提供兼容别名。
- Propose 审阅时主动披露自行补充、影响判断的警告、证据缺口与覆盖例外；删除结束总结中的四类复述。
- Design Record reference 拆为记录维护与记录编译两份，Explore 不再载入编译规则；reference 复用规则统一由 common 声明。Snack 不涉及 Record。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `intent-first-path`、`change-formation`：阶段切换与实现授权彼此独立，完整 Change 不要求另行接受。
- `explore`：核对记录是否完整保存意图，不承担记录到 Delta 的覆盖。
- `confirmed-design-record`: Record 按 Change 绑定、随 Archive 封存，Build 快照与提升后清理；指纹由覆盖与状态核对计算。
- `design-record`: 覆盖检查时机改为每次更新 Change 后，覆盖指纹按相关范围失效。
- `design-record-operations`: 新增 bind 与覆盖状态判定、按 Record 分别保存覆盖结果、list 报告绑定，移除 consume。
- `deterministic-operations`: 记录生命周期、受控路径与覆盖语义随之调整，移除确定性交接。
- `status-command`: 报告每份绑定 Record 的覆盖状态。
- `candidate-commands`: validate 检查来源快照的覆盖新鲜度与结构，promote 成功后按字节一致性清理活动 Record。
- `change-closure`: 绑定 Record 随 Change 归档，任何模式不检查覆盖。
- `change-archive`: 三种模式移动绑定 Record，失败时一并撤回。
- `propose`: 绑定 Record、保持覆盖为当前版本、无整单接受动作、审阅时披露。
- `propose-role`: 编排记录绑定与覆盖，不再编排消费。
- `propose-workflow`: 工作流权限、审阅披露与结束总结调整，不再等待接受或执行 consume。
- `post-propose-validation`: 警告不单独阻塞并说明其对用户判断的影响。
- `apply`: 每次进入 Apply 核对绑定 Record 覆盖状态，设计修改经 Propose 后再继续。
- `apply-workflow`: Apply 入口读取 status 覆盖状态并据此分流。
- `semantic-model-build`: 复制 Record 来源替代 consume，提升后清理。
- `skill-generation`: common 声明随时切换阶段与 reference 复用含义。
- `references-home`: Design Record 指导拆为维护与编译两份并分别载入。

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `intent-first-path`：明确无固定阶段切换顺序，但完整 Change 与明确实施授权仍是开工前提。
- `design-record-operations`: 集合从“覆盖记录和交接”调整为“覆盖记录、Change 绑定与覆盖状态核对”。
- `status-command`: 查询范围增加绑定 Record 覆盖状态。
- `propose`: Definition 不再以 CLI 交接作为 Formation 组成。
- `propose-role`: Definition 从消费记录改为绑定记录并编排覆盖。

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- CLI：`src/commands/record.ts`、`src/core/record/`（bind、覆盖存储与指纹、状态判定、移除 consume）、`xirang status`、`xirang archive`、`xirang candidate validate/promote`。
- 工作面模板：`src/core/templates/workflows/{common,explore,propose,apply-change,build,archive-change}.ts`、`src/core/templates/fragments/guidance-loading.ts` 与新增 compilation reference 的登记及生成面。
- 文档：`docs/cli.md`、项目定义 `AGENTS.md` 中涉及 consume、接受与交接的描述。
- 数据：无迁移；已归档 Change 的 `record-source.md`、`record-coverage.json` 保持原样。
