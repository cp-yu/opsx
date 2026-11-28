---
entity: element-declaration
identity: business-specification-standard
kind: element
parent: authoring-conventions
title: Business Specification Standard
definition: Business Specification Standard 定义业务规格类 Element Contract 的 4+N 内容结构，以四个必需 Section 承载范围、完整业务机制、异常防御与关键验收案例，并允许增加值得独立维护的规范大点。适用范围由 Element Kind 显式声明，CLI 校验必要结构，撰写者与审查者判断语义覆盖与正确性；框架概念及组织性 Element 不因具有 Contract 而自动适用。
---

## MODIFIED Sections

### Section: 结构门禁与语义审查
CLI SHALL 对完整 Semantic Model 执行结构校验；验证 Change 时 SHALL 检查 Expected Semantic Model，不要求每份 Delta 重复携带未变动的基础 Sections。缺失、重复或正文为空的必需 Section、缺少或正文为空的 Acceptance Case、Acceptance Case 放在非专属 Section 中，均 SHALL 报错。

语义覆盖、规范正确性及 +N 是否值得独立维护 SHALL 由撰写者与审查者判断，结构通过不代表语义正确。完整标准由 `.xirang/references/model/business-specification.md` 承载。Build、Explore、Propose 与 Snack 工作面 SHALL 在探索或编写 Element Contract 前提供 business-specification Contract 的定义并要求判断；目标承诺属于该类 Contract，或宿主 Kind 已声明 `contractFormat: business-specification` 时，SHALL 读取完整标准。common 的按需加载索引 SHALL 以探索或编写 business-specification Contract 为入口，完整触发条件由共享阶段入口表达。自然语言 SHALL 使用 business-specification Contract 指代该类 Element Contract，不作为与 Contract 并列的语义对象；机器字段、文件路径及 `## Specification` 记法保持。Apply 消费 Contract 的目标语义，不加载 4+N 撰写规则。
