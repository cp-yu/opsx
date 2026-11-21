## Why

Apply 可能让每个反例都转绿，却没有兑现完整承诺；Reviewer 也可能逐轮发现当时就可辨认的相邻路径。目标是让两者从首次工作起都能判断完整用户行为，并让一次有效反馈足以指导修正，而不是用 Review 轮数衡量质量。

## What Changes

- 让 Apply 与 Reviewer 共用从契约到可观察结果的判断标准，保留各自对实现、归因和独立验证的职责。
- 按原因和受影响路径处理故障，明确无效委派、有效 FAIL、不同归因与承诺再次失守时的不同处置。
- 只调整这两个工作面的提示词及其共享片段；更新生成面和相关验证。不变更 CLI、Quality JSON、其他角色、质量门禁或审查阶段。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `apply`、`apply-role`：活动与执行身份对完整行为、因果修正及范围裁决的责任。
- `apply-workflow`、`apply-quality-integration`：从首次实现到受理 Review、验证修正和重新送审的指导。
- `task-decomposition`、`recovery-protocol`、`tdd-checkpoints`：按证据处理目标失败、复发与难测行为，保留有效的 RED/GREEN 和 mock 边界。
- `review`、`reviewer`、`reviewer-protocol`：当前提交的独立检查、finding 的证据范围与复发判断。
- `agent-prompt-guidance`：两工作面共用的行为判断片段和呈现位置。

### Architecture Source

- `apply-quality-integration` 复用现有 `capability-specification` Kind，完整表达质量交接能力的范围、机制、异常和验收；identity 与父级不变。
- `recovery-protocol` 更新 Declaration 的定义，表达按诊断证据和裁决边界恢复，而非依赖固定次数。
- 不新增或删除 Element，不重挂父级，不改 Metamodel、关系、View 或其他 Element 的 Kind。

## Impact

影响 `src/core/templates/workflows/{apply-change,reviewer}.ts`、双方专用的共享片段、生成的 Apply skill / Step 3 reference / Reviewer 及相应测试。不改 Formal 或历史 Change 作为实现捷径，不新增运行时依赖或状态。
