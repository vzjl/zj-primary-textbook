// 内容审计与审核表生成：映射缺口、课时检测 tier、试卷题目映射。
// 任何一致性断言失败都会以非零退出码结束。运行：node audit-content.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, 'src/content/grades/g2-t1')
const diagDir = path.join(root, 'diagnosis')
const designDir = path.join(here, '../design')
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'))
const errors = []
const check = (ok, msg) => { if (!ok) errors.push(msg) }

const catalog = readJson(path.join(diagDir, 'kp-catalog.json')).points
const kpIds = catalog.map((k) => k.kpId)
check(new Set(kpIds).size === kpIds.length, '知识点目录（kp-catalog）存在重复 kpId')
const kpSet = new Set(kpIds)
const kpById = new Map(catalog.map((k) => [k.kpId, k]))
const lessonsKp = readJson(path.join(diagDir, 'lessons-kp.json'))
const mappedList = [...Object.values(lessonsKp.chinese ?? {}).flat(), ...Object.values(lessonsKp.math ?? {}).flat()]
const mapped = new Set(mappedList)
for (const id of mapped) check(kpSet.has(id), `lessons-kp 映射引用了目录外知识点 ${id}`)
for (const [kind, base] of [['chinese', path.join(root, 'chinese')], ['math', path.join(root, 'math')]]) {
  const lessonFiles = new Set(fs.readdirSync(base).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')))
  for (const lessonId of Object.keys(lessonsKp[kind] ?? {})) {
    check(lessonFiles.has(lessonId), `lessons-kp.${kind} 含不存在的课时 ${lessonId}`)
  }
  for (const lessonId of lessonFiles) check(lessonsKp[kind]?.[lessonId] !== undefined, `课时 ${lessonId} 缺少知识点映射`)
}
const v1Map = readJson(path.join(diagDir, 'v1-map.json'))
check(new Set(v1Map.points.map((p) => p.kpId)).size === v1Map.points.length, 'v1-map 存在重复 kpId')
for (const p of v1Map.points) check(kpSet.has(p.kpId), `v1-map 引用了目录外知识点 ${p.kpId}`)

const lines = []
const L = (s = '') => lines.push(s)
const unmapped = catalog.filter((k) => !mapped.has(k.kpId))
L('# V1.7 内容审核报告（自动生成）')
L()
L(`生成时间：${new Date().toISOString()}`)
L()
L('## 1. 知识点映射缺口')
L()
L(`知识点目录 ${catalog.length} 个；映射到当前教材课时 ${mapped.size} 个；未映射 ${unmapped.length} 个。`)
L()
for (const sub of ['chinese', 'math']) {
  const list = unmapped.filter((k) => k.subject === sub)
  L(`### ${sub === 'math' ? '数学' : '语文'}（${list.length} 个未映射）`)
  for (const k of list) {
    const p = v1Map.points.find((x) => x.kpId === k.kpId)
    L(`- ${k.kpId} ${k.name}${p ? ` · 教材 ${p.textbook} · 定位 ${p.track === 'supplement' ? (p.status || '补充') : '同步'}` : ''}`)
  }
  L()
}

// 课时检测题
let quizTotal = 0
const qt = {}
const quizMissingTier = []
for (const sub of ['math', 'chinese']) {
  for (const f of fs.readdirSync(path.join(root, sub)).sort()) {
    if (!f.endsWith('.json')) continue
    const l = readJson(path.join(root, sub, f))
    for (const [i, q] of (l.quiz || []).entries()) {
      quizTotal++
      const t = q.tier || '缺失'
      qt[t] = (qt[t] || 0) + 1
      check(q.tier === 'basic' || q.tier === 'variant' || q.tier === 'transfer', `${l.id} quiz[${i}] tier 非法或缺失：${q.tier}`)
      if (!q.tier) quizMissingTier.push(`${l.id} quiz[${i}]`)
      check(typeof q.kpId === 'string' && kpSet.has(q.kpId), `${l.id} quiz[${i}] 引用目录外知识点 ${q.kpId}`)
      check(typeof q.kpId === 'string' && mapped.has(q.kpId), `${l.id} quiz[${i}] 引用未映射知识点 ${q.kpId}`)
    }
  }
}
L(`## 2. 课时检测题 tier 分布（${quizTotal} 题）`)
L()
L(`总题数 ${quizTotal}；tier 分布：${Object.entries(qt).map(([k, v]) => `${k} ${v}`).join(' / ')}。`)
L('说明：transfer 需由内容审核显式标注，不按题目位置推断；transfer=0 时不把普通变式题当作迁移证据。')
if (quizMissingTier.length) L(`待处理：${quizMissingTier.join('；')}`)
L()

// 试卷与 CSV
const papersDir = path.join(root, 'papers')
const questionIds = []
let paperCount = 0
let withKp = 0
let withTier = 0
let draw = 0
let drawWithGuide = 0
const tracks = {}
const rows = []
const headers = ['paperId', 'paperTitle', 'track', 'questionId', 'type', 'stem', 'kpId', 'relatedKpIds', 'tier', 'assess', 'assessmentMode', 'confidence', 'reviewStatus', 'reviewerNote']
for (const f of fs.readdirSync(papersDir).filter((x) => x.endsWith('.json')).sort()) {
  const p = readJson(path.join(papersDir, f))
  paperCount++
  check(p.track === 'sync' || p.track === 'supplement', `${p.id} 的 track 非法或缺失：${p.track}`)
  tracks[p.track || '未标注'] = (tracks[p.track || '未标注'] || 0) + 1
  for (const [si, s] of (p.sections || []).entries()) {
    for (const [qi, q] of s.questions.entries()) {
      const qid = `${p.id}-s${si + 1}-q${qi + 1}`
      questionIds.push(qid)
      if (q.kpId) {
        withKp++
        check(kpSet.has(q.kpId), `${qid} 引用了目录外知识点 ${q.kpId}`)
      }
      if (q.tier) {
        withTier++
        check(['basic', 'variant', 'transfer'].includes(q.tier), `${qid} tier 非法：${q.tier}`)
      }
      if (q.type === 'draw') {
        draw++
        check(typeof q.guide === 'string' && q.guide.trim().length > 0, `${qid} 动手题缺少 guide 确认依据`)
        check(q.assess === 'parent', `${qid} 动手题 assess 应为 parent，实际为 ${q.assess}`)
        if (q.guide && q.guide.trim()) drawWithGuide++
      }
      rows.push([p.id, p.title, p.track || '', qid, q.type, q.q, '', '', '', q.assess || 'auto', '', '', 'pending', ''])
    }
  }
}
check(new Set(questionIds).size === questionIds.length, '试卷题目 ID 存在重复')
const csvCell = (s) => {
  const v = String(s ?? '')
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}
const csvText = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\r\n') + '\r\n'
const csvIds = rows.map((r) => r[3])
check(csvIds.length === questionIds.length, '审核表行数与原始题目数量不一致')
check(csvIds.every((id, i) => id === questionIds[i]), '审核表题目 ID 与原始题目顺序不一致')
check(new Set(csvIds).size === csvIds.length, '审核表题目 ID 存在重复')

L('## 3. 试卷题目映射覆盖')
L()
L(`试卷 ${paperCount} 张；题目 ${questionIds.length} 道（唯一 ID ${new Set(questionIds).size} 个）；已标 kpId ${withKp}；已标 tier ${withTier}；动手题 ${draw}（含确认依据 guide ${drawWithGuide}）。`)
L('试卷题目尚未绑定 kpId / tier，按 V1.7-04 先进入人工映射审核表，不直接写入掌握度。')
L(`试卷轨道分布：${Object.entries(tracks).map(([k, v]) => `${k} ${v}`).join(' / ')}。`)
L()
L('## 4. V1/D0 卷中未映射知识点引用')
L()
for (const f of ['d0-chinese.json', 'd0-math.json', 'v1-chinese.json', 'v1-math.json']) {
  const j = readJson(path.join(diagDir, f))
  for (const it of j.items || []) check(kpSet.has(it.kpId), `${f} 题目 ${it.id} 引用了目录外知识点 ${it.kpId}`)
  const un = (j.items || []).filter((i) => !mapped.has(i.kpId))
  const ids = [...new Set(un.map((i) => i.kpId))]
  L(`- ${f}：${un.length} 题引用未映射知识点${ids.length ? `（${ids.join('、')}）` : ''}；这些题进入补充轨道，不进入当前教材同步掌握度/复习队列，只在卷面结果与补充轨道保留。`)
}
L()
L('## 5. 自动审计断言')
L()
if (errors.length) {
  L(`发现 ${errors.length} 项问题：`)
  for (const e of errors) L(`- ${e}`)
} else {
  L('全部通过：题目 ID 唯一、审核表与原始题目一一对应、track 合法、动手题 guide/assess 完整、知识点映射无孤儿。')
}
L()
fs.mkdirSync(designDir, { recursive: true })
fs.writeFileSync(path.join(designDir, 'V1.7-内容审核报告.md'), lines.join('\n'), 'utf8')
fs.writeFileSync(path.join(designDir, 'V1.7-试卷题目映射审核表.csv'), csvText, 'utf8')
console.log(`审核报告：design/V1.7-内容审核报告.md；审核表：design/V1.7-试卷题目映射审核表.csv（${questionIds.length} 题）`)
if (errors.length) {
  console.error(`审计失败（${errors.length} 项）：\n- ` + errors.join('\n- '))
  process.exitCode = 1
} else {
  console.log('内容审计断言全部通过 ✓')
}
