---
entity: element-declaration
identity: review
kind: element
parent: quality
title: Review
definition: Review 是 Quality 中由 clean-context Reviewer 独立评估实现正确性的活动，独立承载基于证据的结论与修正意见。每条 Review opinion 绑定一个已提交的 Git commit；Review 不修改项目、不管理代码恢复，也不替主 Agent 决定优化价值或最终验证范围。
---

## MODIFIED Sections

### Section: 在 Clean Context 中独立评估

Review SHALL 由 Reviewer 在不受 Apply 上下文影响的 clean context 中执行。

- **Review 开始**

  - 当前状态可供评估
  - Reviewer 使用隔离上下文

Review SHALL 独立判断当前受审状态。判断同一承诺是否再次失守时，以有关提交和当时契约为据，不将后来引入的回归误报为前轮遗漏。

### Section: 输出 Required Corrections 或证据缺口

证据缺失、证据矛盾或实现不符合目标时，Review SHALL 输出 Required Corrections 或明确证据缺口。

- **发现阻塞问题**

  - 当前实现未满足门禁
  - 问题返回 Apply

Review SHALL 在本轮核查有依据关联的受影响路径，以各路径的预期和实际结果界定修正范围；报告有证据的原因，未确定根因不妨碍报告已证实的故障。

### Section: 评估目标实现质量

Review SHALL 在受托质量维度内评估完整性、正确性、一致性、项目约束和必要清理。`full-change` 覆盖完整累计 Change；`incremental` 覆盖受托的累计 Opt 改动与受影响行为；`supplemental` 覆盖原有 Change 缺陷的修复与影响。按维度分工时，每位 `full-change` Reviewer 在自己的维度内仍审查完整 Change；委派覆盖不到完整 Change 时交回主 Agent 重新委派，不产生 FAIL opinion。主 Agent收齐维度结论后合并为一条意见，失败或未解决的必需维度不得合并为 PASS。

Review SHALL 从用户起点核对完整承诺；行为跨步骤时检查实际连续结果，不以各步骤独立通过代替。若契约区分不同入口，验证其区分条件及相应结果。
