## Context

当前 Record 生命周期由 `xirang record consume` 收口：Propose 在用户接受最终 Change 后调用它，复制 `record-source.md`、核对覆盖并删除活动 Record；Build 也用它把 Record 交给 Candidate。覆盖结果 `record-coverage.json` 每个目标只有一份，指纹绑定整个目标模型。Archive 不处理 Record。工作面方面，Design Record 只有一个 reference，Explore 也会载入编译与交接规则；“读取 reference”的复用限定散落在各入口，写法不一致。

本设计的确认来源是活动记录 `propose-supplements-before-acceptance.md`（提示词原文以其中条目为准，例如 `stage-switching-rule-in-common`、`propose-record-triggers-and-compilation-change-paragraph`、`propose-review-disclosure-final-wording`、`apply-build-archive-prompt-edits`）。

## Goals / Non-Goals

**Goals:**
- Record 在普通 Change 中从绑定到归档保持活动，除非用户明确授权丢弃；阶段切换不改变它。
- 覆盖结果按 Record 分别保存、按相关范围判定失效，Apply 入口由 CLI 轻量核对。
- Build 用直接复制替代 consume，提升成功后按字节一致性清理。
- 工作面只在一处声明阶段切换与 reference 复用；Explore 不载入编译规则。

**Non-Goals:**
- 一份 Record 绑定多个 Change、解绑或改绑命令。
- Snack 绑定或覆盖 Record。
- 迁移已归档 Change 中的 `record-source.md` 与 `record-coverage.json`。
- Archive 对 Record 做任何覆盖或指纹检查。

## Decisions

### D1 绑定保存在 Record 元数据

`record bind` 在 Record frontmatter 元数据中写入所属 Change 名（例如 `change: <name>`），不在 Change 目录维护清单，文件名寻址按目录中的精确名称（包括大小写）。理由：一份 Record 只属于一个 Change 由单字段天然保证；`record list`、`status`、`archive` 扫描 `.xirang/records/` 即可得到某 Change 的全部绑定；rename 无需同步绑定；重命名时失效旧名称和目标名称的旧覆盖，改回原名称也须重新记录覆盖。备选的 Change 目录清单需要跨 Change 扫描才能保证唯一，并在 Record 改名时同步，被放弃。元数据解析（目前 `exactKeys` 只接受既有字段）需接受该可选字段，旧记录无该字段即为未绑定，不需迁移。

### D2 覆盖结果与归档布局

- Change：每份绑定 Record 的覆盖结果写入 `.xirang/changes/<name>/records/<record-stem>.coverage.json`，互不覆盖。文件名含大写字符或可读名称超过单个路径组件上限时改用 `@<filename-hash>.coverage.json`；`@` 不属于合法记录文件名，避免和可读文件名冲突，也不会在大小写不敏感的文件系统中把旧名称的覆盖视为新名称的结果。
- Archive：三种模式把绑定 Record 原样移入归档目录的 `records/<filename>`，与覆盖结果同处。
- Candidate：保持单份 `record-source.md` 与 `record-coverage.json`（Build 一个 Candidate 只用一份 Record）。

### D3 覆盖指纹与状态判定

Change 覆盖结果内部保存三项：Record 原始字节 hash；本 Change 四分区 Semantic Delta 文件路径和原始字节的稳定指纹（不读取 proposal/design/tasks，不依赖正式模型）；相关范围在当前正式模型中的内容快照。相关范围包括 Record 明示关联的 identity、结构对象和覆盖明细指向的准确位置：Section 或 Acceptance Case 不扩大为其宿主 Element 的全部内容。复用基准快照的规范化比较，但不沿父级、Kinds 或关系扩展关联范围。

