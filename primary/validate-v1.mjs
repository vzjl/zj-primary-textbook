// V1.0 内容校验：初诊卷（语文/数学）、知识点地图、六周手册同步。运行：node validate-v1.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DIAG = path.join(HERE, 'src/content/grades/g2-t1/diagnosis')
const ROOT = path.join(HERE, '..')
const errors = []
const err = (msg) => errors.push(msg)

const TAGS = new Set(['CONCEPT_GAP', 'METHOD_GAP', 'READ_MISS', 'CALC_COPY', 'EXPRESS_WEAK', 'TRANSFER_BLOCK', 'MEMORY_FADE', 'HABIT_SPEED'])
const ERROR_CODES = new Set(['K', 'U', 'S', 'M', 'R', 'E', 'C', 'T'])
const ABILITIES = new Set(['认识', '理解', '运用', '迁移'])
const read = (f) => JSON.parse(fs.readFileSync(path.join(DIAG, f), 'utf8'))

const catalog = read('kp-catalog.json').points
const map = read('v1-map.json')
const mapPoints = map.points || []
const catalogIds = new Set(catalog.map((p) => p.kpId))
const mapById = new Map()
for (const p of mapPoints) {
  if (!catalogIds.has(p.kpId)) err(`v1-map: 知识点不在 kp-catalog 中：${p.kpId}`)
  if (mapById.has(p.kpId)) err(`v1-map: kpId 重复：${p.kpId}`)
  mapById.set(p.kpId, p)
}
for (const id of catalogIds) if (!mapById.has(id)) err(`v1-map: 缺少知识点：${id}`)
if (mapById.size !== 115) err(`v1-map: 应为 115 个知识点，实际 ${mapById.size}`)

for (const p of mapPoints) {
  for (const key of ['subject', 'name', 'domain', 'textbook', 'ability', 'importance', 'commonError', 'remedy']) {
    if (p[key] === undefined || p[key] === '') err(`v1-map: ${p.kpId} 缺少字段 ${key}`)
  }
  if (!['chinese', 'math'].includes(p.subject)) err(`v1-map: ${p.kpId} 学科非法`)
  if (!ABILITIES.has(p.ability)) err(`v1-map: ${p.kpId} 能力等级非法：${p.ability}`)
  if (p.subject === 'chinese' && (!Number.isInteger(p.levelNow) || p.levelNow < 0 || p.levelNow > 4)) err(`v1-map: ${p.kpId} 语文 levelNow 应为 0–4`)
  if (p.levelNow !== undefined && (!Number.isInteger(p.levelNow) || p.levelNow < 0 || p.levelNow > 4)) err(`v1-map: ${p.kpId} levelNow 非法`)
  if (!Array.isArray(p.prerequisites)) err(`v1-map: ${p.kpId} prerequisites 应为数组`)
  for (const pre of p.prerequisites || []) {
    if (!mapById.has(pre)) err(`v1-map: ${p.kpId} 前置知识点不存在：${pre}`)
    if (pre === p.kpId) err(`v1-map: ${p.kpId} 前置依赖自身`)
  }
  if (!['二上', '二下', '前置（一上）'].includes(p.textbook)) err(`v1-map: ${p.kpId} textbook 非法：${p.textbook}`)
  if (p.track !== undefined && !['sync', 'supplement'].includes(p.track)) err(`v1-map: ${p.kpId} track 非法：${p.track}`)
}

// 前置依赖图必须是有向无环图：发现环直接报错，避免知识地图出现互相依赖。
{
  const state = new Map() // 0=未访问 1=访问中 2=已完成
  const stack = []
  const reported = new Set()
  const visit = (id) => {
    state.set(id, 1)
    stack.push(id)
    for (const pre of mapById.get(id)?.prerequisites || []) {
      if (!mapById.has(pre)) continue
      if (state.get(pre) === 1) {
        const cycle = [...stack.slice(stack.indexOf(pre)), pre].join(' → ')
        if (!reported.has(cycle)) {
          reported.add(cycle)
          err(`v1-map: 前置依赖成环：${cycle}`)
        }
      } else if (!state.get(pre)) visit(pre)
    }
    stack.pop()
    state.set(id, 2)
  }
  for (const p of mapPoints) if (!state.get(p.kpId)) visit(p.kpId)
}

