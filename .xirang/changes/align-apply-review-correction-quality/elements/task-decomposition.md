---
entity: element-declaration
identity: task-decomposition
kind: element
parent: apply
title: Task Decomposition
definition: Task Decomposition 定义 Apply Phase 0 如何依据 `tasks.md` 中已形成的 task-level TDD 闭环执行实现工作、收集证据、更新进度并处理失败恢复。它不定义执行主体、任务调度方式或具体实现方法。
---

## MODIFIED Sections

### Section: 任务执行失败处理

目标验证失败时，Apply SHALL 保持该目标未完成，补齐证据后按恢复协议处理；恢复后只有适用验证通过才更新其完成状态。

补充上下文时，Apply SHALL 使用 Change artifacts、formal Contracts、Semantic Model navigation 与当前 code evidence；MUST NOT 读取或要求 code-map，也 MUST NOT 使用已移除的 query navigation options。

- **目标或验证方向不明确**
  - Apply 发现目标含糊
  - SHALL 先读取 proposal、design、Delta Contracts、formal Contracts 与项目代码；使用 `xirang arch impact` 和针对性 `xirang arch query --contract` 查明语义，不因首次模糊立即询问用户

- **项目上下文不足**
  - Apply 无法找到相关现有代码或测试
  - SHALL 使用 CodeGraph 或 `rg`/`read` 获取实现证据，将探索转为当前目标的可验证步骤，不从模型猜 code paths
