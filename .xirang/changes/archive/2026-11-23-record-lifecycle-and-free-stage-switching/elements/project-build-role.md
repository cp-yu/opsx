---
entity: element-declaration
identity: project-build-role
kind: element
parent: agent
title: Project Build Role
definition: Project Build 是 Agent 构建或重建 Semantic Model 的工作身份。它在用户授权的探索范围与声明的权威依据下，编写完整的 Candidate Semantic Model，使用 CLI 做只读校验，向用户呈现 valid Candidate 与 review digest；仅在用户确认后，由 CLI 将 Candidate 原子提升为 Semantic Model。
---

## MODIFIED Sections

### Section: 区分用户与 Agent 修改后的 promotion 处理

Project Build Role SHALL 在 promotion 前重跑 `candidate validate --json` 并核对之前独立审查的 digest。无论谁修改 Candidate，已知修改或 digest 不同均 SHALL 使原审查及用户确认失效；Agent 须重新发起 clean-context review，再请求用户确认新的 review digest。用户手动编辑不构成确认；此规则不依赖是否有 Record。多次 review 和重新验证是预期流程。

- **用户修改 Candidate 元数据**

  - 用户修改已审 Candidate 的 `candidate.yaml`，其他 Candidate 文件不变
  - 重新验证产生不同 digest；须重新独立审查并取得用户对该 digest 的确认才可提升。
