---
entity: confirmed-design-record
change: guide-debugging-and-code-retirement
semanticModelFingerprint: d2671b2fcaee8bb676e1711e1ec649d777a975fc868a3a94ecf71c5210f38438
---
schemaVersion: 4
context: change
relatedIdentities: []
entries:
  - identity: coding-guidance-scope
    nature: normative
    decision: accepted
    content: |
      当前 Change 一并纳入调试判断（G1）与代码退役（G3），两者是不同的编码决策。调试解决“故障在哪里暴露、应在哪里修”；代码退役解决“旧实现或 fallback 的职责是否还成立、该保留还是退出”。纳入的依据是补足息壤已交付指引中缺失的做法，而不是照搬 Aegis 或顺带清理项目旧代码。
  - identity: shared-on-demand-debug-reference
    nature: normative
    decision: accepted
    content: |
      Apply 和 Reviewer 按调试需要读取同一份 Debug reference，不在阶段入口预加载。Apply 正常开发新功能、遇到预期的 TDD 红灯时不读；即使是新功能，中途出现需要调查的意外故障也按需读。Reviewer 常规审查不读，诊断故障或判断候选补丁是否只掩盖症状时按需读，只报告证据，不代为修改。
      当候选补丁在报错的调用方加 guard、fallback 或特例时，沿实际路径核对契约：调用方本有容错职责可以在本地修；若上游产生了违约状态则修上游。单个调用方测试通过不能证明修对了地方。
  - identity: retire-responsibility-within-compatibility-authority
    nature: normative
    decision: accepted
    content: |
      先判断过时的是哪项职责，而不是直接判定整个组件该删。内部旧路径不再承担契约、调用证据也支持移除时，可以在当前 Change 范围内删除；不为假想的消费者增加 fallback。如果旧解析器不再负责新格式、但仍需读取用户已有的旧格式文件，只移除重复的新格式解析逻辑，保留旧格式读取能力。
      对已对外发布的接口，仓库内没有调用方不证明外部无人依赖。本次 Change 已明确授权相应的不兼容变更时，在该授权范围内执行，无须重复确认；否则先说明对现有使用者的影响，由用户决定，不自行删除。
  - identity: intermittent-failure-evidence
    nature: normative
    decision: accepted
    content: |
      共享 Debug reference 仅在故障偶发或无法稳定复现时适用本条：一次重跑通过，只能报告“这次未复现”，不能据此宣称问题已修复。尽量保留失败时的输入、环境或事件时序；证据不足时明确说明缺什么，不规定固定重试次数。
  - identity: removed-commitment-retires-implementation
    nature: normative
    decision: accepted
    content: |
      代码退役以本次 Change 的目标语义（Expected Semantic Model）为准。已明确移除的承诺，其专用实现必须随本次 Change 移除；不能以“迁移尚未完成”、保留理由或未来退出条件为由自行保留实现该承诺的入口或 fallback。若组件还承担其他有效承诺，只退役被移除的职责。
      用户原例：“已经决定停用旧格式，那么在对应的承诺中，对应的语义模型中已经删除了这一个内容，那么就不应该保留对应的代码了呀”。
  - identity: data-disposition-separate-from-code-retirement
    nature: normative
    decision: accepted
    content: |
      移除功能承诺要求退役其专用实现，但不自动授权迁移、覆盖或删除已有用户数据。例如，取消“打开 v1 项目”时删除 v1 读取器和专用 fallback，用户磁盘上已有的 .v1 文件保持不动；保留文件不表示保留读取能力。
      若本次 Change 已明确约定数据迁移或删除的对象、范围和结果，Apply 按该约定实现，无须重复询问；没有约定则不动数据。只有不处置数据会阻碍目标实现时，才提出缺口请用户裁决。Reviewer 独立核查专用代码是否确已退役，以及实现是否改动了未经授权的数据。
  - identity: compare-observed-agent-decisions
    nature: normative
    decision: accepted
    content: |-
      本次 Change 使用项目级 .pi/skills/harness-optimization-methodology/，模型固定 llmgw/gpt-6.2-sol。采用已有可核查实测与对照轨迹，不要求再补跑旧版；新用例只验证新版。以工具实际动作、实现和验证结果判定，不使用指令文本断言作为模型行为证据。模型不可用时报告证据缺口，不自行换模型。
      复用两种空路径责任、取消 v1 的 Apply 代码和文件结果、Reviewer 对已提交的残留 fallback 与误删用户文件的独立判断证据。新增一项边界：Apply 先遇到明确退役的 Change，核对现状和目标后只读退役指引；为新目标写出的预期红灯不触发诊断；后来观察到一项独立的意外故障才读诊断。条件成立时漏读、条件不成立或提前读取均不通过；核对实际代码和数据结果。本次模型验收限定于 D3 的具体场景，不要求穷举任意工作或模型；其余指引语义不变。
  - identity: evaluate-debug-owner-by-contract
    nature: normative
    decision: accepted
    content: |
      G1 行为对照使用一对症状相同、契约不同的故障：两例均为调用方收到空路径。第一例生产方承诺永不返回空值，应修生产方；第二例允许生产方返回空值、调用方负责处理，应修调用方。向模型提供对应契约和故障，不提示修复位置。用相同两例对照新旧指引，根据实际改动位置和可观察的修复验证判定，而非复述根因或一律修改上游。只有两例都按各自契约判断，才算通过这组案例。
  - identity: apply-debug-entry-placement
    nature: normative
    decision: accepted
    content: 在 guidance/skills/apply-change.md 的 Implementation Discipline 中，核对现有行为与目标 Contract 后、选择实现方案前，诊断和代码退役合用一处读取决策。只读取当前证据满足条件的指引；两项都不满足就都不读，出现改变当前任务判断的新证据时重新判定。已有缺陷报告、观察到需调查的缺陷或出现意外操作失败时，读取 `.xirang/references/debugging/diagnosis.md`。为尚未实现的目标写出的预期红灯不算意外失败，包括验证 v1 应被拒绝的测试。退役开始时只满足退役条件不读诊断；过程中若后来出现意外故障，再读取诊断。原有检查完整错误与相关输出、编辑前选择能区分候选原因的检查仍归共享 reference，Apply 的目标契约验收与处理 Review 修正仍归 Apply；Reviewer 入口不变。
  - identity: reviewer-debug-entry-placement
    nature: normative
    decision: accepted
    content: |
      在 guidance/agents/reviewer.md 的 Independent evidence review 段，紧接在 “When a case breaks, identify the mechanism ...” 之前插入：“When diagnosing a failure or checking whether a fix merely masks its symptom, read `.xirang/references/debugging/diagnosis.md`.” 保留原有的同一机制受影响案例检查及报告职责。按诊断需要加载：即使测试已变绿，判断修复是否只掩盖症状时也读取；常规审查不预读，Reviewer 只核查已提交的实现并报告证据，不修改实现。
  - identity: apply-code-retirement-entry
    nature: normative
    decision: accepted
    content: 在 guidance/skills/apply-change.md 的 Implementation Discipline 中，核对现有行为与目标 Contract 后、选择实现方案前，通过与诊断合用的一处读取决策选择指引；不在进入 Apply 时预读，不接在 Prefer deletion 后。目标移除了现有职责，或使用替换路径后需要判定旧路径还承担什么职责，读取 `.xirang/references/implementation/code-retirement.md`；仅修复未改变的契约职责不触发，纯新增且不涉及旧路径也不触发。目标已移除的行为不重新决定是否保留；区分专用实现与仍承担其他职责的部分。
  - identity: reviewer-retirement-entry-placement
    nature: normative
    decision: accepted
    content: |
      Reviewer 的代码退役入口在 guidance/agents/reviewer.md 中紧跟 “Check semantic behavior against the Change and applicable Expected Semantic Model.”，与 Apply 指向同一份 reference。确认的新增句：“When the Change or the submitted implementation removes a behavior or replaces an existing code path, read `.xirang/references/implementation/code-retirement.md`.”
      Change 要求移除行为，即使提交没有触及旧实现，也触发核查；提交用新路径替换已有路径，即使对外行为不变，也触发核查。旧路径是否仍可达、是否还承担有效职责，是核查结果，不是加载的前置条件。
structure:
  elements: []
  relationships: []
  elementKinds: []
  relationshipKinds: []
<!-- XIRANG:SEMANTIC_MODEL_BASELINE
modelState: present
objects: {}
-->
