---
entity: element-declaration
identity: recovery-protocol
kind: element
parent: apply
title: Recovery Protocol
definition: Recovery Protocol 定义 Apply 遇到非预期失败及同一承诺在修正后再次失守时的恢复纪律：通过能区分原因的证据重新判断修法，在目标不变时自主推进，需裁决意图或范围时交由用户决定。
---

## Specification

### Section: 诊断优先于修复

出现非预期失败时（不包括 TDD 中预期的 RED），Apply SHALL 先检查完整错误与相关输出，在编辑前选择能区分可能原因的验证。不要求留存诊断输出或规定是否写文件及存放位置。

### Section: 修正后承诺再次失守

同一保证在修正后再次失守时，Apply SHALL 解释先前的实现和验证为何未保护它，先重新列出该保证的完整清单（入口、输入的来源与形式、操作留下的状态、运行环境），并重新评估实现方法，例如让共享该保证的所有入口使用同一检查，而不是只修补被点名的路径；之后才继续修改。是否为同一保证，依据 finding 标注的 Element、Section 与具体保证判断。目标明确时自行修正，即使需要换方案；仅当继续处理需要裁决意图或范围时才询问用户，不因失败次数打断。

- **祖先目录再次暴露符号链接**
  - 上一轮修复了快照路径上的符号链接，本轮 finding 以同一保证标注指出受管祖先目录是符号链接
  - Apply 先重新列出该保证的全部入口与路径每一级，再决定修法，不再单独补一处检查
