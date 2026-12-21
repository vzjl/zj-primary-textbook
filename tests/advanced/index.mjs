import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { knowledge, models, skills, sequence } from '../../src/advanced/data.ts'
const root = process.argv[2]
if (!root) throw Error('资料索引工具需要指定本地资料目录')
const all = fs
  .readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))
// Do not infer a question's source from directory ordering.
const photos = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3],'utf8')) : []
if (!Array.isArray(photos) || new Set(photos).size!==photos.length) throw Error('需要按原题编号排列的照片文件名列表')
const level = ['范围依据', '定义与公式', '教学建议', '考查方式', '分层参考', '诊断线索', '清单与说明']
const use = {
  AH24: '一级题源。第 1–18 题按主考点索引，末题不训练。',
  AH25: '一级题源。第 1–18 题按主考点索引，末题不训练。',
  AH26: '一级题源。第 1–18 题按主考点索引，第 19 题 17 分不训练。',
  S1: 'PDF 25、28 页（印刷 17、20）｜二次不等式、指数幂和指数函数性质。所给 2020 修订版。',
  T1: 'PDF 16–17、57–58、68、82–83、114、123 页｜集合、解集、值域、单调性、幂的乘方、指数函数性质。',
  G1: 'PDF 92 页（印刷 172–173）｜图像、数据与代数对照，先观察再抽象。翻拍双页。',
  E24: 'PDF 2 页第 6 题｜组合单调性与条件交集。只借鉴考查方式。',
  E21: '定向检索解析文字层第 4、9–10 页，未取题。',
  A1: '目录说明明确没有商业教辅正文。不能作题源。',
  S2: '仅编目，课程方案与数学学科标准分列。',

}
function classify(f) {
  const n = f.name,
    y = n.slice(2, 4)
  if (n === '资料清单.md') return ['M1', 6]
  if (n === '说明.md') return ['M2', 6]
  if (n.endsWith('.jpg')) {
    const i = photos.indexOf(n)
    if (i < 0) throw Error('缺少照片编号映射，请指定第三个参数为本机 JSON 文件')
    return ['P0' + (i + 1), 5]
  }
  if (n.startsWith('基础')) return ['A1', 4]
  if (n.includes('评析')) return ['C' + y, 3]
  if (n.startsWith('普通')) return [n.includes('数学') ? 'S1' : 'S2', 0]
  if (n.startsWith('人教')) {
    const id = '一二三'.indexOf(n.split('第')[1][0]) + 1
    return [
      n.includes('教师') ? 'G' + id : n.includes('选择性') ? 'TX' + id : 'T' + id,
      n.includes('教师') ? 2 : 1,
    ]
  }
  if (n.includes('安徽')) return [(n.endsWith('.md') ? 'W' : 'AH') + y, 3]
  return [(n.includes('原卷') ? 'Q' : 'E') + y, 3]
}
const files = all
  .map((f) => {
    const full = path.join(f.parentPath, f.name),
      [id, r] = classify(f)
    const detail =
      use[id] ||
      (r === 5
        ? '逐张目视核查，见练习册分析。'
        : id[0] === 'C'
          ? '按函数关键词检索，转载评析，仅作背景。'
          : id[0] === 'W'
            ? '文字层检索，数学字符有丢失，不能据此定公式。'
            : '仅编目，未取用正文。')
    return {
      id,
      role: level[r],
      rank: r + 1,
      path: path.relative(root, full).replaceAll('\\', '/'),
      sha256: createHash('sha256').update(fs.readFileSync(full)).digest('hex'),
      detail,
    }
  })
  .sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id))
