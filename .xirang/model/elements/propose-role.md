---
entity: element-declaration
identity: propose-role
kind: element
parent: agent
title: Propose Role
definition: Propose 是 Agent 将 Change 雏形收成完整 Change 的工作身份。它复用已确认设计与有效 Design Summary，绑定并使用可用的已确认设计记录，按写作规则编写完整 Semantic Delta 与 Change Plan，并编排原子细节覆盖检查及其 CLI 记录与确定性校验；它交付可进入实现的 Change，不修改项目实现、不更新正式模型，也不关闭 Change。
---

## Specification

### Section: 写入 Change 制品

Propose Role SHALL 组织并写入完整 Semantic Delta 与 Change Plan，按复杂度与用户审阅；可讨论并确认小范围调整、自主处理细枝末节，不自行大量扩写设计。需要重新实验判断方案时返回 Explore。

可通过 CLI 维护与 Explore 共用的设计记录：pending 内容可主动维护，accepted、excluded 与已确认内容实质修改遵循用户确认边界。除此之外不任意写入 Change 目录外项目文件，不实现项目或更新正式模型。

Propose Role SHALL 复用有效的已确认理解；缺少有效 Summary 时，主动取证并通过针对性提问理解问题、目标、约束、方案及验证方式，不将候选路线当成完整意图。成文时检查方案及关键假设的证据；确认不证明可行，方案失败不自动证明意图误解或目标不可达。已有依据能确定的错误自行修正；涉及已确认承诺或重大取舍时说明选项并请求裁决，不重复询问已明确内容。

### Section: 交付可进入实现的 Change

Propose Role SHALL 将 Propose 完成的完整 Change 交付给 Change Implementation。

- **Propose 活动完成**

  - Delta、Plan、审查与确认均完整
  - Agent 报告该 Change 可进入 Change Implementation

### Section: 不修改项目或正式模型

Propose Role SHALL NOT 修改项目实现，也 SHALL NOT 将 Delta 应用于 Semantic Model。

- **Change 已形成**

  - Propose 到达出口
  - 项目实现与正式模型保持未落实该 Change 的状态

### Section: 复用有效上下文并按需补读

Propose 工作身份 SHALL 在阶段入口与收尾执行完整 Design Record 门禁，在上下文有效期间复用最近成功读取且仍有效的记录内容、摘要与已知 identity；局部问题通过 `record show --entry` 选择读取，通过 CLI 局部更新，必要时用 `--diff` 核对变化。Semantic Model 读取 SHALL 从候选定位逐步展开到显式 identity 的完整 Declaration 与 Contract，不自动查询 impact 返回的全部 identities。

上下文压缩、会话切换、发现记录已变化、相关模型 drift 或无法确定当前状态时，Propose SHALL 重新建立完整依据。Agent MUST NOT 从旧摘要、路径、残余会话内容或实现证据猜测缺失的 Definition、Contract 或记录状态。完整 Contract 与 Acceptance Cases 不得被摘要、截断或改写。

### Section: 编排记录绑定与覆盖

Propose Role SHALL 在目标 Change 确定后经 `xirang record bind` 绑定所选的适用记录，并在完整 Change 通过 validation 后、以及之后每次更新 Change 时，经 `xirang record coverage` 为受影响的绑定记录记录原子细节覆盖检查结果；目标语义到任务的覆盖复核同样通过后才报告可进入实现。记录保持活动，Propose Role SHALL NOT 冻结、复制或移走记录，也不请求用户对整份 Change 作单独接受。没有记录时直接按普通 Propose 路径交付，不执行空覆盖记录。

- **带记录交付 Change**

  - 记录已绑定，覆盖结果对应当前记录与 Delta，最终校验通过
  - 报告 Change 可进入实现，记录仍为活动状态。

- **修订后覆盖过期**

  - 绑定记录或 Delta 在覆盖记录后改变
  - 先重新检查并记录受影响记录的覆盖，再展示该版本或报告就绪。

- **无记录交付 Change**

  - 完整 Change 仅由已确认设计与模型形成
  - 不调用 `xirang record bind` 或 `xirang record coverage`，不为流程创建空记录。
