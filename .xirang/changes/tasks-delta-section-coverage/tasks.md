## Goals

- [x] G1: 任务结构接受一个目标的多条 Contract 引用
  - Contract: `tasks-document` / Section "任务粒度对齐规范容器"
  - Contract: `validation-commands` / Section "任务目标校验"
  - Contract: `validation-commands` / Section "Key Acceptance Cases"
  - Verify: 负责所引 Section 中的多引用解析与逐条引用校验（覆盖 WARNING 属 G2）；覆盖读取任务结构的四个入口：`validate`、`status`、Neovim 写回与任务进度统计；只有一条引用的现有 tasks 无需迁移、照常通过。

- [x] G2: validate 对未被引用的 Delta Section 与被移除 Element 报 WARNING
  - Contract: `validation-commands` / Section "任务目标校验"
  - Contract: `validation-commands` / Section "Key Acceptance Cases"
  - Verify: 只负责 validate 的覆盖 WARNING（多引用解析属 G1）。一次性证据：在 `reduce-cli-context-output`（`~/.cache/xirang-e2e-paths-skEzLl/project`）副本上运行新的 validate，列出 `config-projection`、`arch-validate` 等未被引用的 Section；本 Change 自身校验不报覆盖 WARNING。

- [x] G3: Propose 编写 tasks 时由交付目标引用每个 Delta Section，并按新定位写 Verify
  - Contract: `propose-workflow` / Section "Propose 按 TDD 闭环划分 Tasks"
  - Contract: `tasks-document` / Section "Tasks 安排执行与验证"
  - Contract: `tasks-document` / Section "任务粒度对齐规范容器"
  - Verify: 只负责写作指导（多引用解析与 WARNING 属 G1、G2）。重新生成的 tasks reference、模板、Propose 与 Apply skill 含 design D6 第 1、2、4 处内容，把 Verify 描述为覆盖行为、边界与可观察结果的旧说法不再出现（一次性检查，不加逐字匹配的持久测试）。行为证据见 G4。

- [x] G4: Propose 收尾核对 Section 归属与 Verify 的一致性，并把未引用 WARNING 当作覆盖缺口
  - Contract: `post-propose-validation` / Section "计划一致性复核"
  - Verify: 生成的 Propose skill 第 10 步含 design D6 第 3 处内容，逐项反查 Verify 的条目已移除（一次性检查）。行为证据按 design D7：以 `llmgw/gpt-6.2-sol`（high）只评估 Propose，主场景与迁移场景各一，按 Contract 加 Verify 评分，如实报告缺口与成本。

## Required Corrections

- [x] [code_fix] 整体移除 Element 时合并其显式 REMOVED Section 的覆盖警告；Formal Contract 任一 Section 的引用可覆盖整个移除。
- [x] [code_fix] 补齐仅大小写不同的引用不算覆盖、覆盖 WARNING 不阻塞 Neovim 写回的回归证据。
- [x] [code_fix] 写作指导要求为整体移除且有 Formal Contract 的 Element 引用代表性 Section；Propose 指导逐项反查 Verify 的可观察结果并处置覆盖警告，实测行为和缺口按修订后的 G4 报告。（逐项反查部分已被 design D1 的 Verify 定位取代，现行指导见 G4。）
- [x] [code_fix] 验证同目标重复 Verify 会被拒绝、不同宿主的同名 Section 不互相覆盖，并移除锁定旧提示词措辞的断言。
- [x] [code_fix] tasks 写作指导：引用被移除 Section 或 Element 的目标须在 Verify 写出该行为不再出现，不只限于整体移除 Element。
- [x] [code_fix] 移除 Element 的覆盖测试改为引用非首项、且未显式列为 REMOVED 的 Formal Section。
- [x] [code_fix] 删除本 Change 修改过的 Propose 模板测试中锁定说明性文字的断言，保留结构 token、路径与退役标记。
- [x] [artifact_fix] G1、G2 的 Verify 按新定位精简；标明第 3 条 Required Correction 的逐项反查已被取代。
- [x] [artifact_fix] G1 补引用它交付的 `validation-commands` Section，G2 保留覆盖 WARNING 范围。
- [x] [code_fix] 覆盖测试补充跨目标引用合并的中间状态与清零。
- [x] [code_fix] 删除 Propose 模板测试中剩余的说明性措辞断言。
