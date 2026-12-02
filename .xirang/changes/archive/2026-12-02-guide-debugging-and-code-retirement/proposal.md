## Why

调用方加 fallback 可以让测试变绿，却未必修复了违反契约的组件。移除一项功能承诺也要求同步退役其专用代码，但不因此授权处置用户数据。息壤的 Apply 与 Reviewer 缺少这两类具体决策的共享按需指导。

## What Changes

- 将 Aegis 中息壤尚未覆盖的因果定位和代码退役判断改写为两份工具中立的共享 reference。
- Apply 和 Reviewer 在各自实际作出相关判断时按需读取；正常功能开发、预期 TDD 红灯及常规审查不预读。
- 以目标契约和实现证据区分故障位置、责任位置、应退役职责及用户数据边界。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `apply`、`apply-role`：调试时依据契约和证据定位修复职责；目标移除行为或涉及旧路径替换时按需读取退役指导并完成相应实现。
- `review`、`reviewer`：独立核对因果修复、目标语义下应退役的旧职责以及用户数据授权边界。
- `references-home`、`agent-workbench-projection`：登记、生成和同步两份共享 reference，将完整受管 reference 数从 41 更新为 43。
- `skill-generation`：规定 Apply skill 对两份 reference 的条件读取入口，避免阶段预读或重复正文。

### Architecture Source

#### Added Elements

None

#### Modified Elements

None

#### Removed Elements

None

#### Architecture Relations

None

## Impact

Guidance 源包括 Apply skill、Reviewer Agent 制品及两份共享 reference；实现影响 Apply reference 声明、共享 reference 组登记及已有投影测试。没有 CLI、配置、Quality 记录格式或用户数据迁移变化。行为对照仅在本 Change 中执行，不新增运行时评估门禁。
