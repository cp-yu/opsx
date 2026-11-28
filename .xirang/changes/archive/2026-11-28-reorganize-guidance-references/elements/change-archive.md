---
entity: element-declaration
identity: change-archive
kind: capability-specification
parent: change-closure
title: Change Archive
definition: Change Archive 是 CLI 结束活动 Change 的统一能力。它按用户选择在一次调用中交付模型更新并留档，或只封存放弃的方案；它保留原始制品，不判断实现质量、不执行 Git 写操作。
---

## MODIFIED Sections

### Section: Boundary commit SHALL 覆盖完整 diff 清单与承载 commits
Boundary commit message 的 `## Changes` 章节 SHALL 如实列出 diff 清单中存在但归档制品未提及的文件；`Implementation:` footer SHALL 记录 effective diff 范围，并列出承载该 diff 的 commits（含 `wip: opt-*` checkpoint commits 与刚创建的普通 implementation commit）。

- **diff 清单中归档制品未提及的文件如实列出**

  - agent 生成 semantic boundary commit message
  - `git diff --name-only <base>..<head>` 包含归档制品未提及的文件
  - `## Changes` 章节 SHALL 如实列出这些文件并描述改动原因
  - SHALL NOT 省略或隐藏未提及文件

- **Implementation footer 列出承载 commits**

  - agent 生成 semantic boundary commit message
  - `Implementation:` footer SHALL 记录 `Implementation: <base>..<head> (carried by <commits>)` effective diff 范围
  - 承载 commits 列表 SHALL 包含 `wip: opt-*` checkpoint commits 与刚创建的普通 implementation commit

- **非 git 仓库时只报告归档结果**

  - 项目根目录不是 git 仓库
  - archive skill SHALL 报告 archive CLI 已完成的归档结果
  - SHALL NOT 尝试执行 git 提交、合并或分支清理

- **agent 继续 git 流程**

  - archive CLI 完成 sync 与 mv
  - archive skill SHALL 由 agent 继续处理 git 提交流程
  - agent SHALL 按顺序处理：残余实现 diff 提交（如有）、semantic boundary commit、Xirang/docs 归档制品提交
  - agent SHALL 在生成归档制品 commit message 前读取 `git.commitMessage.archive` 指向的用户模板，未配置时读取 `.xirang/references/archive/commit-archive.md`

- **存在未提交实现变更**

  - archive CLI 完成 sync 与 mv
  - 工作区仍存在未提交的真实项目实现变更
  - agent SHALL 先创建普通 implementation commit
  - 该 commit SHALL 只承载尚未提交的真实项目实现变更
  - agent SHALL 在该 commit 之后继续创建 semantic boundary commit
