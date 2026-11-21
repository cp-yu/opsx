---
operation: MODIFIED
entity: element-declaration
identity: recovery-protocol
kind: element
parent: apply
title: Recovery Protocol
definition: Recovery Protocol 定义 Apply 遇到非预期失败及同一承诺在修正后再次失守时的恢复纪律：通过能区分原因的证据重新判断修法，在目标不变时自主推进，需裁决意图或范围时交由用户决定。
---

## MODIFIED Sections

### Section: 诊断优先于修复

出现非预期失败时（不包括 TDD 中预期的 RED），Apply SHALL 先检查完整错误与相关输出，在编辑前选择能区分可能原因的验证。不要求留存诊断输出或规定是否写文件及存放位置。

## ADDED Sections

### Section: 修正后承诺再次失守

同一承诺在修正后再次失守时，Apply SHALL 解释先前的实现和验证为何未保护该承诺，重新评估实现方法后才继续修改。目标明确时自行修正，即使需要换方案；仅当继续处理需要裁决意图或范围时才询问用户，不因失败次数打断。

## REMOVED Sections

### Section: 单变量修复约束

### Section: 累计 3-strike 升级机制
