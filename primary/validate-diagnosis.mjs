#!/usr/bin/env node
// 诊断内容校验：D0 摸底卷 + 课时知识点映射。用法：node validate-diagnosis.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const GRADES = path.join(here, 'src', 'content', 'grades')
const DESIGN = path.resolve(here, '..', 'design')

const errors = []
const warnings = []
const fail = (f, m) => errors.push(`[${f}] ${m}`)
const warn = (f, m) => warnings.push(`[${f}] ${m}`)

// 1) 两份教学大纲中定义的稳定 ID
const known = { chinese: new Set(), math: new Set() }
for (const [subject, file, re] of [
  ['chinese', '语文二年级教学大纲.md', /CN-[A-Z]{3}-\d{3}/g],
  ['math', '数学二年级教学大纲.md', /MA-[A-Z]{3}-\d{3}/g],
]) {
  const p = path.join(DESIGN, file)
  if (!fs.existsSync(p)) { fail(file, '教学大纲不存在'); continue }
  const text = fs.readFileSync(p, 'utf8')
  // 只取大纲里「知识点总表/总目录」的表格行（以 | ID | 开头）
  for (const line of text.split(/\r?\n/)) {
    if (!/^\|\s*(?:\*\*)?(CN|MA)-[A-Z]{3}-\d{3}/.test(line)) continue
    const m = line.match(re)
    if (m) for (const id of m) known[subject].add(id)
  }
}

const DIAG = {
  chinese: { file: 'd0-chinese.json', count: 19, written: 18 },
  math: { file: 'd0-math.json', count: 18, written: 18 },
}
const ID_RE = /^(CN|MA)-[A-Z]{3}-\d{3}$/
const TIERS = ['basic', 'variant', 'transfer']
const TYPES = ['fill', 'choice', 'open', 'judge']
const summary = {}

