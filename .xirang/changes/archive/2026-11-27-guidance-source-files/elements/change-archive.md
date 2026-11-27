---
entity: element-declaration
identity: change-archive
kind: capability-specification
parent: change-closure
title: Change Archive
definition: Change Archive 是 CLI 结束活动 Change 的统一能力。它按用户选择在一次调用中交付模型更新并留档，或只封存放弃的方案；它保留原始制品，不判断实现质量、不执行 Git 写操作。
---

## ADDED Sections

### Section: Archive 通过有效配置消费 git 配置

本节仅适用于本次成功交付的默认或 quick 归档。

archive 流程 SHALL 通过 `xirang config project` 返回的归一化有效配置消费 `git` 配置节点，而非直接读取 raw YAML 键。

- **有效配置被 archive 消费**

  - archive 需要决定归档后 git 流程的 commit message 模板与 merge 策略
  - archive SHALL 从有效配置读取 `git.commitMessage.*`、`git.merge.strategy` 与 `git.branch.deleteAfterArchive`
  - SHALL NOT 在模板正文里直接解析 config.yaml
  - 项目配置不存在或未声明相应 Git 策略时，`xirang config project --select git --json` SHALL 返回有效默认值：`git.merge.strategy: no-ff` 与 `git.branch.deleteAfterArchive: false`；已显式声明的有效值优先
  - 有效配置未指定 commit message 模板路径时 SHALL 使用内置模板

- **退役字段不再出现**

  - archive 查询有效配置
  - 结果 SHALL NOT 含 `git.autoCommit` 等退役字段

- **Archive guidance 遵循共享配置使用规则**

  - the skill explains model application during delivery or Required Corrections handling
  - prose guidance SHALL 遵循 common 的配置使用规则
  - SHALL preserve canonical structure and normative tokens unchanged

## REMOVED Sections

### Section: Archive 通过 projection 消费 git 配置
