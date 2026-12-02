## Goals

- [x] G1: 退役 feedback 的全部用户入口，移除未交付的模板并保持 Snack 的 Delta 指导可达。
  - Contract: `feedback-command` / Section "Feedback command"
  - Contract: `feedback-command` / Section "Feedback skill for agents"
  - Contract: `feedback-command` / Section "Shell completions"
  - Contract: `skill-generation` / Section "Business Logic"
  - Verify: 旧调用按未知命令失败，不提交 Issue；帮助、补全和现行文档不再介绍该命令，无反馈 skill 或替代入口。其余安装清单和 Snack 实际读取的指导不变。

- [x] G2: 收敛阶段登记，仅保留用来识别阶段、交付 skill 和说明用途的有效信息。
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Verify: 六个阶段的身份和实际安装名一一对应，归档阶段仍交付 xirang-archive-change；冗余命令标识、标题和标签不再维护，common 中的阶段用途说明不变。

- [x] G3: 让工作流调用提示指向真实 skill，消除无效配置及重复改写实现。
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `agent-tool-integration` / Section "使用显式工具表面调用语法"
  - Contract: `tool-invocation-references` / Section "Workflow 引用 SHALL 通过显式工具表面元数据渲染"
  - Verify: 从新装交付的 skill 看，OpenCode 的归档提示保留 Change 名和 Seal 条件，Propose 只建议 Explore，两者不引向旧命令；Codex、Claude 和 Pi 的原生语法仍可定位目标，未知引用不被当成阶段替换。交接表实际指令的动作语义及中性调用的传参语义由本次独立审查直接核对，不新增纯文本测试。

- [x] G4: 精简内部角色源元数据而不改变工具制品。
  - Contract: `internal-subagent-generation` / Section "Business Logic"
  - Verify: 固定输入时 Reviewer 和 Optimizer 在 Claude、Pi、OpenCode、Codex 上的八份输出逐字节不变，受管标记及模板可选元数据能力保留。

- [x] G5: 退役旧工作流命令文件生成器、空统计和过时的通用文档入口，保留实际交付与升级清理。
  - Contract: `agent-workbench-projection` / Section "Business Logic"
  - Contract: `agent-workbench-projection` / Section "Edge Cases and Exception Handling"
  - Contract: `agent-tool-integration` / Section "使用显式工具表面调用语法"
  - Verify: 新装和更新的磁盘结果均无新建的独立工作流命令文件，skills、agents 和 references 仍交付；通用文档不再发布旧调用或旧安装路径。空生成统计不再存在；旧受管文件按名单清理，保留实际清理报告及 CLI 输出行为，同名用户文件不动，Windows 与 POSIX 定位同一逻辑目标。

- [x] G6: 移除不参与正式校验的 Section 和 Acceptance Case schema。
  - Contract: `validation-commands` / Section "Business Logic"
  - Contract: `business-specification-standard` / Section "结构门禁与语义审查"
  - Verify: 正式入口对代表性合法输入、缺少规范关键词的 Section 及正文为空的关键验收案例，接受、拒绝和诊断结果不变。

## Required Corrections

- [x] [code_fix] 归档调用实参在渲染后可见且与调用绑定。
- [x] [code_fix] Apply 与 Propose 的完整交付指令保留 Seal 条件和用户切换授权。
- [x] [code_fix] CLI 帮助和四种 shell 的生成及安装补全均不再暴露 feedback。
- [x] [code_fix] 两条升级清理路径都保留名单内的非受管文件，仍清理受管邻例。
- [x] [code_fix] Propose 正文与按需引用共用交接规则：孤立决策留在 Propose，较大缺口获授权才切换。
- [x] [code_fix] Apply 保留有效 Seal 和归档授权门禁，认可同一请求中已经给出的交付授权。
- [x] [code_fix] 有限决策表测试保护条件与动作标识，调用测试验证交付目标和参数而不固定等义连接词。
- [x] [code_fix] 在交接表内覆盖同一请求的归档授权和明确列出的较大设计缺口。
- [x] [code_fix] 引用定位到已安装阶段的交接表，周围等义改写不影响验证。
- [x] [code_fix] 新装与更新从磁盘核对受支持入口，排除退役 feedback skill 和平行命令。
