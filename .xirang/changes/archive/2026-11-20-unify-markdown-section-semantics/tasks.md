## Goals

- [x] G1: 使同一段 Markdown 在预览、正式模型与交付回读中保有同一结构和原文。
  - Contract: `change-sync` / Section "Business Logic"
  - Verify: 注释内标题、案例和反引号不污染结构；真实非法操作使普通和 quick 交付均停在写入前，合法内容回读仍含原始示例。等价 LF、CRLF、CR 输入的结构判断一致。

- [x] G2: 在本次目标 Section 上判定规范正文，而不以源码命中或旧 Section 代替。
  - Contract: `validation-commands` / Section "Business Logic"
  - Verify: 区分链接标签与标题、原始 HTML 节点与相邻普通段落、代码与正文；只改 A 不因旧 B 缺词失败，同时修改 B 则检查其完整目标正文，删除 B 不查词。

- [x] G3: 保持规格迁移后 validate 的职责、引用与使用方式完整。
  - Contract: `validation-commands` / Section "Scope and Non-goals"
  - Verify: 同一 Element 以业务规格表达入口、选择、诊断、预览及任务规则；现行引用可定位，批量过滤、严格模式、无 Delta 标记和非交互行为没有因迁移改变。
