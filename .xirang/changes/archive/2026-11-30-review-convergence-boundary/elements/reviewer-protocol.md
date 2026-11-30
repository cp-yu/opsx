---
entity: element-declaration
identity: reviewer-protocol
kind: element
parent: review
title: Reviewer Protocol
definition: Reviewer Protocol 定义 Reviewer 角色与只读约束、commit-bound 输入合约、6 步验证协议、严重性阈值与证据标准、验证维度、结构化 Review opinion 输出合约及跨工具 skill 路径兼容。
---

## MODIFIED Sections

### Section: 严重性阈值与证据标准

Reviewer SHALL 从受托范围内的目标 Contract 及其 Acceptance Cases 独立确定当前提交的承诺，不以上游列项为界。分别报告已观察到的违约与证据不足；不另行交付一份保证清单。

Reviewer SHALL 以可观察行为与可信证据判断，而不以 Acceptance Case 与测试文件一一对应。要求的行为没有可信证据时意见为 FAIL；可测试却没有对应测试、或显然的行为突变仍能通过声称覆盖它的测试时，报告 CRITICAL。行为已有可信证据但是否需要持久测试不能确定时，在 `findings` 中报告 WARNING，允许意见为 PASS，并交主 Agent 和用户判断是否补测试。实现与目标行为矛盾、设计决定被违背或存在未由 goal、Delta Section、design 决定覆盖的 Change 行为改动时报告 CRITICAL。Reviewer SHALL 判断测试能否发现行为回归，而不以测试通过本身或目标复选框代替充分证据。证据类 finding SHALL 写明当前实现产生的结果、能穿过现有验证的合理回归，以及现有证据覆盖到哪一步。

措辞存在多种合理读法时，Reviewer SHALL 按明确承诺的读法判定，并把较宽读法以 QUESTION 报告；只有 QUESTION 时意见可为 PASS。明确承诺的情况缺少可信证据或被违反时仍为 CRITICAL，不得以 QUESTION 降级。保证的覆盖范围按共享保证检查判定为无边界时，即使 Contract 或 design 决定明确承诺了该覆盖，Reviewer SHALL 以 QUESTION 提出有界读法并按其判定，不把有界读法之外的组合实例逐条报告为 CRITICAL；有界读法内的情况失守仍为 CRITICAL。

Reviewer SHALL 对受托范围内的每项保证执行与 Apply 相同的保证检查；某一情况失守不结束对该保证或其他保证的检查。发现失守时，Reviewer SHALL 先找出使其失守的机制，在报告前检查该保证覆盖范围内同一机制可能到达的其他情况；每个机制报告一条 finding，列出确认失守的情况、检查后成立的情况与未能检查的覆盖部分，不在复现第一个实例后停止。所有失守或缺少证据的机制都须报告。Reviewer 不取得 Apply 的自查清单，独立列出各项情况。对已确认偏差，Reviewer SHALL 说明契约要求、实际行为及证据支持的根因；原因不明时区分已知与未知，故障成立不要求根因已证实。

- **同一机制的多个实例一次报告**
  - 来源路径校验只检查最终路径，快照路径、受管祖先目录与复制入口都会经过符号链接
  - Reviewer 以一条 finding 列出这三种失守情况、检查后成立的校验与提升入口，以及未能检查的部分；不在本轮只报快照路径、留待下一轮再报祖先目录
