## Why

同一段 Markdown 在 Delta 中是一项操作，写入 Formal 后却可能因示例标题而多出 Section。把链接标题等源码当作正文也会放过没有规范承诺的 Section。这个问题属于 Contract 的读写与校验，不属于 Web 渲染或已经交付的归档 Change。

## What Changes

- 用同一种 Markdown 解释识别结构与规范正文，保留作者原文；把关键词检查放在映射后的本次目标 Section 上。
- **BREAKING**：仅靠非正文位置的关键词通过校验的新增或修改 Section 将不能交付。`validation-commands` 保留 Element identity，旧 Section 锚点按 4+N 规格重新组织。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `element-contract`、`section`：规定 Formal 与 Delta 的结构边界及保留原文的正文解释。
- `authoring-conventions`：规范关键词和示例的写法。
- `semantic-delta-entry`：区分输入操作和映射后的目标 Section。
- `validation-commands`：迁移完整 CLI 规格，明确映射后校验范围和具体正反例。
- `change-sync`、`change-closure`：交付与只读验证解释一致，保留原文与失败边界。

### Architecture Source

#### Added Elements

None

#### Modified Elements

- `validation-commands`：使用已有的 `capability-specification` Kind；identity、父级、标题与职责不变。

#### Removed Elements

None

#### Architecture Relations

None；无 Kind 定义或 View 变化。

## Impact

涉及 Contract 与 Delta 读取、目标编译与校验、交付回读、写作指导及校验规格的 Section 引用。无新 CLI 选项、HTML 解析器或归档格式；不回补 v0.2.11。
