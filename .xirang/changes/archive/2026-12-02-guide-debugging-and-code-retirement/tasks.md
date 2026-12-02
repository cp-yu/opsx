## Goals

- [x] G1: 为实际需要诊断的 Apply 和 Reviewer 提供共享指导，使修复位置取决于契约而非报错处
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `apply` / Section "实现取舍与维护质量"
  - Contract: `apply-role` / Section "写入项目实现"
  - Contract: `review` / Section "评估目标实现质量"
  - Contract: `reviewer` / Section "独立取得 Review 证据"
  - Verify: 验证 POSIX 工作面的诊断入口均指向同一项目级指引，常规任务不预读；本次不要求 Windows 验证，后续 Review 不将其列为待补项；按 D3 使用已有实测核对两种空路径契约的实际修复位置与结果，区分一次未复现和已修复；新版边界用例中，核查先按条件读退役、后有独立意外故障才读诊断，多读或漏读均失败。不补跑旧版，不用提示文本代替行为证据。

- [x] G2: 在替换或移除行为时退役专用实现，保留有效职责和未经授权处置的用户数据
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `apply` / Section "实现取舍与维护质量"
  - Contract: `apply-role` / Section "写入项目实现"
  - Contract: `review` / Section "评估目标实现质量"
  - Contract: `reviewer` / Section "独立取得 Review 证据"
  - Verify: 适用角色可取得同一退役指引，完整工具工作面交付全部 43 份且不扩展无工具清单；复用设计中 v1 情境的实际轨迹，分别说明 Apply 的实现及样例数据结果和 Reviewer 对两个独立缺陷取得的证据，报告未测范围。

## Required Corrections

- [x] [artifact_fix] 按已确认边界明确本次 Agent 行为验收范围，不补跑旧版。
- [x] [code_fix] 移除本次对按需行为的提示文本断言，保留确定性交付检查；用新版实际轨迹验证退役至意外故障的边界，多读或漏读均不通过。
- [x] [code_fix] 补齐普通更新恢复两份参考、本仓库投影一致性及 Optimizer 依赖隔离的确定性验证。
