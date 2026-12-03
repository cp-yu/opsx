## Goals

- [x] G1: Apply 指导按“何时需要”分布到 Skill 正文与按步骤读取的 reference，并交付到全部工具工作面
  - Contract: `skill-generation` / Section "阶段指导渐进开放"
  - Contract: `skill-generation` / Section "Key Acceptance Cases"
  - Contract: `task-decomposition` / Section "Apply Phase 0 SHALL 依据 task-level TDD 处理 pending task"
  - Contract: `tool-invocation-references` / Section "Workflow 引用 SHALL 通过显式工具表面元数据渲染"
  - Contract: `references-home` / Section "Business Logic"
  - Contract: `references-home` / Section "Key Acceptance Cases"
  - Contract: `apply-workflow` / Section "Apply 完成时输出 archive 指引"
  - Verify: 移动的规则含义不变，仅 design D3 列出的措辞改动；Skill 正文不再含实施纪律、再次失守处理与交接决策表，Quality Coordinator 删去的流程在对应 reference 中仍可找到；所有工具变体的 Apply Skill 不超过 20,000 字符且长度测试上限为 20,000；配置工具时交付 45 份、无工具时 15 份；各工具的 Apply 输出共享同一份归档指引、仅给出标准 skill 入口及可见参数，不列工具专属快捷命令，交接门禁不变；本仓库 Pi 投影与源一致；按设计复用新版首次实施和 Seal 续做的已有轨迹；补验仅 Opt 续做、首次待修正及重复失守处理、直接送审与已授权归档的读取和动作，报告实际观察与未测范围。

## Required Corrections

- [x] [code_fix] 确保 Apply 恢复先完成准备与隔离，再加载所选步骤的指导；同一保证修正后再次失守时，从 Review findings 也能定位恢复规则。
- [x] [code_fix] 只提供已裁定的归档 skill 入口，保留决策表门禁。
- [x] [code_fix] 为锚定 20,000 字符边界及交接协议补充可区分结果的证据，移除实施纪律的一般散文断言，核对按条件读取的分支与本仓库投影。
- [x] [artifact_fix] 将标准归档入口同步到 `apply-workflow` Contract，消除与工具专属调用要求的冲突。
- [x] [code_fix] 用有限轨迹验证续做、修正、送审与归档的读取顺序和动作；持久测试仅检查它实际能证明的引用与协议。
- [x] [code_fix] 按实际交付文件验证 Skill 与 reference 的独立字符上限；已授权的六条模型轨迹之外明确保留未实测边界。
