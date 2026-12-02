---
entity: element-declaration
identity: agent-tool-integration
kind: element
parent: project-tooling-configuration
title: Agent 工具集成选择与维护
definition: Agent 工具集成选择与维护是 CLI 中为所选 Agent 工具选择、安装、刷新与同步生成制品的元数据能力。它维护各工具的 skillsDir/agentsDir/agentFormat 路径元数据与 workflow 引用的显式工具表面调用语法，使生成与更新行为在支持平台上保持一致。
---

## Specification

### Section: 声明工具路径元数据

Agent 工具集成 SHALL 为每个受支持工具声明 skills 生成路径、subagent artifact 路径与格式等元数据。

- **查询工具元数据**

  - 系统按 tool ID 查找工具条目
  - 支持 skills 的工具暴露 `skillsDir`，支持 tool-native subagent artifact 的工具暴露 `agentsDir` 与 `agentFormat`

- **不支持的工具**

  - 工具未声明所需元数据
  - 对应生成行为明确失败或跳过，不使用回退猜测

### Section: 使用显式工具表面调用语法

工作流调用提示 SHALL 只介绍全新安装后实际提供的 skill 入口。按 `workflowId` 识别已登记的阶段，从同一条目显式读取 `skillDirName`；不从阶段名拼接或猜测 skill 名称。

Codex 使用 `$<skillDirName>`、Claude Code 使用 `/<skillDirName>`、Pi 使用 `/skill:<skillDirName>`。这些是工具调用 skill 的原生写法，不代表 Xirang 安装独立命令文件。没有已确认原生快捷语法时（包括 OpenCode），提示使用具名 skill，不依赖旧安装留下的 command 文件。

通用工作流文档 SHALL 使用实际 skill 名称或自然语言请求；工具安装说明列出交付路径，不将旧命令目录列作安装目标。

### Section: 跨平台路径处理

Agent 工具集成生成的路径 SHALL 使用 Node.js path APIs 构造，不硬编码路径分隔符。

- **Windows 路径**

  - 在 Windows 上构造 skills 或 agents 路径
  - 使用 `path.join()` 且结果与 Unix 平台逻辑一致
