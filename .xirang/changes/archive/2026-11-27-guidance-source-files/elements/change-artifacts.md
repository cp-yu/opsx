---
entity: element-declaration
identity: change-artifacts
kind: element
parent: change-plan
title: Change Artifacts
definition: Change Artifacts 定义 Change 制品集合的结构化语义：proposal/design/tasks 作为 compilation scaffolding，四分区 Semantic Delta 作为 behavior/architecture source；effective diff 仅由只读 `xirang validate --change` 以 ephemeral text/JSON 输出提供，不存在持久化 review artifact；Validation commands 保持只读，generated write behavior 由显式 workflow command 持有。
---

## MODIFIED Sections

### Section: 结构化文件定义

每个 Change 制品的写作指导源文件 SHALL 在 frontmatter 为受管 source 与 scaffolding 提供结构化 `FileDefinition`。Validation commands SHALL 保持只读；effective diff 仅由只读 `xirang validate --change` 输出，不持久化；generated write behavior SHALL 由显式 workflow command 持有。

- **内置 artifact definition 可解析**

  - 系统加载各制品的写作指导源文件
  - 每个 FileDefinition SHALL 通过格式校验
  - Agent SHALL 可区分 semantic source、scaffolding 与只读 diff preview

- **不完整 definition 被拒绝**

  - definition 缺少必填 boundary 或 write policy
  - 加载写作指导 SHALL 失败并报告制品与字段路径

- **Validation contract 保持只读**

  - definition 投影 validation commands
  - SHALL 只列出只读 checks
  - 不存在 review artifact 生成命令；diff 呈现保持只读

- **无持久化 review artifact 定义**

  - FileDefinition 描述 effective diff 呈现
  - SHALL 仅通过只读 `xirang validate --change` 提供 ephemeral text/JSON preview
  - SHALL NOT 定义、生成或持久化 review artifact 文件
