---
entity: element-declaration
identity: tool-invocation-references
kind: element
parent: agent-tool-integration
title: Tool Invocation References
definition: Tool Invocation References 定义 workflow 引用在不同工具表面上的渲染规则：通过显式工具表面元数据渲染用户可调用 workflow 引用，缺少精确语法时使用中性 skill invocation 文案，不通过字符串猜测生成引用。
---

## Specification

### Section: Workflow 引用 SHALL 通过显式工具表面元数据渲染

系统 SHALL 按 `workflowId` 识别共享清单中已登记的阶段，使用其显式 `skillDirName` 渲染工具 guidance 中的引用。阶段标识和交付名称各有一个来源，不另设同义阶段标识，不拼接或猜测 skill 名。只转换交付 skill 源中显式标记且阶段已登记的引用；未知阶段标记和普通文本原样保留。不为任意 Markdown 代码、转义或嵌套示例推断同形标记是否作为字面文字。

对 `workflowId: archive`，实际交付名是 `xirang-archive-change`。Apply 在 Step 6、Seal 有效且只获 Apply 授权时，SHALL 使用同一份工具中立的归档指引：提示调用 `xirang-archive-change` skill，并保留可见的 `<change-name>` 参数；无须另列自然语言的归档入口。用户仍可直接通过自然语言请求 Archive。该指引不列工具专属快捷命令；其他 workflow 引用和 CLI 引导的渲染规则不受此限制。

整份交付指令 SHALL 对动作、触发条件和阶段切换授权保持一致，参数在 Markdown 中可见，且提示能定位实际安装的 skill。未获得有效 Seal 时，CLI 拒绝默认归档，Change 保持活动。此保证不包含真实 Agent 在不同客户端、模型或会话中必然遵循。以 OpenCode 的 Propose 入口为例：就绪检查发现孤立决策时留在当前阶段；需要较多设计工作时建议 Explore，不自动切换：confirm an isolated decision here or recommend the `xirang-explore` skill for substantial design work.

Apply SHALL 以其输出步骤 reference `.xirang/references/apply/output.md` 中的交接决策表为唯一规则来源，Propose SHALL 以其阶段 skill 的交接决策表为唯一规则来源；其他交付指令引用对应的表。Apply 无有效 Seal 时不走默认交付；Seal 有效时，仅授权 Apply 则提示用户可请求归档，不自行执行；已授权归档（包括同一请求中明确授权）则按 Archive 的门禁交付，不要求再次授权。Propose 的孤立决策留在本阶段；较大设计缺口只建议 Explore，未授权时停在 Propose，不写依赖缺口的内容，授权后才切换。

### Section: 公共 skill 与阶段 skill 的定位

系统 SHALL 通过显式登记的 skill 名称与工具路径元数据交付 common 与阶段 skills 的加载入口。Agent SHALL 使用所在工具已发现的 skill 位置，或生成面明确给出的路径读取指导，不猜测名称、目录或调用语法。common 路由使用显式阶段到 skill 的对应关系；阶段入口以显式 common 标识补齐依赖，已选阶段保持不变。

精确用户调用语法存在时 SHALL 按工具元数据呈现；缺少时使用含明确 skill 名称的中性加载文案。自然语言表达阶段意图不要求用户再输入工具调用语法。生成路径 SHALL 使用 Node.js path API；内置 reference 引用仍明确以 project root 为基准。

- **跨工具入口**：同一用户意图在各工具中定位对应 skill，补 common 后继续既定阶段。
- **Windows 路径**：Windows、macOS、Linux 上按工具目录元数据解析文件，路径分隔符不改变依赖加载结果。
