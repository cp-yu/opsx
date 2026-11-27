---
entity: element-declaration
identity: quality-writeback
kind: element
parent: quality
title: Quality Writeback
definition: Quality Writeback 是 Quality opinion 与 Seal 声明的唯一持久化能力，负责单一 Git-tracked JSON record 的原子更新、CAS revision 与 Review/Opt 历史保留。它不修改 `tasks.md`、不保存代码快照或测试输出、不维护额外 log/evidence 文件；修正与任务状态由主 Agent 处理。
---

## REMOVED Sections

### Section: 回写内容遵循 runtime projection
