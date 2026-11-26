---
entity: element-declaration
identity: quality-orchestration
kind: element
parent: quality
title: Quality Orchestration
definition: Quality Orchestration 是 Quality 的 Review、Opt 检查与授权实施及 Seal 提示协议，独立承载协调者的范围、等待、后续投入、Git 恢复、提交与最终声明编排。它区分实现、独立审查和确定性记录责任，供 Apply 与 Archive 共用；不替 Reviewer 作结论，不让 CLI 自主选择优化工作。
---

## MODIFIED Sections

### Section: Git recovery 与 Seal 顺序

通过基线 full-change Review 后，协调 Agent SHALL 默认委托干净上下文的 Optimizer 执行一次只读 inspection，再依据证据、项目目标、约束、预期收益、成本和风险授权一组相关改进或说明停止理由；无需先找到具体改法才委托检查。每批 implementation 交付后，协调者核对实际改动与验证证据，决定继续当前 Opt、请求新的干净上下文 inspection 或停止；后续实施保持明确授权范围，以实际进展和预期价值判断继续，不强制每轮重启或固定轮数。

实际完成的只读检查或无改动工作 SHALL 使用 delivered，not_performed 仅表示 Opt 确实未运行，并记录简短理由。没有值得实施的机会，与发现机会但协调者选择不实施须区分；后一情况保留发现与实际取舍理由，不能写成未发现机会。

每批交付后，协调 Agent SHALL 核对并提交保留改动，再用真实 baseCommit/resultCommit 记录 Opt opinion；不要求每次编辑提交。Optimizer 负责受托修改、验证与报告，结果提交由协调者负责。没有保留改动时复用原提交，不创建空提交；baseCommit == resultCommit 仅表示未交付新的实现状态，不证明过程只读，尝试后完全撤销也可复用原提交并如实报告。不同提交表示新的交付状态，产生后续 Review 义务；不通过内容等价比较免除此义务。

Seal 前，所有保留且尚未独立审查的累计优化改动 SHALL 通过 full-change 或 incremental Review；协调者按累计影响选择范围，风险决定审查范围而非是否审查。允许多批后累计审查或提前审查；通过后继续修改，新增改动及其影响须再次独立审查。无变更交付不新增义务，也不取消先前未完成的审查或已确认缺陷修复义务。

失败 Review 的修正 SHALL 形成新 Git commit 并针对相应类别复审，基线缺陷必须 supplemental Review。通常 Seal 绑定符合意见顺序及提交关联的受审 commit。纯措辞裁定满足 `apply-quality-integration` 定义的条件时，协调 Agent 提交 B 并写入 `basedOn` 为 A 的 clarification，再以 B 为首次 Opt 基线默认 inspection；原 full-change PASS 仍绑定 A，clarification 不计作独立审查。恢复或直接进入 Opt、Seal 时，以已记录的 clarification 与 Git 中的 B 及当前证据为据，不以理由文字或受审 A 替代；无法确定 B 或证据不适用时返回核验或审查，不写 Seal。CLI 不比较 HEAD/工作区或执行测试，Archive 只检查有效记录的 Seal commit 存在。
