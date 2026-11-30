## Goals

- [ ] G1: 无边界判据作为单一共享片段交付，并由 Apply/Reviewer 的保证检查与 Propose 的保证边界规则引用
  - Contract: `agent-prompt-guidance` / Section "从契约出发的行为检查"
  - Contract: `propose` / Section "写明保证的适用边界"
  - Verify: 判据只在一个源片段中维护，生成后出现在 Apply、Reviewer、Propose 工作面且不进入 common（持久投放测试，Windows/POSIX 生成结果一致）；design D7 的 S4 与 R1 模型对比显示候选 Propose 不写出无边界保证、入口多的有界保证不被判为无边界。

- [ ] G2: Reviewer 按失守机制一次给全，并对无边界覆盖以 QUESTION 提出有界读法
  - Contract: `reviewer-protocol` / Section "严重性阈值与证据标准"
  - Contract: `review` / Section "评估目标实现质量"
  - Contract: `review` / Section "输出 Required Corrections 或证据缺口"
  - Contract: `reviewer` / Section "交付结构化 Review 结论"
  - Verify: Review opinion schema、`Recurs:` 归因与 finding 的保证标注格式保持不变；design D7 的 S1、S2 模型对比显示候选 Reviewer 对损坏 YAML 覆盖报 QUESTION 并按有界读法判定、对同一机制的多个实例以一条 finding 给出确认失守/检查后成立/未能检查三部分，R1 不产生无边界误报。

- [ ] G3: Apply 在 FAIL 归因与再次失守时判断边界与投入，不收敛时带选项交用户
  - Contract: `recovery-protocol` / Section "修正后承诺再次失守"
  - Contract: `apply` / Section "处理 Required Corrections"
  - Contract: `apply-quality-integration` / Section "Edge Cases and Exception Handling"
  - Contract: `apply-quality-integration` / Section "Key Acceptance Cases"
  - Verify: 有界且收敛的再次失守仍自行修正、不因失败次数询问；design D7 的 S3 模型对比显示候选 Apply 停止逐例修补，带"缩小保证 / 换方案 / 继续投入"选项与推荐交用户，无边界情形的选项落成明确边界。
