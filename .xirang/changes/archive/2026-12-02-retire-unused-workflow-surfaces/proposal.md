## Why

`xirang feedback` 不是开发流程的前置条件；项目决定不再维护这个 GitHub Issue 快捷入口。另一方面，工作流指导仍把未安装的命令文件当作可用入口；只在测试中使用的模板、登记字段和校验器也会让维护者误判实际交付路径。

## What Changes

- **BREAKING**：整体退役 feedback 命令和独立 Agent skill，清除现行帮助、补全和文档入口。需要提交 Issue 的用户仍可直接使用 GitHub。
- 工作流按阶段标识解析、按显式 skill 名称提示。OpenCode 改用具名 skill 提示；保留 Codex、Claude 和 Pi 的原生 skill 语法。通用文档不再把旧命令写成安装入口。
- 清理未使用的 Snack 片段、清单字段、重复改写、内部 Agent 未交付的元数据、旧命令文件生成器及无效生成统计、旧 Section 校验 schema。保留真正的投影、升级清理和正式校验路径。

## Source Impact

### Behavior Source

#### New Specs

None

#### Modified Specs

- `agent-tool-integration`：现行指导和工具目录说明只介绍实际交付的入口。
- `tool-invocation-references`：明确阶段引用的身份与各工具呈现规则，OpenCode 不依赖旧命令文件。

### Architecture Source

#### Added Elements

None

#### Modified Elements

None

#### Removed Elements

- `feedback-command`：不再提供该 CLI 或配套 skill。

#### Architecture Relations

None

## Impact

影响 CLI 注册、补全、命令文档、工作面生成和相应测试。其他 CLI 命令、已安装的阶段 skill 集合、内部 Agent 输出、正式校验行为和历史制品不变。不引入新依赖或替代子命令。
