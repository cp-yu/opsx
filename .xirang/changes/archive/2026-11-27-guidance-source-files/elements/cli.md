---
entity: element-declaration
identity: cli
kind: element
parent: interaction-surfaces
title: CLI
definition: CLI 是息壤的配置与确定性操作界面。它建立和维护息壤工作区、项目配置与所选 Agent 工具集成，提供模型与 Change 查询、状态管理、程序化校验、验证证据持久化及原子状态转换，并投影供 Agent 按需读取的工作指导、模板与 references。它负责可复现的操作和明确的结果与诊断，不替代用户授权或 Agent 的语义判断。
---

## ADDED Sections

### Section: 命令帮助

CLI SHALL 统一通过目标命令的 `--help` 提供命令帮助：`xirang --help` 显示顶层命令，命令组的 `--help` 显示其子命令，具体命令的 `--help` 显示用法、选项与输入要求。顶层与各命令组 SHALL NOT 注册 `help` 子命令，也不提供 authoring 等专用帮助入口。

命令帮助 SHALL 只说明如何调用命令及其接受的输入，包括 CLI 会校验的条件；SHALL NOT 包含 Agent 何时执行某项工作、如何处理用户裁定或失败后恢复等工作流程指导，这些由 skill 与 reference 交付。

- 用户运行 `xirang help` 或 `xirang help authoring semantic-delta`：报告未知命令，非零退出。
- 用户运行 `xirang arch --help`：列出 arch 的子命令，不含 `help` 子命令。
- 用户运行 `xirang quality review --help`：显示用法、选项与输入 JSON 要求，不含何时发起 Review 或如何处理 QUESTION 的指导。

## MODIFIED Sections

### Section: Semantic Delta 制品身份

CLI SHALL 以 semantic-delta 统一标识内置 Change 制品定义中的四分区语义差量制品；状态、依赖与项目规则选择使用同一身份。config project --artifact semantic-delta SHALL 取得 rules.semantic-delta；只读查询不改写模型、Change 或配置。

## REMOVED Sections

### Section: 提供 model-driven authoring help
