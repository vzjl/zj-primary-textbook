#!/usr/bin/env node
// 内容校验：检查 src/content/grades/<年级学期>/{math,chinese,papers}/*.json 是否合法、字段完整、互动题可玩。
// 用法：node validate-content.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const CONTENT_DIR = path.join(here, 'src', 'content')
const GRADES_DIR = path.join(CONTENT_DIR, 'grades')

const EXPECT = {
  math: { count: 26 },
  chinese: { count: 35 },
}

const PAPER_TYPES = ['fill', 'judge', 'choice', 'sort', 'draw']

const errors = []
const warnings = []
const seenIds = new Set()
const seenOrder = { math: new Map(), chinese: new Map() }

const HANDS_TYPES = ['sort', 'array', 'groups', 'match', 'order', 'pick', 'measure', 'calc']
const EXPLAIN_KINDS = ['why', 'how', 'note', 'poem', 'table', 'method']

function fail(subject, file, msg) {
  errors.push(`[${subject}] ${file}: ${msg}`)
}
function warn(subject, file, msg) {
  warnings.push(`[${subject}] ${file}: ${msg}`)
}
function isStr(v) {
  return typeof v === 'string' && v.trim().length > 0
}
function isInt(v, min, max) {
  return Number.isInteger(v) && v >= min && v <= max
}

function checkExplain(subject, file, lesson) {
  if (!Array.isArray(lesson.explain) || lesson.explain.length < 2)
    return fail(subject, file, 'explain 至少 2 块')
  if (lesson.explain.length > 8) warn(subject, file, `explain 有 ${lesson.explain.length} 块，可能过长`)
  lesson.explain.forEach((b, i) => {
    const p = `explain[${i}]`
    if (!b || typeof b !== 'object') return fail(subject, file, `${p} 需为对象`)
    if (!isStr(b.title)) fail(subject, file, `${p}.title 必填`)
    if (b.kind !== undefined && !EXPLAIN_KINDS.includes(b.kind))
      fail(subject, file, `${p}.kind 非法：${b.kind}`)
    if (b.kind === 'table') {
      if (!b.table || !Array.isArray(b.table.head) || !Array.isArray(b.table.rows))
        return fail(subject, file, `${p} 是 table 但缺少 table.head/rows`)
      if (b.table.head.length < 2) fail(subject, file, `${p}.table.head 至少 2 列`)
      b.table.rows.forEach((r, j) => {
        if (!Array.isArray(r) || r.length !== b.table.head.length)
          fail(subject, file, `${p}.table.rows[${j}] 列数与 head 不一致`)
      })
    } else if (!isStr(b.text)) {
      fail(subject, file, `${p}.text 必填（非 table 块）`)
    }
  })
}

function checkQuiz(subject, file, lesson) {
  if (!Array.isArray(lesson.quiz) || lesson.quiz.length < 1) return fail(subject, file, 'quiz 至少 1 题')
  lesson.quiz.forEach((q, i) => {
    const p = `quiz[${i}]`
    if (!isStr(q.q)) fail(subject, file, `${p}.q 必填`)
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 4)
      return fail(subject, file, `${p}.options 需 2–4 个`)
    q.options.forEach((o, j) => {
      if (!isStr(o)) fail(subject, file, `${p}.options[${j}] 为空`)
    })
    if (!isInt(q.answer, 0, q.options.length - 1)) fail(subject, file, `${p}.answer 越界`)
    if (!isStr(q.explain)) fail(subject, file, `${p}.explain 必填`)
    if (q.hint !== undefined && !isStr(q.hint)) fail(subject, file, `${p}.hint 若存在须非空字符串`)
    if (!isStr(q.kpId)) fail(subject, file, `${p}.kpId 必填（题目对应的知识点）`)
    if (q.tier !== undefined && !['basic', 'variant', 'transfer'].includes(q.tier))
      fail(subject, file, `${p}.tier 若存在须为 basic / variant / transfer`)
  })
}

