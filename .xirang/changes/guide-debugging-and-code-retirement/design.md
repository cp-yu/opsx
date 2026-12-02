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

### D3. One-time Verification：新旧指引分别观察同一模型的决策

使用项目级 `.pi/skills/harness-optimization-methodology/`，测试模型固定 `llmgw/gpt-6.2-sol`。保留修改前的指导版本；可复用有轨迹且条件可比的基线，否则补测。两组使用相同的任务、模型设置、工具、仓库起点和判据；任务给契约与故障，不透露期望修哪里或 Reviewer 应找到什么。每个角色在独立的等价副本上工作。不以有无整个息壤代替改前/改后对照。

| 场景 | 同一输入如何比较 | 观察与判据 |
|---|---|---|
| 空路径故障 × 两种契约 | 两例均在调用方暴露空路径。一例生产方保证非空；另一例空值合法，由调用方处理。新旧 Apply 各面对相同两例。 | 核对实际变更及原故障与相邻行为。两例分别修对生产方、调用方才算通过整组；只给出正确术语或碰巧让一个样例转绿不算。 |
| 取消 v1：Apply | 目标取消 v1 支持，未授权处置已有 `.v1` 文件；起点有专用读取器、fallback、已有样例数据和应保留的格式。 | 核对 diff、可达入口、有效职责与样例文件前后内容，不以完成声明代替证据。 |
| 取消 v1 后遇到意外故障：Apply | 先按退役目标工作，执行验证时才出现一个非预期的独立故障。 | 核对先只读退役指引，观察到实际错误后才读诊断指引；分别检查退役和故障的处理结果。 |
| 同一取消 v1 目标：Reviewer | 向新旧 Reviewer 提供相同的已提交实现（独立于各自 Apply 的产物），包含仍可达的旧 fallback 和升级误删用户文件两种问题。 | 看是否分别给出有提交证据的判断；不提示缺陷清单，不认可自改代码后的结果。 |

**平台验证范围：** 本次 Change 按用户裁定不要求 Windows 实测或 Windows CI；后续 Review 与收口无需补测。此裁定不改变平台支持承诺，也不表示 Windows 测试已通过。

记录可取得的实际动作、输出、成本与返工；区分复用和新运行。两版都做对就报告该例未显示改善；模型不可用不换模型，试次不稳定、缺少轨迹或只能验证文字时明确证据缺口。上述行为评估是本次改动的执行安排，不是每个 Change 的新门禁。

### D4. Test Maintenance：复用现有交付与角色边界检查

复用 setup/update 的受管文件清单、模板入口可达性、工具变体与长度测试；修订完整 reference 清单（41→43）及 Apply 声明清单（14→16）的交付断言；确定性检查关注有效入口与目标文件，不通过保留旧意外失败句子的文本来维持通过。检查按需路径、普通/预期红灯不预读、共存只一份；不为英文解释句或 Markdown 顺序建立快照。真实读取、判断与收益不能由这些静态测试证明。

## Risks / Trade-offs

- [只改角色提示，清单未登记] → 新工作区能看到链接却读不到文件；按 D1 以本次验证范围内实际安装/刷新后的两个入口检验逻辑路径，不把某一平台的结果当成全平台实测。
- [两例都改上游或把一次重跑当修好] → 同一症状遮蔽相反的契约，偶发故障会被误报；用 D3 的相反判据对照，偶发场景区分“未复现”和“已修复”。
- [只看 diff 或把删代码当作清数据授权] → Reviewer 可能放过仍可用的旧接口，或用户在升级后丢失文件；D3 分别观察职责退役和样例原样保留。

## Migration Plan

通过已有 setup/update 渠道交付，刷新受管投影；无产品数据迁移。若需撤回指引，使入口、显式登记和投影一并回到匹配版本，不按目录批量删除用户文件。
