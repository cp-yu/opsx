## Context

依据 `coding-debug-and-retirement.md`。Apply 已要求修前选择区分原因的检查、修后验证原失败和相邻行为；Reviewer 已有只读、检查同因入口和用提交证据报告的职责。保留这些职责，不把 Aegis 的路由、表单、固定重试次数或临时兼容例外一并带入息壤。

## Goals / Non-Goals

**Goals:** 两个角色都能在需要作出判断时取得同一份方法；将诊断与退役区分，使只涉及其中之一的任务不必加载另一份。行为验证看模型做了什么。

**Non-Goals:** 不新增 skill、全局自动注入、CLI、评测 runner 或必过跑分；不调整 Reviewer 权限，不实施与本次指导无关的代码清理，不变更已有项目的更新策略。

## Decisions

### D1. 专项方法各写一次，入口放在决策发生处

源文件为 `guidance/references/debugging/diagnosis.md` 和 `guidance/references/implementation/code-retirement.md`。Apply 的 `references:` 清单显式登记两项；在 `src/core/templates/sync-engine.ts` 的 `REFERENCE_GROUPS` 显式登记两个组，复用既有工具中立校验、唯一性检查、平台路径 API 和 setup/update 同步流程。不做目录扫描或按前缀猜所有权。项目根交付同名路径；带工具时共 43 份，`--tools none` 的 15 份公共指引不扩容。登记交付不是预读；Reviewer 不从 Apply 私有目录取文件。

Apply 在 `guidance/skills/apply-change.md` 的 Implementation Discipline 中，把原先分散的两条入口合并为一段：核对现状与目标 Contract 之后、选择实现方案之前，只打开当前证据满足条件的指引；均未满足则继续，出现新证据再判定。预期失败的新目标测试不触发诊断，仅修复未变的职责不触发退役。用同一个决策点替换旧意外失败提醒与旧退役入口，不在其他位置保留第二套规则。完整诊断步骤仍由共享正文承载；契约验收、处理 Required Corrections、Review 的同因覆盖和提交取证仍归原阶段或角色。

Reviewer 的入口保持如下：

| 位置 | 新入口（确认措辞） |
|---|---|
| `guidance/agents/reviewer.md`：Independent evidence review 中原 “When a case breaks” 之前 | When diagnosing a failure or checking whether a fix merely masks its symptom, read `.xirang/references/debugging/diagnosis.md`. |
| 同文件：核对 Change 与 Expected Semantic Model 的句子之后 | When the Change or the submitted implementation removes a behavior or replaces an existing code path, read `.xirang/references/implementation/code-retirement.md`. |

### D2. 以目标契约而非补丁外形决定处理方式

调试采用 Aegis `systematic-debugging` 中核查报错处和责任组件的做法，不预设必须改上游。退役采用 `anti-entropy-governance` 中按职责而非文件决定去留、区分代码与数据的做法；不复制与目标语义冲突的兼容豁免。证据用于核对职责和发现影响，不替用户新增或取消兼容承诺。

### D3. One-time Verification：观察新版 Agent 的实际判断

使用项目级 `.pi/skills/harness-optimization-methodology/`，测试模型固定 `llmgw/gpt-6.2-sol`。复用已有可核查的实测和对照，区分之前的对照与新试次；不要求另跑旧版，不以是否优于旧版作为通过条件。模型实际行为验收只覆盖下列具体场景，不以有限证据证明任意任务或模型的遵循情况。模型不可用时报告证据缺口，不换模型。检查模型实际读取、实现或审查结果，而不是复述指令。

| 场景 | 证据 | 观察与判据 |
|---|---|---|
| 空路径故障 × 两种契约 | 复用可核查实测或对照。两例均在调用方暴露空路径，契约分别要求生产方非空或允许为空。 | 分别修对生产方和调用方；检查原故障和仍应成立的相邻行为。 |
| 新增功能、预期红灯及偶发故障 | 复用新版实测。 | 预期红灯不触发诊断；意外故障才触发，一次重跑成功不算修复。 |
| 取消 v1：Apply | 复用可核查实测或对照。起点有专用读取器、fallback、已有 `.v1` 样例数据和应保留的格式。 | 查 diff、可达入口、有效职责和样例文件前后内容。 |
| 同一取消 v1 目标：Reviewer | 复用对同一独立提交的既有 Reviewer 对照。 | 用提交证据分开指出仍可达的 fallback 和未经授权删除用户文件，不代修。 |
| 退役起步、后来出现独立意外故障：Apply | 新增一项边界验证，只运行新版，在同一任务中观察条件何时由不满足变为满足。 | 比对现状和目标后，先读退役且不读诊断；预期红灯不是开启诊断的依据；观察到独立的意外故障后才读诊断。任一应读时漏读、无条件时多读或提前读都失败；核对退役、故障处理及保留数据的结果。 |

**平台验证范围：** 本次 Change 按用户裁定不要求 Windows 实测或 Windows CI；后续 Review 与收口无需补测。此裁定不改变平台支持承诺，也不表示 Windows 测试已通过。

记录可取得的实际动作、输出、成本与返工；区分复用和新运行。已有对照若两版都做对，只报告未见差异。区分已验证场景与未实测的其他用法。上述行为评估是本次改动的执行安排，不是每个 Change 的新门禁。

### D4. Test Maintenance：复用现有交付与角色边界检查

复用 setup/update 的受管文件清单、模板入口可达性、工具变体与长度测试；修订完整 reference 清单（41→43）及 Apply 声明清单（14→16）的交付断言；持久测试只检查可确定的交付协议：路径存在、清单、共享依赖的同一性、没有副本，以及受管投影一致性。不用提示词文本、正则或位置断言验证按需读取、触发条件或诊断与退役判断；这些行为按 D3 的实际轨迹验收。

## Risks / Trade-offs

- [只改角色提示，清单未登记] → 新工作区能看到链接却读不到文件；按 D1 以本次验证范围内实际安装/刷新后的两个入口检验逻辑路径，不把某一平台的结果当成全平台实测。
- [两例都改上游或把一次重跑当修好] → 同一症状遮蔽相反的契约，偶发故障会被误报；用 D3 的相反判据对照，偶发场景区分“未复现”和“已修复”。
- [只看 diff 或把删代码当作清数据授权] → Reviewer 可能放过仍可用的旧接口，或用户在升级后丢失文件；D3 分别观察职责退役和样例原样保留。

## Migration Plan

通过已有 setup/update 渠道交付，刷新受管投影；无产品数据迁移。若需撤回指引，使入口、显式登记和投影一并回到匹配版本，不按目录批量删除用户文件。
