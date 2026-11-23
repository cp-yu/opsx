---
entity: element-declaration
identity: apply
kind: element
parent: change-implementation
title: Apply
definition: Apply 是 Change Implementation 中落实 Change 项目改动的活动，独立承载按 Expected Semantic Model、Change Plan 与当前状态实施普通项目工作及处理相应修正。存在 tasks.md 时按执行与验证安排推进，并将结果交给 Verify；优化阶段集成受托 Opt 的实施与主 Agent 的最终验证编排，不承担逐方向选择协议或模型同步归档。
---

## ADDED Sections

### Section: 送审前按保证自查
每次请求 Review（包括可选的提前部分审查）前，Apply SHALL 按共享的保证检查标准分析实现机制，在对话中展示受审工作建立或影响的每项保证、其可能失败的情况，以及每种情况的证据或排除理由。清单只出现在对话中，不写入 `tasks.md`、`design.md` 或其他文件；不规定表格等呈现格式。自查发现确有问题的情况时，Apply SHALL 先自行修补并再次自查，直到自己看不到问题才送审，不依赖 Reviewer 逐轮发现。

- **自查发现问题先修补**
  - 清单中“受管祖先目录是符号链接”这一情况没有能失败的证据，补测后确认实现会经过该链接
  - Apply 修复并重新自查，全部情况均有证据或排除理由后才送审

## MODIFIED Sections

### Section: 处理 Required Corrections
普通实现收到 Required Corrections 时，Apply SHALL 把 findings 当作证据而非处方，逐条对照自己送审前的保证清单，说明该保证为何没守住：清单未列出该情况、列出的证据没有测出、后来的改动破坏了它，或需求本身变化。与 finding 归因不同时，须证明新的归因能解释原故障。修正范围由契约和已证实的原因界定，而非以 findings 清单为限。完成修正后，对修正影响的每项保证重新自查，形成新提交，才交付完整独立 Review。同一保证再次失守时，先重新列出该保证的完整清单并重新评估实现方法，再修改；仅需裁决意图或范围时才交回用户。目标和修正进度由主 Agent 按需更新，Reviewer 与 Quality CLI 不自动修改任务文件。Opt 引入的问题按证据修正或撤销；基线漏掉的本 Change 缺陷经修复后须独立针对性审查。
