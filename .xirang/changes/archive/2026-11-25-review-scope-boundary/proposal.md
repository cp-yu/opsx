## Why

`apply-review-convergence` 经历 39 轮正式 Review、92 条 finding，其中 49 条来自该 Change 自己的两条宽泛设计决定（D5 23 条、D8 26 条）。框架共享的保证检查标准规定“只排除 Contract 或用户明确排除的情况，其余每种情况都须有证据”，未声明的情况都被视为必须覆盖；加上“缺少证据即 CRITICAL”，宽泛措辞被逐轮展开为子模块、符号链接链、非 UTF-8 文件名、仓库本地属性覆盖、局部变量改名、代码围栏样式等情况，审查无法收敛。该规则位于框架源码，影响所有使用 Xirang 的项目。

## What Changes

- Apply 与 Reviewer 共用的保证检查标准只纳入 Contract、design 决定与项目声明的支持环境所覆盖的情况；措辞存在多种合理读法时按明确承诺的读法判定，较宽读法作为范围问题交用户裁定。
- Reviewer 以独立的 `QUESTION` 标记报告范围问题，只有 QUESTION 时不判 FAIL；证据类 finding 写明当前结果、能穿过现有验证的合理回归及现有证据覆盖到哪一步。
- Apply 在修正、Opt 或 Seal 前把一轮意见的全部 QUESTION 一次交用户裁定，对确认结果一次修订；裁定写进规范原文。改动局限于点名 Section 时，Apply 通过新增的定点修订 reference 履行 Propose 职责：局部改写、一致性核对、校验与增量覆盖，不走 Propose 整份形成流程。较窄读法裁定不强制重新 Review；较宽读法的新增承诺按 Required Corrections 处理。
- Apply 收到 Review finding 时，在保证覆盖范围内找出能单独导致错误的条件再定修正范围；同一保证再次失守时，在上次送审版本上构造反例、判断共同原因，修后以同一反例和一个相邻案例复核，并说明证据边界。
- Propose 在保证的适用范围取决于入口、输入形式或环境时，写明覆盖与排除的部分。
- 本仓库 `stageRules.apply` 增加 Agent 指令测试与证据层次的项目规则；框架共享测试指导不变。
- 刷新受管工作面：跨版本用普通 `xirang update`，同版本用 `xirang update --force`；不修改 CLI、包版本、Quality JSON 结构或其他确定性门禁。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `agent-prompt-guidance`：共享保证检查标准的覆盖范围与范围问题。
- `review`：范围问题与阻塞问题分开报告。
- `reviewer`：交付意见时区分范围问题，证据类 finding 的内容。
- `reviewer-protocol`：QUESTION 的判定效力、格式与证据类 finding 的写法。
- `change-implementation`：纯措辞裁定下的阶段验证结果与 Seal 提交。
- `quality`：协调者在修正、Opt 或 Seal 前把 QUESTION 交用户裁定；Quality 收口区分受审提交和核实的纯措辞提交。
- `quality-orchestration`：Seal 的纯措辞裁定例外与恢复时的提交核验。
- `apply`：先处理 QUESTION、从 finding 推导反例再定修正范围；Apply 中设计修改按范围分流，送审自查仅列范围内情况。
- `apply-quality-integration`：QUESTION 裁定、定点修订与较窄读法不强制重审的编排，相关异常与验收案例。
- `recovery-protocol`：同一保证再次失守时的反例复核、共同原因与证据边界。
- `apply-workflow`：准备步骤对 Apply 中设计修改的分流。
- `propose`：写明保证的适用边界；Apply 中的定点修订；定点修订的增量覆盖。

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

- 框架源码：`src/core/templates/fragments/xirang-fragments.ts`（`CONTRACT_BEHAVIOR_GUIDANCE`）、`src/core/templates/workflows/reviewer.ts`、`src/core/templates/workflows/apply-change.ts`（含新 reference `xirang-apply-design-revision.md`）、`src/core/templates/workflows/propose.ts`。
- 受管生成工作面：Apply、Propose skill，`.xirang/references/`，各工具的 Reviewer agent 制品。
- 项目配置：本仓库 `stageRules.apply`。
- 相关模板测试；无 CLI、API、依赖或数据格式变化。
