// 一次性迁移：把《个性化诊断与教学方案》里的草稿知识点旧码统一到两份教学大纲的稳定 ID。
// 运行：node unify-ids.mjs （已完成，可重复运行，幂等）
import fs from 'node:fs'
import path from 'node:path'

const file = path.join(import.meta.dirname, '个性化诊断与教学方案.md')
let text = fs.readFileSync(file, 'utf8')

const SECTION_3 = `## 3. 知识点体系与 ID 编码

**口径统一（v1.1）：** 本方案不另设知识点 ID，全部复用两份教学大纲的稳定 ID：语文见《语文二年级教学大纲》§2（\`CN-FOU/WRD/SEN/REA/EXP/WRI\`），数学见《数学二年级教学大纲》§3（\`MA-NUM/MUL/MEA/GEO/REL/LOG/EXP/APP\`）。ID 规则 \`^(CN|MA)-<域>-<三位序号>$\`，字符仅大写字母与连字符（匹配 progress.ts 的 \`^[A-Za-z0-9_-]{1,40}$\` 校验，可安全作为记录 key）。早期草稿的两位序号旧码只在 §3.3 作历史对照，不再用于新数据。

### 3.1 语文 CN（摸底卷覆盖 18 个知识点）

| 稳定 ID | 名称 | 对应摸底题号 | 大纲出处 |
|---|---|---|---|
| CN-FOU-001 | 汉语拼音复习与生字认读 | 语2 | 语文大纲 §2.1 |
| CN-FOU-003 | 偏旁部首与字形结构 | 语3 | 语文大纲 §2.1 |
| CN-WRD-001 | 生字认读（五级层次总纲） | 语1 | 语文大纲 §2.2 |
| CN-WRD-008 | 多音字辨析 | 语4 | 语文大纲 §2.2 |
| CN-WRD-011 | 量词搭配 | 语6 | 语文大纲 §2.2 |
| CN-WRD-012 | 词语积累与搭配 | 语5 | 语文大纲 §2.2 |
| CN-SEN-002 | 句中词语理解（加点词） | 语10 | 语文大纲 §2.3 |
| CN-SEN-003 | 句子扩展（写具体） | 语18 | 语文大纲 §2.3 |
| CN-SEN-004 | 句子排序 | 语9 | 语文大纲 §2.3 |
| CN-SEN-005 | 句子仿写 | 语8 | 语文大纲 §2.3 |
| CN-SEN-006 | 标点符号 | 语7 | 语文大纲 §2.3 |
| CN-SEN-010 | 句式造句 | 语12 | 语文大纲 §2.3 |
| CN-REA-004 | 提取信息并指读原句 | 语13、语14 | 语文大纲 §2.4 |
| CN-REA-005 | 分析推断（原因、想法、道理） | 语16 | 语文大纲 §2.4 |
| CN-REA-006 | 概括表达 | 语15 | 语文大纲 §2.4 |
| CN-REA-008 | 证据意识：答案来自哪句话 | 语17 | 语文大纲 §2.4 |
| CN-EXP-001 | 复述（按顺序说完整） | 语19 | 语文大纲 §2.5 |
| CN-WRI-002 | 看图写话（四要素） | 语11 | 语文大纲 §2.6 |

### 3.2 数学 MA（摸底卷覆盖 14 个知识点）

| 稳定 ID | 名称 | 对应摸底题号 | 大纲出处 |
|---|---|---|---|
| MA-NUM-001 | 100 以内进位加法/退位减的位值理解 | 数4、数5 | 数学大纲 §3.1 |
| MA-NUM-002 | 100 以内数的认识：数位、大小、序数 | 数1、数2、数3 | 数学大纲 §3.1 |
| MA-MUL-006 | 7、8、9 的乘法口诀 | 数6 | 数学大纲 §3.2 |
| MA-MUL-007 | 乘加、乘减两步运算 | 数8 | 数学大纲 §3.2 |
| MA-MUL-009 | 用 2～6 的乘法口诀求商 | 数7 | 数学大纲 §3.2 |
| MA-REL-002 | 平均分模型：等分除与包含除 | 数10 | 数学大纲 §3.5 |
| MA-REL-006 | 两步应用题的关系链 | 数11 | 数学大纲 §3.5 |
| MA-APP-001 | 应用题建模五步法 | 数9、数12 | 数学大纲 §3.8 |
| MA-GEO-001 | 角的初步认识：顶点与两条边 | 数14 | 数学大纲 §3.4 |
| MA-GEO-006 | 平面图形的认识（一年级衔接） | 数13 | 数学大纲 §3.4 |
| MA-GEO-007 | 图形拼组与计数（一年级衔接） | 数15 | 数学大纲 §3.4 |
| MA-MEA-003 | 米的认识与米厘米换算 | 数16 | 数学大纲 §3.3 |
| MA-MEA-005 | 长度估测、单位选择与解决问题 | 数17 | 数学大纲 §3.3 |
| MA-MEA-007 | 认识钟面、整时与半时 | 数18 | 数学大纲 §3.3 |

> 数5 的竖式作答另涉 \`MA-NUM-004/005\`（竖式算法），数14 另涉 \`MA-GEO-002\`（直角辨认）；模底时按上表主 ID 记分，副 ID 只作教学提示。

### 3.3 旧码 → 稳定 ID 映射（仅用于历史草稿对照）

| 旧码 | 稳定 ID | 旧码 | 稳定 ID |
|---|---|---|---|
| CN-ZC-01 | CN-WRD-001 / CN-FOU-001 | MA-SG-01 | MA-NUM-002 |
| CN-ZC-02 | CN-FOU-003 | MA-SG-02 | MA-NUM-002 |
| CN-ZC-03 | CN-WRD-008 | MA-SG-03 | MA-NUM-002 |
| CN-ZC-04 | CN-WRD-012 | MA-JS-01 | MA-NUM-001 |
| CN-ZC-05 | CN-WRD-011 | MA-JS-02 | MA-MUL-006 |
| CN-JZ-01 | CN-SEN-006 | MA-JS-03 | MA-MUL-009 |
| CN-JZ-02 | CN-SEN-005 | MA-JS-04 | MA-MUL-007 |
| CN-JZ-03 | CN-SEN-004 | MA-YY-01 | MA-APP-001 |
| CN-JZ-04 | CN-SEN-002 | MA-YY-02 | MA-REL-002 |
| CN-YD-01 | CN-REA-004 | MA-YY-03 | MA-REL-006 |
| CN-YD-02 | CN-REA-006 | MA-YY-04 | MA-APP-001 |
| CN-YD-03 | CN-REA-005 | MA-JH-01 | MA-GEO-006 |
| CN-YD-04 | CN-REA-008 | MA-JH-02 | MA-GEO-001 |
| CN-BD-01 | CN-WRI-002 | MA-JH-03 | MA-GEO-007 |
| CN-BD-02 | CN-SEN-010 | MA-CL-01 | MA-MEA-003 |
| CN-BD-03 | CN-SEN-003 | MA-CL-02 | MA-MEA-005 |
| CN-BD-04 | CN-EXP-001 | MA-CL-03 | MA-MEA-007 |

> 该知识点清单为 v1 基线；教材版本确认后（第 11 节）可微调题号映射，但稳定 ID 一旦发布不得改名（历史记录依赖它）。`