function checkHands(subject, file, lesson) {
  const h = lesson.hands
  if (!h || !HANDS_TYPES.includes(h.type)) return fail(subject, file, `hands.type 非法：${h && h.type}`)
  if (!isStr(h.prompt)) fail(subject, file, 'hands.prompt 必填')
  switch (h.type) {
    case 'sort': {
      if (!Array.isArray(h.bins) || h.bins.length < 2) fail(subject, file, 'sort.bins 至少 2 个')
      if (!Array.isArray(h.items) || h.items.length < 4) fail(subject, file, 'sort.items 至少 4 个')
      const ids = new Set((h.bins || []).map((b) => b.id))
      if (ids.size !== (h.bins || []).length) fail(subject, file, 'sort.bins[].id 需互不相同')
      ;(h.items || []).forEach((it, i) => {
        if (!isStr(it.label)) fail(subject, file, `sort.items[${i}].label 必填`)
        if (!ids.has(it.bin)) fail(subject, file, `sort.items[${i}].bin=${it.bin} 不在 bins 中`)
      })
      ;(h.bins || []).forEach((b, i) => {
        if (!isStr(b.label)) fail(subject, file, `sort.bins[${i}].label 必填`)
      })
      break
    }
    case 'array': {
      if (!h.challenge || !isInt(h.challenge.rows, 1, 12) || !isInt(h.challenge.cols, 1, 12))
        fail(subject, file, 'array.challenge.rows/cols 需 1–12 整数')
      break
    }
    case 'groups': {
      if (!isInt(h.total, 4, 100)) fail(subject, file, 'groups.total 需 4–100')
      if (!isInt(h.n, 2, 10)) fail(subject, file, 'groups.n 需 2–10')
      if (Number.isInteger(h.total) && Number.isInteger(h.n) && h.total % h.n !== 0)
        fail(subject, file, `groups: total=${h.total} 不能被 n=${h.n} 整除`)
      break
    }
    case 'match': {
      if (!Array.isArray(h.pairs) || h.pairs.length < 2) fail(subject, file, 'match.pairs 至少 2 对')
      ;(h.pairs || []).forEach((p, i) => {
        if (!Array.isArray(p) || p.length !== 2 || !isStr(p[0]) || !isStr(p[1]))
          fail(subject, file, `match.pairs[${i}] 需 [左, 右]`)
      })
      break
    }
    case 'order': {
      if (!Array.isArray(h.items) || h.items.length < 2) fail(subject, file, 'order.items 至少 2 项')
      ;(h.items || []).forEach((t, i) => {
        if (!isStr(t)) fail(subject, file, `order.items[${i}] 必填`)
      })
      break
    }
    case 'pick': {
      if (!Array.isArray(h.questions) || h.questions.length < 2) fail(subject, file, 'pick.questions 至少 2 题')
      ;(h.questions || []).forEach((q, i) => {
        if (!isStr(q.q)) fail(subject, file, `pick.questions[${i}].q 必填`)
        if (!Array.isArray(q.options) || q.options.length < 2) fail(subject, file, `pick.questions[${i}].options 至少 2 个`)
        if (!isInt(q.answer, 0, (q.options || []).length - 1)) fail(subject, file, `pick.questions[${i}].answer 越界`)
      })
      break
    }
    case 'measure': {
      if (!isInt(h.length, 1, 1000)) fail(subject, file, 'measure.length 需 1–1000')
      if (h.start !== undefined && !isInt(h.start, 0, 100)) fail(subject, file, 'measure.start 需 0–100')
      if (!['cm', 'm'].includes(h.unit)) fail(subject, file, 'measure.unit 需 cm 或 m')
      break
    }
    case 'calc': {
      if (!Array.isArray(h.questions) || h.questions.length < 2) fail(subject, file, 'calc.questions 至少 2 题')
      ;(h.questions || []).forEach((q, i) => {
        if (!isStr(q.q)) fail(subject, file, `calc.questions[${i}].q 必填`)
        if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) fail(subject, file, `calc.questions[${i}].answer 需为数字`)
      })
      break
    }
  }
}

