## Goals

- [x] G1: Quality CLI 接受符合条件的措辞澄清记录，并逐条拒绝不符合条件的写入
  - Contract: `quality-cli-gate` / Section "Business Logic"
  - Verify: 在真实 Git 提交上，A 的 full-change PASS 含 `QUESTION [` finding、B 是 A 的后代且改动限于本 Change 目录或绑定当前 Change 的正式 Record 新增、更新、尚无 Opt 处置时，clarification 写入成功且 revision 加一；无 QUESTION、A 等于 B、B 非 A 后代、改动 `src/` 或同名前缀目录 `<name>-old/`、移入或移出 Change 目录的重命名、删除 Record、改动其他 Change 或未绑定的 Record（包括仅工作区绑定正确）、已有 Opt 处置、basedOn 不是最新 full-change 时，各自返回稳定诊断且 Quality JSON 字节不变；clarification 带 FAIL、缺 basedOn 或其他 kind 带 basedOn 时以 exit 2 和 INVALID_INPUT 拒绝。

- [x] G2: 首次 Opt 从最新有效澄清提交开始，澄清在任何门禁中都不算独立审查
  - Contract: `quality-cli-gate` / Section "Business Logic"
  - Verify: 有有效 clarification 时首条 Opt 以 A 或较早 clarification 为 baseCommit 被拒绝，以最新 clarification 的 commit 为 baseCommit（含 B→B 无改动）被接受；之后记录新的 full-change 时，旧 clarification 失效，起点回到新 full-change 的 commit；clarification 后 Opt 交付 B→C（C 不等于 B）时，仅有 clarification 不能让 Seal(C) 通过，取得 C 的 incremental 或 full-change PASS 后才通过；没有 clarification 的既有 Opt、Seal 序列（含 supplemental 不能单独补审、Seal 必须绑定后审提交、历史重写拒绝）行为不变；status 显示 clarification 的 commit 与 basedOn，状态判定不因它改变。

- [x] G3: Quality 协议投影包含 clarification，而 Reviewer 工作面不包含
  - Contract: `quality-cli-gate` / Section "协议说明的单一来源与投影"
  - Verify: `xirang quality review` 的 help 与生成的 Quality CLI reference 从实现 schema 产生 clarification 的形状与 basedOn；生成的 Reviewer 指令所接受的 reviewKind 与输出 schema 仍只有 Reviewer 可交付的类别，不出现 clarification 或 basedOn；Archive 工作面仍不投影 Apply 专属 Quality references。

- [x] G4: Apply 在纯措辞裁定后写入澄清并按普通流程默认 Opt
  - Contract: `apply-quality-integration` / Section "Business Logic"
  - Verify: 生成的 Apply Step 4、Step 5 与相关入口不再指示纯措辞裁定跳过 Opt、记 `not_performed` 后 Seal B，而是提交并核实 B、写入 `basedOn` 为 A 的 clarification，再以 B 为基线默认 inspection；指引写明 CLI 只检查路径，B 改变验证方向、验收结果或其他承诺时不得写 clarification，须对 B 取得 full-change PASS；恢复时以已记录的 clarification 与 Git 中的 B 为据，不能确定 B 时不回退绑定 A。受管生成面与源模板一致。

## Required Corrections

- [x] [artifact_fix] `apply-quality-integration / Business Logic`：已核实的措辞澄清从 B 开始默认 inspection；初次、恢复与直接进入共用一个 Agent-facing 动作路由。回归测试解析动作表并覆盖 verification、记录、inspection、已有 Opt、Seal 与 Review 分流。遵照用户判断，不单独验证主 Agent 是否如实分类承诺变化或证据充分性；这些行为仍由 Apply 指引和主 Agent 判断负责。
