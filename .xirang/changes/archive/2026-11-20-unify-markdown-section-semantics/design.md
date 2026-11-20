## Context

`src/core/parsers/section-blocks.ts` 的 Delta 路径读取 Markdown 根节点，Formal 路径则用行匹配和 fence 掩码；`src/core/model/parser.ts` 还单独识别案例。`src/core/validation/validator.ts` 给同一关键词正则分别传入 Delta 行提取结果和 Formal 原始 body。共享正则不能消除这两处输入分歧。

## Goals / Non-Goals

统一结构、正文与原文之间的对应关系，并保留校验 CLI 原有职责。不是 HTML 富文本、浏览器渲染、旧项目清洗或改变 Seal、回滚、存档策略的工作。

## Decisions

1. 复用现有 Markdown 解析器的节点类型与源码范围。结构从符合现有 Xirang 记法的文档级节点识别；操作选择器仍服从各操作自己的语法。为正文关键词取 Markdown 正文文字，链接取标签而不取地址或标题。保留原始 Section 内容供映射、序列化和归档，不从正文文字反向拼接 Markdown。独立大写关键词的匹配不变。不从逐行减去猜测的隐藏片段，也不移入独立分支的 HTML 分词器或跨节点标签状态。
2. 编译时先解决操作和 identity；保留本次 Section 操作的宿主与标题，用其精确定位物化目标中的 ADDED/MODIFIED Section，复用 Formal 的正文判定。预览、校验与交付消费同一解释和源定位；不拿全模型关键词扫描代替按操作定位，也不削弱目标结构、引用与已应用交付的既有门禁。原有无正文与无关键词诊断仍可区分。
3. 规格迁移复用现有业务 Kind。原 19 个 Section 的入口、批量与选项、类型解析分别归入选择与输出规则；操作前置条件、目标编译、错误与预览归入业务及异常规则；四个旧任务检查和无 Delta 标记保留实际协议。固定验收大点收纳用户正反例。核对当前模型、活动任务及工具中的有效 Section 锚点，只调整实际引用；已归档 Change、历史记录不重写。无需运行时重命名命令、迁移旧项目或引入新 Kind。

## Risks / Trade-offs

- Markdown 节点边界不等于 HTML 标签边界 → 以交接中的 script、template、链接及属性正反例验证，不为“更像浏览器”增设例外。
- 正文投影正确但写回损坏、不同读取入口仍分叉 → 在解析层扩充已有 Section 用例，CLI 复用 `test/commands/output.test.ts` 的夹具走预览、拒绝交付、合法交付与回读。复用既有交付门禁与只读断言。独立分支中按 HTML 容器语义取舍正文的断言不是本 Change 的权威；保留仍有效的结构、原文及链接样例。用只改 A、再同时改 B、再移除 B 区分关键词范围，不用快照锁定说明文字。
- 跨平台位置与换行 → 源范围对应原始 Markdown，既有 LF/CRLF/CR 判定一致；路径沿用 Node path API，不改变目录命名或文件发现。一次性比对迁移前后职责、有效引用和目标模型，不新增针对章节排列或叙述措辞的持久测试。