function validateLesson(subject, file, data) {
  if (!data || typeof data !== 'object') return fail(subject, file, '根节点需为对象')
  if (data.subject !== subject) fail(subject, file, `subject=${data.subject} 与目录不符`)
  if (!isStr(data.id)) fail(subject, file, 'id 必填')
  else if (seenIds.has(data.id)) fail(subject, file, `id 重复：${data.id}`)
  else seenIds.add(data.id)
  if (!isInt(data.order, 1, 999)) fail(subject, file, 'order 需 1–999')
  else seenOrder[subject].set(data.order, data.id)
  if (!isInt(data.unitNo, 1, 99)) fail(subject, file, 'unitNo 需 1–99')
  if (!isStr(data.unit)) fail(subject, file, 'unit 必填')
  if (!isStr(data.no)) fail(subject, file, 'no 必填')
  if (!isStr(data.title)) fail(subject, file, 'title 必填')
  if (data.page !== undefined && !isInt(data.page, 1, 300)) fail(subject, file, 'page 需 1–300')
  if (!isStr(data.intro)) fail(subject, file, 'intro 必填')
  if (!Array.isArray(data.story) || data.story.length < 1) fail(subject, file, 'story 至少 1 段')
  data.story.forEach((s, i) => { if (!isStr(s)) fail(subject, file, `story[${i}] 必填`) })
  checkExplain(subject, file, data)
  checkHands(subject, file, data)
  checkQuiz(subject, file, data)
  if (data.tip !== undefined && !isStr(data.tip)) fail(subject, file, 'tip 若存在须非空字符串')
  const blob = JSON.stringify(data)
  if (/https?:\/\//i.test(blob)) warn(subject, file, '内容出现 http(s) 链接，需确认不依赖网络')
  if (/<[a-z][^>]*>/i.test(blob)) warn(subject, file, '内容出现类似 HTML 标签的文本')
}

function validatePaper(file, data) {
  const P = (msg) => fail('paper', file, msg)
  if (!data || typeof data !== 'object') return P('根节点需为对象')
  if (!['math', 'chinese'].includes(data.subject)) P('subject 非法')
  if (!isStr(data.id)) P('id 必填')
  if (!isInt(data.order, 1, 999)) P('order 需 1–999')
  if (!isStr(data.title)) P('title 必填')
  if (!isStr(data.intro)) P('intro 必填')
  if (data.track !== undefined && !['sync', 'supplement'].includes(data.track)) P('track 若存在须为 sync / supplement')
  if (data.textbookNote !== undefined && !isStr(data.textbookNote)) P('textbookNote 若存在须非空字符串')
  if (!Array.isArray(data.sections) || data.sections.length < 1) return P('sections 至少 1 个')
  let total = 0
  data.sections.forEach((sec, si) => {
    if (!isStr(sec.title)) P(`sections[${si}].title 必填`)
    if (!Array.isArray(sec.questions) || sec.questions.length < 1) return P(`sections[${si}].questions 至少 1 题`)
    sec.questions.forEach((q, qi) => {
      const p = `sections[${si}].questions[${qi}]`
      if (!PAPER_TYPES.includes(q.type)) P(`${p}.type 非法：${q.type}`)
      if (!isStr(q.q)) P(`${p}.q 必填`)
      if (typeof q.score !== 'number' || !Number.isFinite(q.score) || q.score <= 0) P(`${p}.score 需正数`)
      else total += q.score
      if (!isStr(q.explain)) P(`${p}.explain 必填`)
      if (q.label !== undefined && !isStr(q.label)) P(`${p}.label 若存在须非空字符串`)
      if (q.hint !== undefined && !isStr(q.hint)) P(`${p}.hint 若存在须非空字符串`)
      if (q.kpId !== undefined && !isStr(q.kpId)) P(`${p}.kpId 若存在须非空字符串`)
      if (q.tier !== undefined && !['basic', 'variant', 'transfer'].includes(q.tier)) P(`${p}.tier 若存在须为 basic / variant / transfer`)
      if (q.assess !== undefined && !['auto', 'parent'].includes(q.assess)) P(`${p}.assess 若存在须为 auto / parent`)
      switch (q.type) {
        case 'fill': {
          if (!Array.isArray(q.answers) || q.answers.length < 1) P(`${p}.answers 至少 1 空`)
          ;(q.answers || []).forEach((opts, i) => {
            if (!Array.isArray(opts) || opts.length < 1 || opts.some((o) => !isStr(o))) P(`${p}.answers[${i}] 需非空字符串数组`)
          })
          if (q.choices !== undefined && (!Array.isArray(q.choices) || q.choices.some((c) => !isStr(c)))) P(`${p}.choices 需字符串数组`)
          break
        }
        case 'judge':
          if (typeof q.answer !== 'boolean') P(`${p}.answer 需 true/false`)
          break
        case 'choice':
          if (!Array.isArray(q.options) || q.options.length < 2) P(`${p}.options 至少 2 个`)
          if (!isInt(q.answer, 0, (q.options || []).length - 1)) P(`${p}.answer 越界`)
          break
        case 'sort':
          if (!Array.isArray(q.items) || q.items.length < 2) P(`${p}.items 至少 2 个`)
          if (!Array.isArray(q.answer) || q.answer.length !== (q.items || []).length) P(`${p}.answer 长度须与 items 一致`)
          break
        case 'draw':
          if (q.guide !== undefined && !isStr(q.guide)) P(`${p}.guide 若存在须非空字符串`)
          if (q.assess !== undefined && q.assess !== 'parent') P(`${p}.assess 动手题须为 parent（家长确认）`)
          break
      }
    })
  })
  if (!Number.isInteger(total) || total < 1 || total > 1000) P(`卷面总分异常：${total}`)
  const blob = JSON.stringify(data)
  if (/https?:\/\//i.test(blob)) warn('paper', file, '内容出现 http(s) 链接，需确认不依赖网络')
  if (/<[a-z][^>]*>/i.test(blob)) warn('paper', file, '内容出现类似 HTML 标签的文本')
}

// 读取年级目录登记
let index
try {
  index = JSON.parse(fs.readFileSync(path.join(GRADES_DIR, 'index.json'), 'utf8'))
} catch (e) {
  console.error('无法读取 grades/index.json：' + e.message)
  process.exit(1)
}
if (!Array.isArray(index.grades) || index.grades.length === 0) {
  console.error('grades/index.json 没有登记任何年级')
  process.exit(1)
}

const summary = {}
for (const subject of Object.keys(EXPECT)) {
  summary[subject] = { files: 0, lessons: 0 }
}
summary.papers = { files: 0 }
for (const g of index.grades) {
  const gdir = path.join(GRADES_DIR, g.id)
  if (!fs.existsSync(gdir)) {
    fail('grades', g.id, '目录不存在：' + gdir)
    continue
  }
  for (const subject of Object.keys(EXPECT)) {
    const dir = path.join(gdir, subject)
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []
    summary[subject].files += files.length
    if (files.length === 0) warn(subject, g.id, '目录下还没有任何 .json 内容文件')
    for (const f of files) {
      const full = path.join(dir, f)
      let data
      try {
        data = JSON.parse(fs.readFileSync(full, 'utf8'))
      } catch (e) {
        fail(subject, f, `JSON 解析失败：${e.message}`)
        continue
      }
      validateLesson(subject, full, data)
      summary[subject].lessons++
    }
    const orders = [...seenOrder[subject].keys()].sort((a, b) => a - b)
    if (orders.length && orders[0] !== 1) warn(subject, subject, `order 不是从 1 开始：最小=${orders[0]}`)
    for (let i = 1; i < orders.length; i++) {
      if (orders[i] !== orders[i - 1] + 1) {
        warn(subject, subject, `order 不连续：${orders[i - 1]} → ${orders[i]}`)
        break
      }
    }
  }
  const pdir = path.join(gdir, 'papers')
  if (fs.existsSync(pdir)) {
    const pf = fs.readdirSync(pdir).filter((f) => f.endsWith('.json')).sort()
    summary.papers.files += pf.length
    for (const f of pf) {
      const full = path.join(pdir, f)
      let data
      try {
        data = JSON.parse(fs.readFileSync(full, 'utf8'))
      } catch (e) {
        fail('paper', f, `JSON 解析失败：${e.message}`)
        continue
      }
      validatePaper(full, data)
    }
  }
}

for (const [subject, exp] of Object.entries(EXPECT)) {
  const n = summary[subject].files
  if (n !== exp.count) {
    warnings.push(`[${subject}] 目标 ${exp.count} 节，当前 ${n} 节（未完成时属正常）`)
  }
}

console.log('=== 内容校验结果 ===')
console.log(`数学 ${summary.math.files} 节 | 语文 ${summary.chinese.files} 节 | 试卷 ${summary.papers.files} 张 · ${index.grades.length} 个年级学期`)
if (warnings.length) {
  console.log(`\n警告 ${warnings.length} 条：`)
  warnings.slice(0, 80).forEach((w) => console.log('  ⚠ ' + w))
  if (warnings.length > 80) console.log(`  …还有 ${warnings.length - 80} 条`)
}
if (errors.length) {
  console.log(`\n错误 ${errors.length} 条：`)
  errors.slice(0, 100).forEach((e) => console.log('  ✗ ' + e))
  if (errors.length > 100) console.log(`  …还有 ${errors.length - 100} 条`)
  console.log('\n结果：未通过 ✗')
  process.exit(1)
}
console.log('\n结果：通过 ✓（0 错误）')