const start = text.indexOf('## 3. 知识点体系与 ID 编码')
const end = text.indexOf('\n---\n', start)
if (start < 0 || end < 0) throw new Error('找不到 §3 边界')
text = text.slice(0, start) + SECTION_3 + text.slice(end)

const map = {
  'CN-ZC-01': 'CN-WRD-001',
  'CN-ZC-02': 'CN-FOU-003',
  'CN-ZC-03': 'CN-WRD-008',
  'CN-ZC-04': 'CN-WRD-012',
  'CN-ZC-05': 'CN-WRD-011',
  'CN-JZ-01': 'CN-SEN-006',
  'CN-JZ-02': 'CN-SEN-005',
  'CN-JZ-03': 'CN-SEN-004',
  'CN-JZ-04': 'CN-SEN-002',
  'CN-YD-01': 'CN-REA-004',
  'CN-YD-02': 'CN-REA-006',
  'CN-YD-03': 'CN-REA-005',
  'CN-YD-04': 'CN-REA-008',
  'CN-BD-01': 'CN-WRI-002',
  'CN-BD-02': 'CN-SEN-010',
  'CN-BD-03': 'CN-SEN-003',
  'CN-BD-04': 'CN-EXP-001',
  'MA-SG-01': 'MA-NUM-002',
  'MA-SG-02': 'MA-NUM-002',
  'MA-SG-03': 'MA-NUM-002',
  'MA-JS-01': 'MA-NUM-001',
  'MA-JS-02': 'MA-MUL-006',
  'MA-JS-03': 'MA-MUL-009',
  'MA-JS-04': 'MA-MUL-007',
  'MA-YY-01': 'MA-APP-001',
  'MA-YY-02': 'MA-REL-002',
  'MA-YY-03': 'MA-REL-006',
  'MA-YY-04': 'MA-APP-001',
  'MA-JH-01': 'MA-GEO-006',
  'MA-JH-02': 'MA-GEO-001',
  'MA-JH-03': 'MA-GEO-007',
  'MA-CL-01': 'MA-MEA-003',
  'MA-CL-02': 'MA-MEA-005',
  'MA-CL-03': 'MA-MEA-007',
}
let n = 0
for (const [old, now] of Object.entries(map)) {
  // 跳过 §3.3 映射表：它必须保留旧码，供历史草稿对照
  const [beforeTable, afterTable] = text.split('### 3.3 旧码 → 稳定 ID 映射（仅用于历史草稿对照）')
  if (afterTable === undefined) throw new Error('找不到 §3.3 映射表')
  const re = new RegExp(old.replace(/[-]/g, '\\-'), 'g')
  const replaced = beforeTable.replace(re, () => { n++; return now })
  text = replaced + '### 3.3 旧码 → 稳定 ID 映射（仅用于历史草稿对照）' + afterTable
}
// 语2 的"给加点字选择正确读音"应归拼音认读，而非生字认读总纲
text = text.replace('| 语2 | 基础 | CN-WRD-001 |', '| 语2 | 基础 | CN-FOU-001 |')

fs.writeFileSync(file, text)
console.log(`完成：替换 ${n} 处旧 ID；§3 已重建为稳定 ID 口径。`)
