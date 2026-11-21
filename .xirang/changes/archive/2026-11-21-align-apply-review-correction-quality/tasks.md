## Goals

- [x] G1: 让 Apply 与 Reviewer 从同一完整用户承诺出发，分别判断实现与证据。
  - Contract: `agent-prompt-guidance` / Section "从契约出发的行为检查"
  - Verify: 两个受管工作面在各自开始判断时取得同一标准；从默认配置生成到检查的连续行为不能被两个孤立成功替代，同一输入要求不同结果时分别核实，不把规则扩展给其他阶段。
- [x] G2: 让 Apply 选择高效实现，按原因和受影响路径处理修正与复发。
  - Contract: `apply` / Section "处理 Required Corrections"
  - Verify: 面对草稿被交付检查阻断，既核实触发样例，也验证未点名的呈现和交付边界；更强归因能解释原故障，单个反例转绿不能直接交付。同一承诺再失守时重新判断而非按次数升级，目标或范围冲突才由用户裁决。
- [x] G3: 让独立 Review 在本轮揭示受影响行为，协调者按有效意见处理交接。
  - Contract: `apply-quality-integration` / Section "Business Logic"
  - Verify: Reviewer 先独立判断当前状态再核对历史，已证实缺陷能在根因未明时报告。checkout 错误或审查中换 HEAD 时不伪造 FAIL 或拼接提交；维度齐全后合并一次，实际失败经修正验证并提交后重新完整审查。
- [x] G4: 确认新指导的实际行为效果与适用限制。
  - Contract: `agent-prompt-guidance` / Section "从契约出发的行为检查"
  - Verify: 在相同提交与输入、未泄露后续意见时，可区分真正的跨路径判断与只命中已知样例；同时呈现遗漏、返工、误报、无关改动及未参与设计的样本结果，不以少审几轮或模板措辞相同冒充有效。

## Required Corrections

- [x] [artifact_fix] 适用时，新能力与缺陷修正均在实现后重跑修改前的同一行为检查，缺陷修正额外验证受影响入口。
- [x] [artifact_fix] 主 Agent 在写入意见前核对实际待交付 checkout 和目标提交；即使所有意见一致，也不接收针对错误提交的意见。
- [x] [artifact_fix] 定位默认配置的漏检路径，以对照检查指导效果并报告仍存在的遗漏；不以对照已执行或少审几轮证明漏报降低。
- [x] [artifact_fix] 明确用户单独授权纳入基线的 Propose 去重规则与本 Change 的交付范围。
- [x] [artifact_fix] Reviewer 在取证前独立核对启动 checkout；委派路径即便指向同名分支、同隔离元数据的另一个 checkout，也须报告输入错误并且不出具意见。
