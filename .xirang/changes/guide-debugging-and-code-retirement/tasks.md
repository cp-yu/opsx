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
  - Verify: 验证 POSIX 工作面的诊断入口均指向同一项目级指引，常规任务不预读；本次不要求 Windows 验证，后续 Review 不将其列为待补项；按设计对照两种空路径契约的实际修复位置与结果，区分一次未复现和已修复；退役期间后来出现意外故障时，观察诊断入口是否在故障发生后才触发。不以文件存在证明行为改善。

- [x] G2: 在替换或移除行为时退役专用实现，保留有效职责和未经授权处置的用户数据
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `apply` / Section "实现取舍与维护质量"
  - Contract: `apply-role` / Section "写入项目实现"
  - Contract: `review` / Section "评估目标实现质量"
  - Contract: `reviewer` / Section "独立取得 Review 证据"
  - Verify: 适用角色可取得同一退役指引，完整工具工作面交付全部 43 份且不扩展无工具清单；对照设计中的 v1 情境，分别说明 Apply 的实现及样例数据结果和 Reviewer 对两个独立缺陷取得的证据，报告未测范围。
