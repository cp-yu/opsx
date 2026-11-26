## Why

full-change Review 对 A 给出 PASS 并附 QUESTION，用户采用 Reviewer 已据以判定的较窄读法后，主 Agent 只改写 Change 制品措辞并提交为 B。现在 Quality CLI 要求首次 Opt 的 baseCommit 必须等于 A，Optimizer 在 B 上的工作无法如实记录，只能跳过默认 Opt、记 `not_performed` 再 Seal B；A 与 B 的关联也只存在于理由文字中。需要让这条关联进入审查链，并恢复这类 Change 的默认 Opt。

## What Changes

- Quality 审查链新增主 Agent 写入的 `clarification` 记录（`basedOn: A`），CLI 在写入时确定性检查 A 的带 QUESTION 的 full-change PASS、Git 祖先关系、A→B 只改动本 Change 目录或新增、更新绑定当前 Change 的正式 Record，以及尚无 Opt 处置。
- 存在有效 clarification 时，首次 Opt 必须以最新 clarification 的 commit 为起点；clarification 不构成独立审查，不能满足任何 Review 门禁或 Opt 后补审。
- 删除“纯措辞裁定跳过默认 Opt、记 `not_performed` 并 Seal B”的特殊路径，改为写入 clarification 后按普通流程默认 Opt。
- `quality-cli-gate` 重构为 4+N 业务规格（`capability-specification`），保留其全部既有承诺。
- 已有 Quality 记录不迁移；Seal 绑定哪个 commit 仍由主 Agent 自主判断，CLI 不新增限制。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `quality-cli-gate`: 以 4+N 形式完整表达 Review/clarification/Opt/Seal/Status 门禁，新增 clarification 写入条件、首次 Opt 起点及其不计作独立审查的规则。
- `list-command`: `list --json` 以可选 `qualityClarification` 投影当前有效澄清的 `commit` 与 `basedOn`，不改变既有状态。
- `apply-quality-integration`: 纯措辞裁定改为提交 B、写入 clarification 后默认 Opt；改写相关验收案例。
- `quality`: Opt 基线与收口条件改为通过 clarification 关联措辞澄清提交；删除同一 Section 内的重复段落。
- `quality-orchestration`: Seal 顺序中的纯措辞例外改为 clarification 关联与默认 Opt。
- `change-implementation`: 阶段级描述改为 clarification 关联，不再跳过默认 Opt。

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `quality-cli-gate`: Kind 由 `element` 改为 `capability-specification`，Definition 补入措辞澄清关联与首次 Opt 起点；职责边界不变。

#### Removed Elements

None

#### Architecture Relations

None

## Impact

- Quality CLI：`src/core/quality/command-schema.ts`、`src/core/quality/engine.ts`、`src/commands/quality.ts`（review 输入与 status 输出）及其帮助与参考投影 `src/core/quality/protocol.ts`。
- Reviewer 工作面：`src/core/templates/workflows/reviewer.ts` 使用的 reviewKind 与输出 schema 不得包含 `clarification`。
- Apply 指引：`src/core/templates/workflows/apply-change.ts` 及生成的 `.xirang/references/xirang-apply-step-4-optimization.md`、`xirang-apply-step-5-seal.md`、`xirang-quality-cli.md` 与 `.pi/skills` 工作面。
- 测试：`test/core/quality/engine.test.ts`、Quality 命令与模板测试。
- 数据：v5 Quality JSON 新增一种 review 记录形状；schemaVersion 不变，既有记录保持有效。
