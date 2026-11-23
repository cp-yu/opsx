---
operation: MODIFIED
entity: element-declaration
identity: status-command
kind: element
parent: deterministic-operations
title: Status Command
definition: Status Command 定义 xirang status 对 Change 制品、目标、绑定 Record 覆盖状态与默认 Quality 状态的查询，以及空查询和错误的结果。
---

## ADDED Sections

### Section: 报告绑定 Record 的覆盖状态

`xirang status --change "<name>"` SHALL 为该 Change 的每份绑定 Record 报告文件名、覆盖状态（current、stale 或 missing）以及相关范围是否发生 drift 与变化的 identity；判定规则由 Record 覆盖状态核对承担。查询只读，不重做覆盖检查，不修改 Record、覆盖结果或 Change。没有绑定 Record 时不报告记录项。`--no-quality` 不影响该报告。显式 `--no-records` 只跳过 Record 覆盖及相关 drift 查询，其余结果不变，可与 `--no-quality` 同时用于 Archive 制品预检。覆盖状态不改变制品与目标的 `ready`/`blocked` 含义；是否开始实现由 Apply 依据该报告判断。

- **绑定两份记录且一份过期**

  - Change C 绑定 r1、r2，r2 在覆盖记录后被修订
  - status 报告 r1 为 current、r2 为 stale，均无相关 drift。

- **相关范围被其他 Change 修改**

  - r1 的覆盖位置所在 Section 被另一个已归档 Change 修改
  - status 报告 r1 的相关 drift 及该 identity；覆盖状态按 Record 与本 Change Delta 是否变化单独报告。

- **没有绑定记录**

  - Change 未绑定任何 Record
  - status 不输出记录项，其余结果不变。