判定：校验和覆盖 Change 凭据的全部字段，忽略 JSON 排版；校验和与条目、位置和范围的完整性分别检查。凭据缺项、缺必要相关范围、校验和、Record hash 或 Delta 指纹不一致 → `stale`；无结果 → `missing`；否则 `current`。相关范围快照与当前正式模型不同 → 另报 drift 及变化 identity。Candidate 覆盖收据以 NFC 写入，非 NFC 字符串以 JSON 转义保留解码值，不改动原始 Record。摘录允许逐字命中；排版比较采用与 Contract 一致的 GFM，保留链接、代码与标识符中的字面标点。Candidate 覆盖绑定 Record hash 及 Candidate 四分区单元的精确路径与字节，不把相同解析语义等同于相同覆盖证据。

备选“只比较整个目标模型指纹”会因任何无关归档失效，正是本次要消除的误报，被放弃。

### D4 status 输出

`xirang status --change <name> --json` 增加 `records: [{ filename, coverage, drift? }]`，`drift` 仅在相关范围变化时出现并列出 identity；文本输出每份 Record 一行。`ready`/`blocked` 语义不变，开工判断由 Apply 模板依据该字段完成，避免把记录状态混进制品就绪定义。没有绑定时省略该字段。Archive 的制品就绪查询用 `--no-quality --no-records`，避免通过查询间接读取覆盖状态。

### D5 bind 与相关命令的边界

- bind：只接受 context 为 change 的 Record 与活动 Change；已绑定同一 Change 视为成功无变化；已绑定其他 Change 拒绝并报告当前归属。
- `record coverage --change` 只接受已绑定到该 Change 的 Record，未绑定时提示先 bind，避免覆盖结果游离于归属之外。
- rename 保留元数据中的绑定；rename/discard 先发布 Record 移动再使源覆盖失效；失效失败则撤回移动，旧目标收据仅在目标尚不活动时暂存，绑定目标缺失视为无收据；discard 删除文件即解除绑定（仍需用户明确授权）；update 不受绑定影响，Explore 可在 Apply 中途修订已绑定 Record。

### D6 移除 consume，职责迁移

删除 `record consume` 命令、`src/core/record/consume.ts` 及其测试，不保留别名。原由 consume 承担的两项 Candidate 保证迁入 `xirang candidate validate`：覆盖结果与 `record-source.md` 字节及当前 Candidate 指纹对应（复用 `validateCoverageSnapshot` 与指纹计算），以及快照结构逐字段比对（复用结构比较）。来源采用 Record 的 UTF-8 格式规则，保留包括 CRLF 在内的来源字节。来源和覆盖必须同时存在或同时缺省，任一占用路径的目录均无效。只有覆盖的中间状态可以等待复制，无法获得 review digest。最终确认前及提升前在 Build 工作面重新逐字节比较活动来源与快照；直接 CLI 提升仍以经审阅的快照为准。空 Candidate 不跳过语义闭合；`candidate.yaml` 的原始字节也参与 review digest，覆盖仍只绑定 Candidate 四分区；Build 的新版本无论由谁编辑或是否包含 Record，都须重新独立审查并确认新摘要。`candidate promote` 在全部成功后按 `record-coverage.json` 中的文件名定位活动 Record，在 Record 共用写锁内比对当前字节并仅删除完全一致的版本。Candidate 校验和提升恢复前也检查受管理目录，拒绝链接形式的 `.xirang`。记录 Candidate 覆盖前及 Agent 复制前均拒绝不安全的来源快照目的路径；复制以独占临时文件和重命名完成，不穿透链接。创建、修改、绑定、改名、丢弃、覆盖与归档移动共用项目内 Record 写锁；竞争时明确拒绝、可重试，提升后无法获得清理锁则报告保留。释放锁出错只报告独立警告，操作结果或原失败原因不受影响。外部编辑器或其他非 CLI 进程的并发写入不受保证。在结果中报告删除、保留或原记录缺失。

### D7 Archive 事务

