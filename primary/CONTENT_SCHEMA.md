# 拾阶小学 · 二年级上册互动教材 内容 JSON 规范

每个课时 = 一个 JSON 文件，按年级/学期放在 `primary/src/content/grades/<年级学期>/` 下（当前为 `g2-t1`）：

- 数学：`primary/src/content/grades/g2-t1/math/<id>.json`（`subject: "math"`）
- 语文：`primary/src/content/grades/g2-t1/chinese/<id>.json`（`subject: "chinese"`）

文件内容为 **单个 Lesson 对象**（不是数组）。`import.meta.glob('./content/grades/*/{math,chinese}/*.json')` 会把所有年级目录下的课时 JSON 静态内联进离线 HTML，**不得引用网络图片/字体/音频**。新增年级时先在 `primary/src/content/grades/index.json` 登记。

## 1. Lesson 顶层字段

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | string | ✓ | 全局唯一小写短横线 ID，与文件名一致。数学：`m01`…`m26`；语文：`c01`…`c35` |
| `subject` | `"math"` \| `"chinese"` | ✓ | 与所在目录一致 |
| `order` | number | ✓ | 本科目内排序（数学 1–26，语文 1–35），唯一 |
| `unitNo` | number | ✓ | 单元序号（见各自目录清单）；目录按它分组并排序 |
| `unit` | string | ✓ | 单元名，如 `第一单元 · 分类与整理` |
| `no` | string | ✓ | 卡片角标，如 `1`、`2`、`3` 或 `园地一` |
| `title` | string | ✓ | 课时标题，如 `按形状分类` |
| `page` | number | 选填 | 教材页码（PDF 页 = 教材页 + 5 时以教材页为准） |
| `intro` | string | ✓ | 一句话开场（猫头鹰老师口吻，≤ 60 字） |
| `story` | string[] | ✓ | 生活情境 2–4 段，每段 1–3 句，适合 7–8 岁儿童 |
| `explain` | ExplainBlock[] | ✓ | 讲解块 3–5 个，必须覆盖教材本页核心知识点 |
| `hands` | Hands | ✓ | 一道能动手的互动题，见第 3 节 |
| `quiz` | Quiz[] | ✓ | 检测题 2–3 道（见第 2 节） |
| `tip` | string | 选填 | 一句学习小贴士 |

## 2. 子类型

```ts
interface ExplainBlock {
  kind: 'why' | 'how' | 'note' | 'poem' | 'table' | 'method'  // 展示标签：🤔 为什么 / 🧭 怎么做 / 📌 记一记 / 🖋 诗文 / 📊 表格 / 🔑 好方法
  title: string      // 块标题
  text?: string      // 正文（note/poem 也可放这里，换行用 \n，会被渲染成普通文本）
  table?: { head: string[]; rows: string[][] }   // kind='table' 时用
}
interface Quiz {
  q: string          // 题干
  options: string[]  // 3–4 个选项，纯文本（不要写 A. 开头）
  answer: number     // 正确选项从 0 开始的下标
  explain: string    // 答后解析，≤ 60 字
}
```

## 3. Hands（8 种互动，每题只用其中一种）

### 3.1 `match` 连线配对（语文识字/词语搭配、数学口诀↔算式、单位↔实物，最常用）

```json
{ "type": "match", "prompt": "把字和它的偏旁连起来", "hint": "先点左边，再点右边",
  "pairs": [["蜻", "虫字旁"], ["晴", "日字旁"]] }
```
`pairs` 为 `[左, 右]` 数组，4–6 对；右侧会自动打乱显示。

### 3.2 `calc` 算一算（数学口算/填空，最常用）

```json
{ "type": "calc", "prompt": "用口诀算一算", "hint": "两三得六",
  "questions": [ { "q": "3 × 4 = ?", "answer": 12, "tip": "三四十二" }, { "q": "6 × 6 = ?", "answer": 36 } ] }
```
`answer` 必须是 **数字**（输入框是 number），`q` 末尾带 `=` 或 `= ?` 均可；3–5 小题。

### 3.3 `groups` 平均分（数学除法/乘法，一次性给题目）

```json
{ "type": "groups", "prompt": "把 12 个苹果平均分给 3 只小猴", "hint": "轮流放，每群一样多",
  "total": 12, "n": 3, "emoji": "🍎", "unit": "个" }
```
`total` 必须能被 `n` 整除；点按钮一个个放，放完检查是否每群一样多。

### 3.4 `array` 点阵图（乘法意义）

```json
{ "type": "array", "prompt": "每行点 4 个，点满 3 行", "hint": "3 行，每行 4 个",
  "challenge": { "rows": 3, "cols": 4 }, "rowName": "行", "colName": "个" }
```
`rows * cols` 建议 6–24。把全部格子点满后出现“数一数”按钮。

### 3.5 `sort` 分类（数学分类与整理、语文词性分类）

```json
{ "type": "sort", "prompt": "把下面的字按偏旁分一分", "hint": "点一个词，再点它该进的筐",
  "bins": [ { "id": "water", "label": "氵" }, { "id": "wood", "label": "木" } ],
  "items": [ { "label": "江", "emoji": "💧", "bin": "water" }, { "label": "林", "emoji": "🌲", "bin": "wood" } ] }
```
`items` 每项 `bin` 必须是 `bins[].id` 之一。先点物品再点筐；3–2 筐，6–8 个物品。

### 3.6 `pick` 选一选（语文理解题/数学判断题）

```json
{ "type": "pick", "prompt": "读课文，选一选", "hint": "看清题目再选",
  "questions": [ { "q": "小蝌蚪的妈妈是谁？", "options": ["鲤鱼", "乌龟", "青蛙"], "answer": 2, "explain": "青蛙妈妈说…" } ] }
```
2–3 题，每题 3–4 选项。

### 3.7 `order` 排顺序（语文课文顺序/造句/数学步骤）

```json
{ "type": "order", "prompt": "按课文顺序排一排", "hint": "按事情发生的先后顺序",
  "items": ["小蝌蚪长出两条后腿", "小蝌蚪长出两条前腿", "尾巴变短了", "尾巴不见了"] }
```
`items` 为 **正确顺序**（渲染时会打乱池子），长度 4–6；**必须按正确顺序写**，因为程序按 `items` 的下标判定。

### 3.8 `measure` 量一量（长度单位）

```json
{ "type": "measure", "prompt": "量一量小棒有多长", "hint": "从 0 刻度量起，数数有几个大格",
  "length": 5, "start": 0, "unit": "cm", "object": "小棒" }
```
`length` 为整数（1–14），`start` 为 0–3；`unit` 为 `"cm"` 或 `"m"`。同一课时内容只用其一即可。

---

## 4. 语言与质量要求

- 全部面向 **浙江小学二年级上册（人教版 2025 新版）** 学生；语言口语化、短句、有画面感。
- 拼音用汉语拼音标注多音字/生字（可写 `hái`），**不要用 HTML 标签**，不要 Markdown 语法。
- 数学：以教材页码内容为依据，讲解要说明“为什么”，互动题要和知识点一一对应；口诀/答案必须正确。
- 语文：课文引用要忠于教材原文（可节选 1–2 句重点句）；识字教学要讲清字形/偏旁/字义，不要把课文整篇复制。
- `story`/`intro` 要贴近二年级生活（校园、家庭、秋游、小动物）。
- 每个 JSON 文件必须是 **合法 UTF-8 JSON**（双引号、无注释、无尾逗号）。
