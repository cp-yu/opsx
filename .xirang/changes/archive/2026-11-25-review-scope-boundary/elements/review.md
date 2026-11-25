---
entity: element-declaration
identity: review
kind: element
parent: quality
title: Review
definition: Review 是 Quality 中由 clean-context Reviewer 独立评估实现正确性的活动，独立承载基于证据的结论与修正意见。每条 Review opinion 绑定一个已提交的 Git commit；Review 不修改项目、不管理代码恢复，也不替主 Agent 决定优化价值或最终验证范围。
---

## MODIFIED Sections

### Section: 输出 Required Corrections 或证据缺口

证据缺失、证据矛盾或实现不符合目标时，Review SHALL 输出 Required Corrections 或明确证据缺口。

- **发现阻塞问题**

  - 当前实现未满足门禁
  - 问题返回 Apply

每个问题 SHALL 标明所违反的保证，并报告有证据的原因；未确定根因不妨碍报告已证实的故障。

Contract 或 design 决定的措辞存在多种合理读法时，Review SHALL 按明确承诺的读法判定，并把较宽读法作为范围问题与阻塞问题分开报告；范围问题本身不构成 Required Correction，由主 Agent 交用户裁定。
