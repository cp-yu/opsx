---
operation: MODIFIED
entity: element-declaration
identity: propose-role
kind: element
parent: agent
title: Propose Role
definition: Propose 是 Agent 将 Change 雏形收成完整 Change 的工作身份。它复用已确认设计与有效 Design Summary，绑定并使用可用的已确认设计记录，按写作规则编写完整 Semantic Delta 与 Change Plan，并编排原子细节覆盖检查及其 CLI 记录与确定性校验；它交付可进入实现的 Change，不修改项目实现、不更新正式模型，也不关闭 Change。
---

## REMOVED Sections

### Section: 编排确认记录消费

## ADDED Sections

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