const EXPECT = {
  chinese: { id: 'v1-chinese', modules: { A: 15, B: 15, C: 15, D: 15, E: 30, F: 10 }, counts: { A: 5, B: 3, C: 6, D: 5, E: 10, F: 2 }, items: 31 },
  math: { id: 'v1-math', modules: { A: 15, B: 20, C: 20, D: 30, E: 15 }, counts: { A: 5, B: 6, C: 6, D: 6, E: 5 }, items: 28 },
}
for (const [subject, spec] of Object.entries(EXPECT)) {
  const paper = read(`v1-${subject}.json`)
  const where = `v1-${subject}`
  if (paper.id !== spec.id) err(`${where}: id 应为 ${spec.id}`)
  if (paper.subject !== subject) err(`${where}: subject 字段应为 ${subject}`)
  const moduleIds = paper.modules.map((m) => m.id)
  if (moduleIds.join(',') !== Object.keys(spec.modules).join(',')) err(`${where}: 模块编号应为 ${Object.keys(spec.modules).join(',')}`)
  let modSum = 0
  for (const m of paper.modules) {
    if (m.points !== spec.modules[m.id]) err(`${where}: 模块 ${m.id} 分值应为 ${spec.modules[m.id]}，实际 ${m.points}`)
    modSum += m.points
  }
  if (modSum !== 100) err(`${where}: 模块总分应为 100，实际 ${modSum}`)
  if (paper.items.length !== spec.items) err(`${where}: 题量应为 ${spec.items}，实际 ${paper.items.length}`)

  const passages = new Set((paper.passages || []).map((p) => p.id))
  const passById = new Map((paper.passages || []).map((p) => [p.id, p]))
  for (const p of paper.passages || []) {
    if (!p.id || !p.title || typeof p.text !== 'string' || p.text.length < 60) err(`${where}: 短文 ${p.id} 内容不完整`)
    if (p.text.length > 220) err(`${where}: 短文 ${p.id} 超过 220 字（${p.text.length}）`)
  }

  const ids = new Set()
  const nos = new Set()
  const perModule = {}
  let itemSum = 0
  for (const it of paper.items) {
    const w = `${where}/${it.id || '?'}`
    if (!it.id || ids.has(it.id)) err(`${w}: id 缺失或重复`)
    ids.add(it.id)
    if (!it.no || nos.has(it.no)) err(`${w}: 编号缺失或重复`)
    nos.add(it.no)
    if (!(it.module in spec.modules)) err(`${w}: 未知模块 ${it.module}`)
    perModule[it.module] = (perModule[it.module] || 0) + 1
    if (!['fill', 'choice', 'open'].includes(it.type)) err(`${w}: 题型非法 ${it.type}`)
    const kp = mapById.get(it.kpId)
    if (!kp) err(`${w}: 知识点不存在 ${it.kpId}`)
    else if (kp.subject !== subject) err(`${w}: 知识点学科不匹配 ${it.kpId}`)
    if (it.errorCode && !ERROR_CODES.has(it.errorCode)) err(`${w}: 错误代码非法 ${it.errorCode}`)
    if (!Array.isArray(it.errorTags) || !it.errorTags.length) err(`${w}: 缺少 errorTags`)
    else for (const t of it.errorTags) if (!TAGS.has(t)) err(`${w}: 未知错误标签 ${t}`)
    if (!(it.points > 0)) err(`${w}: 分值必须 > 0`)
    if (!(it.estSec > 0)) err(`${w}: 预计用时必须 > 0`)
    if (!it.stem || it.stem.length < 4) err(`${w}: 题干过短`)
    if (!it.remedy || !it.commonError) err(`${w}: 缺少常见错误或补救建议`)
    if (it.passage && !passages.has(it.passage)) err(`${w}: 短文不存在 ${it.passage}`)
    if (it.type === 'fill') {
      if (!Array.isArray(it.answers) || !it.answers.length) err(`${w}: fill 缺少 answers`)
      else for (const alts of it.answers) if (!Array.isArray(alts) || !alts.length || alts.some((a) => typeof a !== 'string' || !a.trim())) err(`${w}: answers 存在空项`)
    } else if (it.type === 'choice') {
      if (!Array.isArray(it.options) || it.options.length < 2) err(`${w}: choice 选项不足`)
      if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= (it.options || []).length) err(`${w}: choice answer 越界`)
    } else {
      if (!Array.isArray(it.levels) || it.levels.length < 2) err(`${w}: open 缺少评分等级`)
      else {
        let last = Infinity
        let maxPts = 0
        for (const lv of it.levels) {
          if (typeof lv.label !== 'string' || !lv.label) err(`${w}: 评分等级缺少 label`)
          if (typeof lv.points !== 'number' || lv.points < 0 || lv.points > it.points) err(`${w}: 评分等级分值越界`)
          if (lv.points > last) err(`${w}: 评分等级应按分值从高到低排列`)
          last = lv.points
          maxPts = Math.max(maxPts, lv.points)
        }
        if (maxPts !== it.points) err(`${w}: 最高评分等级应等于题目分值 ${it.points}，实际 ${maxPts}`)
      }
      if (!it.rubric) err(`${w}: 开放题缺少评分要点 rubric`)
    }
    itemSum += it.points
  }
  if (itemSum !== 100) err(`${where}: 题目总分应为 100，实际 ${itemSum}`)
  for (const [mid, expectItems] of Object.entries(spec.counts)) {
    const n = perModule[mid] || 0
    if (n !== expectItems) err(`${where}: 模块 ${mid} 题量应为 ${expectItems}，实际 ${n}`)
  }
  for (const o of paper.observations || []) {
    if (!o.id || !o.label) err(`${where}: 观察项缺少 id/label`)
    if (!Array.isArray(o.levels) || o.levels.length < 2) err(`${where}: 观察项 ${o.id} 需要分级描述`)
  }
  if (subject === 'chinese') {
    if ((paper.observations || []).length !== 5) err(`${where}: 朗读与口头表达观察应为 5 项`)
    const ev = paper.items.filter((i) => i.evidence)
    if (ev.length < 2) err(`${where}: 阅读题需带「答案来自文中哪句话」证据提示`)
    for (const it of paper.items.filter((i) => i.passage)) {
      if (passById.get(it.passage) && it.stem.length < 4) err(`${where}/${it.id}: 题干过短`)
    }
  }
}