Archive 在现有交付/放弃事务中加入绑定 Record 的移动：写入前完成路径与冲突检查；移动失败时与模型写入、Change 移动一并撤回；`--quick`、`--abandon` 同样移动且不检查覆盖。路由只解码并校验 frontmatter，无效 UTF-8 头部拒绝，正文原样留档。新归档结果提供已移动文件名 `movedRecords`，默认及 quick 的 Agent Git 交接据此同一提交纳入副本及跟踪的活动路径删除；交付前另按最近跟踪路由识别当前 Change 已删除的旧路径。残余实现用限定路径提交，semantic boundary 不消费已存在的暂存内容，已暂存的相关删除保留给归档提交。归档父目录属性关闭 Record 的内容过滤，暂存与提交中核对精确 blob，并用临时索引按待提交树与实际归档提交树检出校验，不使用现场属性；合并后验证接收工作区的实际字节，不一致不报告交付完成。放弃不交接。

### D8 工作面

- 新增 reference `xirang-design-record-compilation.md`（Writing rules、Coverage gate、Output and handoff），原 `xirang-design-record.md` 去掉这三节及开头“owns … writing rules, the coverage gate, and handoff”；common 按需加载表新增编译 Record 的触发行。
- common Stage entry 段与 Load and reuse 段按确认原文修改；删除 guidance-loading 五个入口片段、Explore 风格参考入口的 “unless already available and current”，以及 Apply Step 1 的 “Reuse current guidance;”；Explore 正文不再自定义 Record protocol 的复用条件。
- Explore 两处收尾、Propose（权限表、入口、Step 2/4/11/12、披露与审阅段、WARNING 句）、Apply Step 1、Build（入口、Step 1、coverage/copy/validate 子项、Step 15）、Archive（Quick 说明后一句）按确认原文修改。Propose 在起草或审阅期间新增适用记录时立即绑定，完整版本收尾重新发现来源；Snack 不变。
- Apply Worktree 隔离将源 status 列出的 `.xirang/records/` 活动绑定文件纳入字节级传递与状态比对，源清理与实现开始前停止不完整的传递。跟踪旧路径的删除以源暂存区中仍存在的条目判定绑定；无暂存条目才用原 `baseCommit`。将适用的删除与替代路径在清理源暂存区及工作区前提交至 Worktree，保留原 `baseCommit`；提交的 blob、`status` 和按待提交树与实际提交树检出的字节仍须与已核验的 Record 一致；无暂存差异时仍核对现有 HEAD blob。暂存资格按源忽略规则判定，源被忽略且未跟踪的文件只传递工作区字节，不暂存；源暂存区独有的新增在验证后须同时清理源索引与工作副本。
- 生成面经 `xirang update` 投影，源模板为唯一维护位置。

### D9 文档

`docs/cli.md` 删除 consume 用法并补充 bind、status 的记录字段；项目定义 `AGENTS.md` 中“经 `xirang record coverage` 与 `xirang record consume` 交接”“交接后保留在目标中的 record-source.md…”等描述改为绑定、随 Archive 封存与 Build 复制的表述。

## Risks / Trade-offs

- [Delta 的纯格式改动使覆盖变为 stale] → 只需重跑 coverage，不改变语义；接受这一保守结果。
- [覆盖位置以外的语义被其他 Change 修改而未报 drift] → 相关范围已包含 Record 关联对象与全部覆盖位置；范围外的影响属于 Change 间普通冲突，由归档时的 Delta 校验与 Review 承担。
- [Quality 完成后修改 Record 并直接归档] → Archive 按确认不检查；修改 Record 须经 Propose 更新 Change，Change 改变即需重新 Quality。
- [用户手改 Record 元数据中的绑定] → 合法文件可由用户直接编辑；CLI 按当前内容读取，不另做保护。

## Migration Plan

无数据迁移：旧 Record 无绑定字段即未绑定；已归档 Change 的快照保持原样；不迁移活动 Change 下旧式根目录覆盖文件；需要覆盖的记录按新协议绑定并提交。本 Change 自身的记录在 `record bind` 实现后绑定到本 Change，并按新布局重新记录覆盖，归档时随本 Change 封存。

## Open Questions

None
