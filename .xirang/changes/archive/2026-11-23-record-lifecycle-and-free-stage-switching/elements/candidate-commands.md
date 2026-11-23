---
entity: element-declaration
identity: candidate-commands
kind: element
parent: deterministic-operations
title: Candidate Commands
definition: Candidate Commands 定义 `xirang candidate` 命令面的生命周期行为：`init` 创建隔离 workspace、`status` 只读报告状态、`validate` 确定性只读校验并生成 reviewDigest、`promote` 在 digest 门禁与历史保留下原子替换 formal source。
---

## MODIFIED Sections

### Section: Candidate validation SHALL 确定性且只读

`xirang candidate validate` SHALL 在不写入任何 workspace file 的情况下，对 `build.md`、覆盖结果 `record-coverage.json` 与四个 Candidate 分区执行 canonical representation 校验，对 Candidate 模型执行 Semantic Closure validation；即使四分区没有文件也要检查，缺 Project Root 不返回 digest。`record-source.md` SHALL 按原始 UTF-8 Record 格式校验并保留精确字节，允许 Record 接受的换行。Candidate 与其受管理祖先（含 `.xirang`）须为真实目录。校验在读取这些路径下的内容前拒绝符号链接；提升在进入恢复或写入前同样拒绝链接形式的 `.xirang`。来源快照路径不允许符号链接或非普通文件；在写入 Candidate 覆盖结果与复制快照前即拒绝这种路径，以免之后校验才发现。`record-source.md` 和 `record-coverage.json` 均须为普通文件，必须成对存在或都不存在。覆盖记录成功后、复制来源前的中间状态可以存在，但没有来源快照就不返回 review digest，也不能提升。两份制品俱全时 SHALL 校验覆盖结果对应该快照的精确字节与当前 Candidate 四分区单元的精确路径及字节，并将快照的已确认结构逐字段与 Candidate 比对；结构对象缺失、已确认字段不一致或 `removed: true` 对象仍存在时报告差异。valid result SHALL 包含绑定精确 reviewed bytes 的 SHA-256 `reviewDigest`。其输入涵盖 `candidate.yaml`、`build.md`、四分区的 Candidate 单元及存在的来源和覆盖文件，绑定文件路径及原始字节；Formal 对比与差异输出不参与。

- **覆盖凭据没有来源快照**

  - Candidate 只有覆盖凭据，来源尚未复制或后来被移除
  - 校验报告缺少来源，不交付 digest。提升保留当前 Candidate、活动来源与正式模型，不创建 Build history。

- **Valid Candidate 生成 review digest**

  - Candidate 具有一个 Project Root、合法 identity 与 containment、合法 kind policies、完整 required contracts、合法 Sections 与合法 semantic relations
  - Candidate 自有制品满足其 canonical encoding、newline、Unicode、ordering 与 frontmatter 规则；复制的 Record 满足其来源格式，所有文件遵守 path 与 no-symlink 规则
  - validation 默认 SHALL 只返回必要的 `reviewDigest`；--details SHALL 额外返回 deterministic inventory 与 formal comparison/diff。警告与错误 SHALL 写入 stderr，--json 时为结构化 JSON；无效 Candidate 非零退出且不得交付可用于提升的 digest
  - 对未变化 bytes 重复 validation SHALL 返回相同 digest

- **Non-canonical Candidate 被拒绝**

  - Candidate 自有制品违反 canonical representation rule
  - validation SHALL 返回包含 file、location、violated rule 与 expected representation 的 failure diagnostic
  - SHALL NOT 自动 format、reorder、normalize 或 rewrite Candidate

- **Validate 不修改文件**

  - validation 成功或失败
  - Candidate、formal model 与 history 下的 bytes SHALL 保持不变

- **来源绑定 review digest**

  - Candidate 包含由 Build 复制的确认记录快照与覆盖结果
  - 按各自格式校验并将二者精确字节纳入 reviewDigest；任一字节改变使 digest 改变，校验不写文件。

- **覆盖结果与快照或 Candidate 不对应**

  - 覆盖记录后 Candidate 单元或来源快照字节发生变化
  - validation 报告覆盖过期并失败，不交付 digest。

- **快照结构与 Candidate 不一致**

  - 快照结构确认 Element D 的 parent 为 X，Candidate 中为 Y
  - validation 逐项报告字段差异并失败。

### Section: Candidate promotion SHALL 保留 history 并原子替换 formal source

Promotion 在替换 formal source 前 SHALL 创建包含 `build.md`、存在时的已确认设计来源快照与覆盖结果、promotion metadata 与完整 previous model 的 immutable `.xirang/history/builds/<build-id>/` entry，然后以一个可恢复 transaction 替换完整 formal 分区。promotion 全部成功后，若覆盖结果所指的活动 Build Record 字节与已提升的来源快照完全一致，SHALL 删除该活动 Record；不一致、缺失或 promotion 失败时 SHALL 保留活动 Record 并报告其状态。字节核对与删除须保护其他 Xirang CLI 写操作，不处理非 CLI 进程的并发写入。

- **Promotion 成功**

  - digest 与 revalidation gates 通过
  - history SHALL 包含完整 previous formal source 与 project-relative promotion metadata
  - `.xirang/model/` SHALL 与 Candidate target 完全一致，包括删除 Candidate 中不存在的 stale formal files
  - post-write formal validation SHALL 通过
  - 只有所有前置步骤成功后才 SHALL 删除 active Candidate

- **Backup 无法完成**

  - 无法将完整 previous formal source 写入 history
  - promotion SHALL 在替换 formal source 前失败
  - SHALL NOT 留下 partial successful history entry

- **Replacement 期间 promotion 失败**

  - staging、directory replacement 或 post-write validation 失败
  - transaction SHALL 恢复 previous formal model
  - SHALL 保留 active Candidate
  - SHALL 删除 incomplete transaction/history state

- **History 保留**

  - promotion 重复成功
  - 息壤 SHALL 保留全部 build history entries，直到用户删除
  - formal readers SHALL NOT 将 history 用作 runtime fallback semantic source

- **来源只进入 history**

  - 带确认记录来源的 Candidate 成功 promotion
  - history 保留该精确来源与覆盖结果，formal target 仍仅由四个规范分区组成，不把二者作为运行时语义。

- **提升后清理一致的活动记录**

  - 活动 Build Record 与已提升快照字节完全一致
  - promotion 成功后删除该活动 Record。

- **活动记录在复制后变化**

  - 用户在复制后修订了活动 Build Record
  - promotion 成功但保留该 Record，并报告其与快照不同。

- **全部已审文件被删除**

  - Candidate 目录仍在，仅留下 `candidate.yaml`
  - 使用旧摘要请求提升时，同时报告 digest 不符与 Candidate 不完整，不写入正式模型或历史。