for (const g of fs.readdirSync(GRADES)) {
  const dir = path.join(GRADES, g, 'diagnosis')
  if (!fs.existsSync(dir)) continue
  const index = JSON.parse(fs.readFileSync(path.join(GRADES, 'index.json'), 'utf8'))
  const gradeIds = new Set((index.grades || []).map((x) => x.id))
  if (!gradeIds.has(g)) fail('grades', `${g} 未在 index.json 登记`)
  const lessonIds = {}
  for (const s of ['chinese', 'math']) {
    lessonIds[s] = new Set(
      fs.existsSync(path.join(GRADES, g, s))
        ? fs.readdirSync(path.join(GRADES, g, s)).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''))
        : [],
    )
  }

  for (const [subject, cfg] of Object.entries(DIAG)) {
    const file = path.join(dir, cfg.file)
    if (!fs.existsSync(file)) { warn(cfg.file, '缺失'); continue }
    let d
    try { d = JSON.parse(fs.readFileSync(file, 'utf8')) } catch (e) { fail(cfg.file, 'JSON 解析失败：' + e.message); continue }
    if (d.subject !== subject) fail(cfg.file, `subject 应为 ${subject}`)
    if (d.gradeId !== g) fail(cfg.file, `gradeId 应为 ${g}`)
    if (!Array.isArray(d.items)) { fail(cfg.file, '缺少 items'); continue }
    if (d.items.length !== cfg.count) fail(cfg.file, `题目数 ${d.items.length}，应为 ${cfg.count}`)
    const ids = new Set()
    const tiers = { basic: 0, variant: 0, transfer: 0 }
    const passageIds = new Set((d.passages || []).map((p) => p.id))
    let written = 0
    d.items.forEach((it, i) => {
      const p = `items[${i}](${it.id || '?'})`
      if (!it.id || ids.has(it.id)) fail(cfg.file, `${p} id 缺失或重复`)
      ids.add(it.id)
      if (!it.no) fail(cfg.file, `${p} 缺 no`)
      if (!TIERS.includes(it.tier)) fail(cfg.file, `${p} tier 非法：${it.tier}`)
      else tiers[it.tier]++
      if (!ID_RE.test(it.kpId || '')) fail(cfg.file, `${p} kpId 格式非法：${it.kpId}`)
      else if (!known[subject].has(it.kpId)) fail(cfg.file, `${p} kpId 不在教学大纲中：${it.kpId}`)
      if (!Array.isArray(it.errorTags) || it.errorTags.length === 0) fail(cfg.file, `${p} 缺 errorTags`)
      if (!Number.isInteger(it.estSec) || it.estSec <= 0) fail(cfg.file, `${p} estSec 无效`)
      if (!it.stem) fail(cfg.file, `${p} 缺 stem`)
      if (it.passage && !passageIds.has(it.passage)) fail(cfg.file, `${p} passage 不存在：${it.passage}`)
      if (!TYPES.includes(it.type)) fail(cfg.file, `${p} type 非法：${it.type}`)
      if (it.type === 'fill') {
        if (!Array.isArray(it.answers) || it.answers.length === 0) fail(cfg.file, `${p} answers 缺失`)
        else it.answers.forEach((a, k) => {
          if (!Array.isArray(a) || a.length === 0) fail(cfg.file, `${p} answers[${k}] 为空`)
          if (it.choices && Array.isArray(a) && a.some((x) => !it.choices.includes(x)))
            fail(cfg.file, `${p} answers[${k}] 不在 choices 中`)
        })
        if (it.choices && (!Array.isArray(it.choices) || it.choices.length < 2)) fail(cfg.file, `${p} choices 无效`)
      } else if (it.type === 'choice') {
        if (!Array.isArray(it.options) || it.options.length < 2) fail(cfg.file, `${p} options 至少 2 个`)
        else if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.options.length) fail(cfg.file, `${p} answer 越界`)
      } else if (it.type === 'open') {
        if (!it.answer) fail(cfg.file, `${p} open 题缺 answer（参考答案）`)
        if (!it.rubric) fail(cfg.file, `${p} open 题缺 rubric（评分要点）`)
      }
      if (!it.explain && it.type !== 'open') fail(cfg.file, `${p} 缺 explain`)
      if (!it.oral) written++
      if (/https?:\/\//i.test(JSON.stringify(it))) fail(cfg.file, `${p} 含网络链接`)
    })
    if (written !== cfg.written) warn(cfg.file, `笔试/操作题 ${written} 道（口语/其余 ${d.items.length - written} 道）`)
    summary[subject] = { count: d.items.length, tiers }
  }

  // 1.5) 知识点目录（kp-catalog.json）与两份大纲一致
  const catFile = path.join(dir, 'kp-catalog.json')
  if (!fs.existsSync(catFile)) warn('kp-catalog.json', '缺失')
  else {
    let cat
    try { cat = JSON.parse(fs.readFileSync(catFile, 'utf8')) } catch (e) { fail('kp-catalog.json', 'JSON 解析失败：' + e.message); cat = null }
    if (cat) {
      if (cat.gradeId !== g) fail('kp-catalog.json', `gradeId 应为 ${g}`)
      const pts = Array.isArray(cat.points) ? cat.points : []
      const seen = new Set()
      for (const p of pts) {
        if (!ID_RE.test(p.kpId || '')) fail('kp-catalog.json', `kpId 非法：${p.kpId}`)
        if (seen.has(p.kpId)) fail('kp-catalog.json', `kpId 重复：${p.kpId}`)
        seen.add(p.kpId)
        if (p.subject !== 'chinese' && p.subject !== 'math') fail('kp-catalog.json', `${p.kpId} subject 非法`)
        if (p.subject === 'chinese' && !known.chinese.has(p.kpId)) fail('kp-catalog.json', `${p.kpId} 不在语文大纲`)
        if (p.subject === 'math' && !known.math.has(p.kpId)) fail('kp-catalog.json', `${p.kpId} 不在数学大纲`)
        if (!p.name) fail('kp-catalog.json', `${p.kpId} 缺 name`)
      }
      for (const k of known.chinese) if (!seen.has(k)) fail('kp-catalog.json', `语文大纲知识点缺失：${k}`)
      for (const k of known.math) if (!seen.has(k)) fail('kp-catalog.json', `数学大纲知识点缺失：${k}`)
      summary.catalog = { chinese: pts.filter((p) => p.subject === 'chinese').length, math: pts.filter((p) => p.subject === 'math').length }
    }
  }

  // 2) 课时 → 知识点映射
  const mapFile = path.join(dir, 'lessons-kp.json')
  if (!fs.existsSync(mapFile)) { warn('lessons-kp.json', '缺失'); continue }
  let map
  try { map = JSON.parse(fs.readFileSync(mapFile, 'utf8')) } catch (e) { fail('lessons-kp.json', 'JSON 解析失败：' + e.message); continue }
  for (const s of ['chinese', 'math']) {
    const m = map[s] || {}
    for (const [lid, kps] of Object.entries(m)) {
      if (!lessonIds[s].has(lid)) fail('lessons-kp.json', `${s} 映射了不存在的课时：${lid}`)
      if (!Array.isArray(kps) || kps.length === 0) fail('lessons-kp.json', `${lid} 知识点列表为空`)
      for (const k of kps) if (!known[s].has(k)) fail('lessons-kp.json', `${lid} 的知识点不在大纲中：${k}`)
      // 每道课时检测题必须有明确知识点，且落在本课时的知识点映射里（不再按取余猜测）
      const lessonFile = path.join(GRADES, g, s, `${lid}.json`)
      if (fs.existsSync(lessonFile)) {
        try {
          const lesson = JSON.parse(fs.readFileSync(lessonFile, 'utf8'))
          if (!Array.isArray(lesson.quiz) || lesson.quiz.length === 0) fail('quiz-kp', `${lid} 没有检测题`)
          else {
            lesson.quiz.forEach((q, qi) => {
              const kp = q.kpId || ''
              if (!kp) fail('quiz-kp', `${lid} quiz[${qi}] 缺少 kpId`)
              else if (!known[s].has(kp)) fail('quiz-kp', `${lid} quiz[${qi}] 的 kpId 不在大纲中：${kp}`)
              else if (!Array.isArray(kps) || !kps.includes(kp)) fail('quiz-kp', `${lid} quiz[${qi}] 的 kpId ${kp} 不在本课时知识点映射中`)
            })
          }
        } catch (e) {
          fail('quiz-kp', `${lid} 读取失败：${e.message}`)
        }
      }
    }
    for (const lid of lessonIds[s]) if (!m[lid]) warn('lessons-kp.json', `${s} 课时 ${lid} 未映射知识点`)
  }
}

console.log('=== 诊断内容校验 ===')
for (const [s, v] of Object.entries(summary)) {
  if (s === 'catalog') { console.log(`知识点目录：语文 ${v.chinese} 个 / 数学 ${v.math} 个`); continue }
  console.log(`${s}: ${v.count} 题（基础 ${v.tiers.basic} / 变式 ${v.tiers.variant} / 迁移 ${v.tiers.transfer}）`)
}
if (warnings.length) { console.log(`\n警告 ${warnings.length} 条：`); warnings.forEach((w) => console.log('  ⚠ ' + w)) }
if (errors.length) { console.log(`\n错误 ${errors.length} 条：`); errors.forEach((e) => console.log('  ✗ ' + e)); console.log('\n结果：未通过 ✗'); process.exit(1) }
console.log('\n结果：通过 ✓（0 错误）')
