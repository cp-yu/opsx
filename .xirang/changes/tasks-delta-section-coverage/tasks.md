## Goals

- [x] G1: 任务结构接受一个目标的多条 Contract 引用
  - Contract: `tasks-document` / Section "任务粒度对齐规范容器"
  - Verify: 一个目标写两条有效 Contract 行和一条 Verify 时，`validate`、`status`、Neovim 写回与任务进度统计都正常接受；任一条引用不存在时报错并指出该条；没有引用、缺少 Verify 仍报错；只有一条引用的现有 tasks 不变地通过；CRLF 换行的 tasks 与 LF 结果一致。

- [x] G2: validate 对未被引用的 Delta Section 与被移除 Element 报 WARNING
  - Contract: `validation-commands` / Section "任务目标校验"
  - Contract: `validation-commands` / Section "Key Acceptance Cases"
  - Verify: 按 `validation-commands` 的 Key Acceptance Cases——ADDED、MODIFIED、REMOVED Section 未被引用时各报一条写明 Element 与 Section 的 WARNING，补引用后消失；整个 Element 被移除且有 Formal Contract、其 Section 都未被引用时只报一条，即使 Delta 同时显式移除该 Element 的 Section；引用其 Formal Contract 中任一 Section 后不报，没有 Contract 时也不报；没有 tasks.md 时不报；默认退出码不受影响，`--strict` 下失败。一次性证据：在 `reduce-cli-context-output`（`~/.cache/xirang-e2e-paths-skEzLl/project`）副本上运行新的 validate，列出 `config-projection`、`arch-validate` 等未被引用的 Section；本 Change 的 tasks 改为多引用后，校验不再报本 Change 自身的覆盖 WARNING。

- [x] G3: Propose 编写 tasks 时引用每个目标兑现的全部 Delta Section
  - Contract: `propose-workflow` / Section "Propose 按 TDD 闭环划分 Tasks"
  - Verify: 重新生成的 tasks 写作 reference、tasks 模板、Propose 与 Apply skill 含 design D6 第 1、2、4 处的新内容，旧的单引用说法不再出现（一次性检查，不加逐字匹配的持久测试；已有逐字断言旧说法的测试按项目规则更新或删除）。行为证据见 G4。

- [x] G4: Propose 收尾把未引用 WARNING 当作覆盖缺口处理
  - Contract: `post-propose-validation` / Section "计划一致性复核"
  - Verify: 生成的 Propose skill 第 10 步含 design D6 第 3 处的处理方式（一次性检查）。按 `.pi/skills/harness-optimization-methodology/` 以 `llmgw/gpt-6.2-sol`（high）只评估 Propose：以 `reduce-cli-context-output` 删除 tasks.md 后为固定输入，基线用改前指导、新版本用改后指导加 CLI，另用一个未参与设计的已归档 Change 检验迁移；对照记录各版如何处置未引用 Section、Verify 能否判出预设错误、是否按 Section 拆碎目标或新造语义，以及 Verify 长度与成本差异。评估以如实报告观察及缺口为验收，不以两组均识别全部预设错误为门槛；区分 CLI 校验、语义覆盖与 Record 门禁，不做 Apply + Reviewer 端到端评估。

## Required Corrections

- [x] [code_fix] 整体移除 Element 时合并其显式 REMOVED Section 的覆盖警告；Formal Contract 任一 Section 的引用可覆盖整个移除。
- [x] [code_fix] 补齐仅大小写不同的引用不算覆盖、覆盖 WARNING 不阻塞 Neovim 写回的回归证据。
- [x] [code_fix] 写作指导要求为整体移除且有 Formal Contract 的 Element 引用代表性 Section；Propose 指导逐项反查 Verify 的可观察结果并处置覆盖警告，实测行为和缺口按修订后的 G4 报告。
- [x] [code_fix] 验证同目标重复 Verify 会被拒绝、不同宿主的同名 Section 不互相覆盖，并移除锁定旧提示词措辞的断言。
