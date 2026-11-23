---
entity: element-declaration
identity: semantic-model-build
kind: element
parent: realization-process
title: Semantic Model Build
definition: Semantic Model Build 是 Realization 推进过程中构建或重建 Semantic Model 的过程。它在用户授权的探索范围与声明的权威依据下，由 Agent 编写完整的 Candidate Semantic Model，由 CLI 做只读确定性校验并给出 review digest，用户确认后由 CLI 原子提升为 Semantic Model 并保留必要 history；本过程不通过 Semantic Delta 演进模型，也不落实单次 Change 的项目改动。
---

## MODIFIED Sections

### Section: 确定性校验后执行独立语义审查

完整 Candidate 通过 `candidate validate` 后，Semantic Model Build SHALL 启动一个新的 read-only clean-context 通用 subagent，要求其自行读取 `candidate.yaml`、`build.md`、四分区、权威来源、必要证据与 validation 结果并审查授权完整性和语义正确性。

- **Candidate 结构有效**

  - deterministic validation 没有 ERROR
  - Build 在向用户呈现 digest 前执行独立 semantic review

- **可选 subagent 加速探索**

  - 并行探索有助于 Agent 理解用户批准的项目范围
  - Agent MAY 使用 task-specific prompts 调用 subagents
  - Candidate validation 与 promotion SHALL NOT 依赖 subagent availability 或固定 subagent role

### Section: 复用确认记录形成 Candidate

Semantic Model Build SHALL 使用统一中间设计记录格式及共享写作、确认权和覆盖规则，实例与 Change 记录隔离。用户确认即授权记录，只报告局部变更；记录容纳当前设计及显式决策状态，不将旧格式或 pending 当作确认。

存在记录时重载、调和冲突，仅将已采纳且适用的规范内容编写为 Candidate；拆出条件、数值、例外、时序与原样正反例的原子细节，给出 Candidate 中的位置与摘录，经 xirang record coverage --candidate 记录。影响目标的 pending 问题先解决，不适用项说明理由；excluded 与 informative 保留必要依据，不强造义务。结构部分与 Candidate 逐字段比对。用户例子写为具体验收内容，不能泛化。

无记录时 build.md 的授权范围须声明用户豁免或本次无 normative 内容，未声明阻塞 promotion readiness，不创建空记录。沿用 Candidate review、digest、promotion 与 history，不增加 Design Summary 门禁；覆盖记录后才复制记录来源。

## REMOVED Sections

### Section: 交接记录后确认精确 Candidate

## ADDED Sections

### Section: 复制记录来源后确认精确 Candidate

Build SHALL 在覆盖结果经 CLI 记录后，将活动记录的精确字节复制为 active Candidate 的 `record-source.md`，不通过专门的 CLI 交接命令。无论首次复制或恢复已有 Candidate，复制前 SHALL 验证 Candidate 路径经过的目录真实存在且不是链接，目的文件缺失或为非链接的普通文件；不符即停止，既不改路径，也不写入链接目标。复制不直接写入已有目标文件；合法的 UTF-8 来源使用 CRLF 时也原样复制；再以 `xirang candidate validate` 校验覆盖结果与该快照及 Candidate 对应、结构逐字段一致，并对带来源的最终 Candidate 执行既有独立审查与用户 digest 确认。请求最终确认前及确认后、调用提升前，Build SHALL 以覆盖中的文件名将当前活动 Record 与来源快照逐字节比较；缺失、不可读或不一致 SHALL 阻止提升，按当前来源重新取得适用覆盖、复制、确定性校验、独立审查与确认。复制后活动记录再变化时 SHALL 重新检查覆盖并重新复制。用户或 Agent 对 Candidate 的修订均使之前的独立审查和摘要确认失效；无 Record 时也适用，用户编辑不替代确认。源或目标变化使受影响覆盖与确认失效。活动记录在复制时保留；仅当 Candidate 成功提升且活动记录与已提升快照字节一致时清理，否则保留，Build 在提升后报告实际结果。豁免或无记录时 SHALL 跳过覆盖与复制并在 promotion readiness 前核对已声明的记录决策，SHALL NOT 跳过确定性校验或独立语义审查本身。来源快照与覆盖结果 SHALL 进入 history 而不进入正式模型。

- **确认最终带来源版本**

  - 覆盖已记录，活动记录被复制为来源快照
  - candidate validate 通过后以带来源的最终 Candidate digest 完成审查与确认

- **复制后记录又被修订**

  - 用户在复制后修订活动记录
  - 重新检查覆盖并重新复制，旧 digest 与审查不再有效

- **来源校验失败**

  - candidate validate 报告覆盖过期或结构不一致
  - 阻塞 promotion readiness，活动记录保持不变

- **豁免时跳过复制但不跳过校验**

  - 来源已声明豁免或无记录
  - 跳过覆盖与复制并在 promotion readiness 前核对 `build.md` 上的记录决策
  - 确定性校验与独立语义审查仍照常执行