const ids = new Set(files.map((f) => f.id))
if (ids.size !== files.length) throw Error('duplicate source IDs')
for (const k of knowledge) for (const ref of k.sources) if (!ids.has(ref.split(':')[0])) throw Error(ref)
const tasks = [
  ...skills.map((s) => ({ id: s.id, uses: [s.id], type: '诊断和同点补练', origin: '原创' })),
  ...models.map((m, i) => ({
    id: m.id,
    uses: ['SUB.01', 'SUB.02', 'SUB.03'],
    origin: i === 0 ? 'P02:4 规范化题意' : '原创',
    type: m.name,
    steps:
      i < 2
        ? sequence(m).map((q, j) => ({
            id: m.id + '.' + q.id,
            uses: [skills[q.skill].id, j === 0 ? 'SUB.01' : j === 5 ? 'SUB.03' : 'SUB.02'],
          }))
        : undefined,
  })),
]
const primary = ['AH24', 'AH25', 'AH26']
const examPlan = {
  target: 120,
  primary,
  supplementary: files.filter(f => f.path.includes('/03_高考真题及详细解析/')).map(f => f.id),
  exclude: '每份卷的最后一道解答题（按卷识别，含所有小问）',
  topics: {
    AH24: '集合 复数 平面向量 三角恒等变换 旋转体 分段函数单调性 三角图像 函数不等式 正态分布 多项式函数 曲线轨迹 双曲线 切线 概率 解三角形 椭圆 立体几何 导数综合'.split(' '),
    AH25: '复数 集合 双曲线 三角函数 偶性与周期 平面向量 直线与圆 对数比较 立体几何 抛物线 解三角形 切线 等比数列 数学期望 独立性检验 递推数列 立体几何 椭圆'.split(' '),
    AH26: '中位数 平面向量 集合与三角值 切线 抛物线 函数最值 数列 概率与空间点 复数 立体几何 圆 双曲线 三角函数 数列 立体几何 解三角形 概率分布 椭圆'.split(' '),
  },
}
for (const id of primary) {
  if (!ids.has(id) || examPlan.topics[id].length !== 18) throw Error(id)
}
if (!examPlan.supplementary.length) throw Error('缺少第二题源')
const dest = 'docs/advanced/'
fs.mkdirSync(dest,{recursive:true})
fs.writeFileSync(dest + 'resources.json', JSON.stringify({ root, files, knowledge, tasks, examPlan }, null, 2))
const md = [
  '# 资料索引与知识依赖',
  '',
  '## 120 分备考取舍',
  '',
  '选题先看「安徽高考数学真题」中的三套原卷 PDF，再看「03_高考真题及详细解析」的原题、答案和解析。文字转录仅检索用。同卷不同版本不重复计算。教学范围和定义仍按课标、教材核对。',
  '',
  '每套卷最后一道解答题整体跳过，不排入学习、测试或复习。题号随试卷结构调整。其他题先稳住常规计算与大题首问，再根据独立错题补中档题。末题涉及的基础概念如果也在前面出现，仍正常学。',
  '',
  '以 AH26 为例，总分 150，末题 17 分，剩余 133 分要拿 120 分，最多再丢 13 分。前 14 题共 73 分，15–18 题共 60 分。可用 68 + 52 做模拟卷分项检查，不再整块舍弃另一道大题。此为训练预算，不预设 2027 分值分布。',
  '',
  '以下每题只标一个主方向供选题，未逐题编写课程。结构化字段 examPlan.topics 各数组从第 1 题起按题号排列。',
  '',
  '|题号|2024 · AH24|2025 · AH25|2026 · AH26|',
  '|---|---|---|---|',
  ...Array.from({length:18}, (_,i) => '|' + (i+1) + '|' + primary.map(id => examPlan.topics[id][i]).join('|') + '|'),
  '',
  '## 资料范围',
  '',
  '本地资料目录。共 ' +
    files.length +
    ' 个文件，含说明、文字衍生件和照片，不能相加当作独立题源数。仅对专题相关资料定向精读，其余留存指纹和位置。参见 [结构化索引](resources.json) 的路径、SHA-256 和题目映射。页码按 PDF 从 1 起算。',
  '',
  '课程标准限定范围，教材核实定义及性质，教师用书参考教学方法。真题与评析用于分析设问，教辅用于分层，学生痕迹只用于设计复测。清单内关于适用届别的意见不作为已核定政策。',
  '',
  '## 本课知识图谱',
  '',
  '|编号|知识点|依赖|题型|资料编号及位置|',
  '|---|---|---|---|---|',
  ...knowledge.map(
    (k) =>
      '|' +
      [k.id, k.name, k.requires.join('、') || '起点', k.types.join('、'), k.sources.join('、')].join(
        '|',
      ) +
      '|',
  ),
  '',
  '冒号后通常是 PDF 页序，T1:16-17 为教材 1.3 节，E24:6 是题号，P 开头为照片内题号。SUB 为设计的组合方法，不表示教材有同名章节。主例和所有变式依次调用 SUB.01～03，其中迁移题更换底数方向。',
  '',
]
for (const [i, label] of level.entries()) {
  md.push('## ' + label, '', '|编号|本机资料|使用范围|', '|---|---|---|')
  for (const f of files.filter((f) => f.rank === i + 1))
    md.push(
      '|' + f.id + '|[' + path.basename(f.path) + '](' + root + '/' + f.path + ')|' + f.detail + '|',
    )
  md.push('')
}
fs.writeFileSync(dest + '资料索引.md', md.join('\n'))
console.log(files.length, files.map((f) => f.id).join(','))
