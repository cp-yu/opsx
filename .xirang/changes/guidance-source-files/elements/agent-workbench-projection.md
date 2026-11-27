---
entity: element-declaration
identity: agent-workbench-projection
kind: capability-specification
parent: project-tooling-configuration
title: Agent 工作面投影与同步
definition: Agent 工作面投影与同步是息壤按工具能力交付可用工作指导的能力。它按交付对象区分公共与阶段 skills、内部 Agent 制品和共享 references，并承担跨对象的登记、工具适配、确定性生成、受管同步与一致性验证；具体角色执行和用户语义决策由对应 Agent 承担。
---

## ADDED Sections

### Section: 指导源文件与组装

息壤交付的静态指导正文 SHALL 以随安装包发布的 Markdown + YAML frontmatter 源文件维护，代码只负责读取与组装，不内嵌正文。源文件位于安装包 `guidance/` 下：`skills/<skill>.md` 对应 common 与各阶段 SKILL.md，`agents/<agent>.md` 对应内部 Agent 制品，`references/` 下的文件对应各 reference（含各制品写作指导），`fragments.md` 集中多处复用的短片段并按名称区分。一份交付文件对应一份源文件；只用一次的内容直接写入使用它的源文件；frontmatter 承载名称、描述等结构化信息。

正文 SHALL 以单独成行的命名占位（如 `{{model-context-entry}}`）引入共享片段或程序生成内容，名称经代码中的显式清单解析为 `fragments.md` 中的片段或生成函数；不使用 HTML 注释或路径 include 表示引用。必须与代码保持一致的内容（如 Quality 命令的参数与输入形状、阶段表）SHALL 由程序生成，不另建源文件。源文件 SHALL 以 Node.js path API 相对安装包根定位，在 Windows、macOS、Linux 上一致。

- 源文件引用清单中不存在的占位名：生成失败，报告源文件与占位名，不交付含未解析占位的内容。
- 清单中某条目未被任何源文件使用：一致性验证报告该条目。
- 源文件缺失或不可读：报告该源文件路径，不以空内容代替。
