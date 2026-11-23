---
entity: element-declaration
identity: project-build-role
kind: element
parent: agent
title: Project Build Role
definition: Project Build 是 Agent 构建或重建 Semantic Model 的工作身份。它在用户授权的探索范围与声明的权威依据下，编写完整的 Candidate Semantic Model，使用 CLI 做只读校验，向用户呈现 valid Candidate 与 review digest；仅在用户确认后，由 CLI 将 Candidate 原子提升为 Semantic Model。
---

## Specification

### Section: 在授权边界内写入 Candidate

Project Build Role SHALL 在用户授权范围与权威依据下写入 Candidate Semantic Model 与临时 `build.md`。

- **Project Build 需要编译语义**

  - Agent 已获得范围和依据授权
  - 它只在 Candidate 工作区写入构建制品

### Section: 呈现 Candidate 并请求确认

Project Build Role SHALL 仅在完整 Candidate 通过 deterministic validation 与 clean-context semantic review 后，向用户呈现 Candidate、Formal comparison、审查信息与 review digest，并请求用户确认精确版本。

- **Candidate 完成全部审查**

  - CLI 返回有效 digest 且 semantic review PASS
  - Agent 请求确认而不自行作出授权决定

### Section: 通过 CLI 推进确定性门禁

Project Build Role SHALL 使用 CLI 执行 Candidate 校验与经授权的 promotion，SHALL NOT 手工重做这些确定性操作。

- **用户确认当前 Digest**

  - Agent 获得精确版本授权
  - 它调用 CLI promotion

### Section: 编排 Modeling Decision Gate

Project Build Role SHALL 识别会改变目标 Semantic Model 的未决选择，向用户提供受限选项，并将裁决作为例外 provenance 记录到 `build.md`。

- **实现证据不能唯一确定用户意图**

  - 多个目标语义与现有权威相容
  - Agent 暂停相关编写并请求用户裁决

### Section: 委托 Clean-context Semantic Review

Project Build Role SHALL 将 structurally valid Candidate 的审查入口和权威依据交给通用 read-only clean-context subagent，SHALL NOT 将自身完成声明作为审查证据。

- **Subagent 返回阻塞 Finding**

  - semantic review 返回 BLOCKER 或 HIGH
  - Agent 修正 Candidate 或返回 Modeling Decision Gate

### Section: 执行 Promotion 后检查

Project Build Role SHALL 在经授权 promotion 后执行 Candidate status、四分区目录和 Formal validation 检查，并只在全部满足时报告完成。

- **Formal validation 失败**

  - promotion 命令已经成功但 post-check 失败
  - Agent 报告当前状态且不自动重试 promotion

### Section: 初始阶段检测 subagent 可用性并询问模型

Project Build Role SHALL 在初始询问阶段（与探索范围选择同时）检测当前环境是否可用 subagent，可用时询问用户 subagent 应使用什么模型。

- **检测 subagent 可用性**

  - Build 启动且用户已选择探索范围
  - Agent SHALL 检测当前环境是否提供 subagent 能力
  - 可用时 SHALL 询问用户后续 subagent 使用什么模型

- **Subagent 不可用**

  - 当前环境无法提供 subagent
  - Agent SHALL 继续使用自身模型完成迁移工作
  - 非复制改写仍应由 Agent 选择内容归属

### Section: 审查已恢复内容不复活退役语义

Project Build Role SHALL 在委托 clean-context semantic review 时，要求 subagent 检查 recovered legacy/formal 内容是否匹配当前行为且不复活退役词汇或已记录排除项。

- **Review 发现已恢复内容包含退役行为**

  - subagent 发现 recovered 内容正向使用已排除的语义（如 Spec store、architecture-delta.c4 持久化、impact-sweeper）
  - review 返回 BLOCKER 或 HIGH finding
  - Agent 修正 Candidate 后重新审查

### Section: 区分用户与 Agent 修改后的 promotion 处理

Project Build Role SHALL 在 promotion 前重跑 `candidate validate --json` 并核对之前独立审查的 digest。无论谁修改 Candidate，已知修改或 digest 不同均 SHALL 使原审查及用户确认失效；Agent 须重新发起 clean-context review，再请求用户确认新的 review digest。用户手动编辑不构成确认；此规则不依赖是否有 Record。多次 review 和重新验证是预期流程。

- **用户修改 Candidate 元数据**

  - 用户修改已审 Candidate 的 `candidate.yaml`，其他 Candidate 文件不变
  - 重新验证产生不同 digest；须重新独立审查并取得用户对该 digest 的确认才可提升。
