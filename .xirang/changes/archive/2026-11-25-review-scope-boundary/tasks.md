## Goals

- [x] G1: Apply 与 Reviewer 的共享保证检查标准按承诺范围限定必查情况
  - Contract: `agent-prompt-guidance` / Section "从契约出发的行为检查"
  - Verify: 生成的 Apply skill 与 Reviewer 取得同一片段，common 不含该片段；片段把必查情况限定在 Contract、design 决定与项目声明的支持环境的覆盖范围内，措辞有多种合理读法时按明确承诺判定并把较宽读法交用户，完成标准“证据在该情况被破坏时失败”保留；退役句 “Exclude only cases the Contract or the user excludes” 不再出现在任何生成面。

- [x] G2: Reviewer 以 QUESTION 报告范围问题，证据类 finding 写明回归与证据覆盖
  - Contract: `reviewer-protocol` / Section "严重性阈值与证据标准"
  - Verify: 各工具生成的 Reviewer 制品含 `QUESTION [<Element> / <Section>: <quoted wording>]` 与 `QUESTION [design D<n>: <quoted wording>]` 两种标注、只有 QUESTION 不判 FAIL、findings 可以 CRITICAL、WARNING 或 QUESTION 开头；证据类 finding 要求写明当前结果、能穿过现有验证的回归与证据覆盖到哪一步；明确承诺的违约仍为 CRITICAL。

- [x] G3: Apply 在修正、Opt 或 Seal 前一次收齐 QUESTION 交用户裁定，并按范围分流到定点修订
  - Contract: `apply-quality-integration` / Section "Business Logic"
  - Verify: Step 3 要求修正、Opt 或 Seal 前一次把全部 QUESTION 交用户并说明读法、后果与推荐，同轮裁定按合并后的范围一次修订、校验并重存覆盖，较宽读法的新增情况按 Required Corrections 处理；Step 1 对 Apply 中的设计修改按“局限于点名 Section”分流；`xirang-apply-design-revision.md` 在 apply 模板中显式注册；在已有配置的工作区对两条公开命令验证它写入 `.xirang/references/`：跨版本普通 `xirang update`，同版本 `xirang update --force`；测试纳入 Windows 与 POSIX 的现有 CI 矩阵，不要求同版本普通 update 补齐缺失制品。reference 内容含触发条件、读取 `stageRules.propose`、裁定即授权、改写与一致性核对、Change 校验、增量覆盖（重判被改 Section 内条目与裁定条目）、只报告改动后回到 Apply，以及超出 Element 或需结构、目标变化时升级；Propose skill 不指向该 reference；生成行数仍在上限内。较窄裁定经校验与覆盖后先提交 B，不能用仍有待提交澄清的 A 决定 Opt 或 Seal；再对照 A PASS 与 B 的实际差异：只有获准的措辞和必要记录更新、证据仍有效且无其他待审或已运行 Opt 时，Step 4 跳过默认 inspection，记录 `not_performed`，再由 Step 5 Seal B；恢复到 Seal 时必须重新确认 B 及其当前证据，已有 `not_performed` 理由不能代替核验；验证方向变化时仍走普通流程。用实际 Quality 门禁确认 B 作为首次 Opt 基线被拒、按真实未运行处置能 Seal B。发生会话中断时，验证普通状态无 findings、历史能恢复 QUESTION，未裁定时各入口不前进；首次 Record 在编辑前绑定，中断后缺覆盖则回正常 Propose；不符合措辞例外时，首次 Opt 的实际基线须有同提交的 full-change PASS。纯措辞裁定场景下，目标 `change-implementation`、`quality`、`quality-orchestration` Contract 与 Apply Step 4/5 一致规定：基线 full-change 仍绑定 A，Seal 绑定当前验证过的 B；恢复时仅凭 `not_performed` 理由不得选 A。用真实 CLI 验证 A 和 B 都可写入而 Agent 指引必须区分，并以恢复决策样本及异常测试改动邻接样本核对分流。

- [x] G4: Apply 从 Review finding 推导反例再确定修正范围
  - Contract: `apply` / Section "处理 Required Corrections"
  - Verify: Implementation Discipline 的修改前追踪要求对 Review finding 写出受影响的可观察结果，在保证覆盖范围内找出单独出错仍导致错误结果的条件，并以其核对清单与证据后再定修正范围；普通目标的修改前追踪不变。

- [x] G5: 同一保证再次失守时以反例复核并识别共同原因
  - Contract: `recovery-protocol` / Section "修正后承诺再次失守"
  - Verify: 复发条目要求已有相关受审版本时在上次送审版本、尚未送审时在前一次实现和自查证据上构造“错误出现而原验证通过”的反例并说明原验证证明了什么，判断共同原因并选择覆盖整类的修法，修后以同一反例和一个未参与修正设计的相邻案例复核，并说明只验证指令文字的证据边界；重列完整清单与重新评估方法保留。

- [x] G6: Propose 在保证范围取决于入口、输入形式或环境时写明覆盖与排除
  - Contract: `propose` / Section "写明保证的适用边界"
  - Verify: 生成的 Propose skill 在如实写作纪律中要求写明此类保证的覆盖与排除部分，且不要求每项保证都附边界。

- [x] G7: 本仓库 Apply 阶段规则补充 Agent 指令测试与证据层次
  - Contract: `tdd-checkpoints` / Section "测试质量标准验证"
  - Verify: `xirang config project --select stageRules.apply --json` 返回原有规则及新增规则：Agent 指令测试各试一处改变行为与等义改写、精确措辞断言只留给协议内容、区分三层证据、委派 Reviewer 时传入；框架 `TEST_QUALITY_GUIDANCE` 不变。

- [x] G8: 以新旧对照与桌面推演完成一次性行为评估
  - Contract: `agent-prompt-guidance` / Section "从契约出发的行为检查"
  - Verify: 按项目 harness-optimization-methodology 对 S1（Reviewer 对宽泛措辞报 QUESTION、对明确承诺的违约仍报 CRITICAL）与 S2（Apply 先一次交 QUESTION、裁定后走定点修订）做新旧各 2 次对照，S3、S4 桌面推演并标注非实测；报告区分观察到与未观察到的行为、成本与局限，模型不可用或结果不稳定时报告证据不足，不以运行结果作为收束门槛。