// 六周手册：设计稿与随包内容一致，且包含六周与三类交付
const designDir = path.join(ROOT, 'design', 'v1')
for (const f of ['01-初始诊断测试卷-V1.0.md', '02-知识点地图-V1.0.md', '03-六周家庭教学执行手册-V1.0.md']) {
  if (!fs.existsSync(path.join(designDir, f))) err(`design/v1 缺少 ${f}`)
}
const manual = fs.readFileSync(path.join(DIAG, 'v1-manual.md'), 'utf8')
const manualDesign = fs.readFileSync(path.join(designDir, '03-六周家庭教学执行手册-V1.0.md'), 'utf8')
if (manual !== manualDesign) err('v1-manual.md 与 design/v1/03 不一致，请重新同步')
for (const needle of ['第 1 周', '第 2 周', '第 3 周', '第 4 周', '第 5 周', '第 6 周', '错字档案', '每周复测', '第二轮']) {
  if (!manual.includes(needle)) err(`六周手册缺少内容：${needle}`)
}

console.log('=== V1.0 内容校验 ===')
console.log(`知识点地图：${mapPoints.length} 点 | 语文卷 31 题 100 分 | 数学卷 28 题 100 分 | 六周手册 ${manual.split('\n').length} 行`)
if (errors.length) {
  console.log(`结果：失败 ✗（${errors.length} 处）`)
  for (const e of errors.slice(0, 40)) console.log('  - ' + e)
  process.exit(1)
}
console.log('结果：通过 ✓（0 错误）')
