---
entity: element-declaration
identity: reviewer-protocol
kind: element
parent: review
title: Reviewer Protocol
definition: Reviewer Protocol 定义 Reviewer 角色与只读约束、commit-bound 输入合约、6 步验证协议、严重性阈值与证据标准、验证维度、结构化 Review opinion 输出合约及跨工具 skill 路径兼容。
---

## MODIFIED Sections

### Section: 6 步验证协议

Reviewer SHALL 对 `full-change` 中每个 Delta Section、`incremental` 与 `supplemental` 中受托语义和受影响行为执行 Locate → Read → Analyze → Cite → Judge → Explain。`full-change` 的质量维度可分工，但每个受托维度均覆盖完整累计 Change。Reviewer SHALL 依累计差异、Semantic Model 关系、仓库搜索和 Section 关键词主动发现关联的实现与测试文件，在正面或负面判断前读取每个相关文件，包括未修改的调用方；不要求遍历全仓库所有文件。PASS 需要明确的可引用的最终状态证据；文件内容判断引用文件位置，缺失性判断引用搜索与空结果，不以 diff hunk 单独证明行为。

Reviewer SHALL 先依据当前契约、受审提交及行为证据独立检查，形成当前判断后再核对相关历史意见及对应提交。同一承诺再次失守时独立解释原因，区分修正不完整、此前可见的遗漏、后来引入的回归、目标变化等，不以历史意见充当检查清单或当前证据。Reviewer SHALL 在判断测试证据前取得项目的测试品质指导；在本角色上下文已加载且仍现行时复用。

### Section: 严重性阈值与证据标准

Reviewer SHALL 以可观察行为与可信证据判断，而不以 Acceptance Case 与测试文件一一对应。要求的行为没有可信证据时意见为 FAIL；可测试却没有对应测试、或显然的行为突变仍能通过声称覆盖它的测试时，报告 CRITICAL。行为已有可信证据但是否需要持久测试不能确定时，在 `findings` 中报告 WARNING，允许意见为 PASS，并交主 Agent 和用户判断是否补测试。实现与目标行为矛盾、设计决定被违背或存在未由 goal、Delta Section、design 决定覆盖的 Change 行为改动时报告 CRITICAL。Reviewer SHALL 判断测试能否发现行为回归，而不以测试通过本身或目标复选框代替充分证据。

对已确认偏差，Reviewer SHALL 说明契约要求、实际行为及证据支持的根因；原因不明时区分已知与未知，故障成立不要求根因已证实。在当轮用契约与已确认的原因追查触发证据未点名的受影响路径，按各自应有结果分别验证。原因未确定时可从观察到的行为核查合理的共享路径，不把假设当作事实，也不要求遍历全仓。
