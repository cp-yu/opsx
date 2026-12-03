## Goals

- [x] G1: Apply 指导按“何时需要”分布到 Skill 正文与按步骤读取的 reference，并交付到全部工具工作面
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `skill-generation` / Section "Key Acceptance Cases"
  - Contract: `task-decomposition` / Section "Apply Phase 0 SHALL 依据 task-level TDD 处理 pending task"
  - Contract: `tool-invocation-references` / Section "Workflow 引用 SHALL 通过显式工具表面元数据渲染"
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Verify: 移动的规则含义不变，仅 design D3 列出的措辞改动；Skill 正文不再含实施纪律、再次失守处理与交接决策表，Quality Coordinator 删去的流程在对应 reference 中仍可找到；所有工具变体的 Apply Skill 不超过 20,000 字符且长度测试上限为 20,000；配置工具时交付 45 份、无工具时 15 份；各工具的 Apply 输出共享同一份归档指引、仅给出标准 skill 入口及可见参数，不列工具专属快捷命令，交接门禁不变；本仓库 Pi 投影与源一致；按 design One-time Verification 只运行新版两个场景，确认新进入实施时首次编辑前读取 `apply/implementation.md`、Seal 续做在准备通过后才读取 Seal 指引且不读未执行步骤，输出标准 skill 入口；补查 Review 再次失守回流，报告实际读取轨迹与未测范围。

## Required Corrections

- [x] [code_fix] 确保 Apply 恢复先完成准备与隔离，再加载所选步骤的指导；同一保证修正后再次失守时，从 Review findings 也能定位恢复规则。
- [x] [code_fix] 只提供已裁定的归档 skill 入口，保留决策表门禁。
- [x] [code_fix] 为锚定 20,000 字符边界及交接协议补充可区分结果的证据，移除实施纪律的一般散文断言，核对按条件读取的分支与本仓库投影。
