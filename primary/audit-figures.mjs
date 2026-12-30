// 禁止“按题干关键词自动套示意图”：所有图必须由题目数据显式提供。
// 当前题库没有任何题目带图，因此题干/选项也不得引用不存在的图。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SRC = path.join(HERE, 'src')
const CONTENT = path.join(SRC, 'content', 'grades', 'g2-t1')
const errors = []

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name)
    if (fs.statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

// 1. 源码层：不得存在自动配图组件或调用
if (fs.existsSync(path.join(SRC, 'visuals.tsx'))) errors.push('src/visuals.tsx 仍存在（自动配图组件）')
for (const p of walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f))) {
  const rel = path.relative(HERE, p)
  const text = fs.readFileSync(p, 'utf8')
  if (/from ['"]\.\/visuals['"]/.test(text)) errors.push(`${rel}: 仍引用 ./visuals`)
  if (/<Figure\b|<LessonScene\b/.test(text)) errors.push(`${rel}: 仍渲染自动示意图组件`)
}

// 2. 内容层：题干/选项/提示不得引用“看图/如图/下图”等不存在的图
const FIG_REF = /看图|如图|下图|上图|左图|右图|图中|见图|图示/
let checked = 0
const qtexts = []
function collect(file, obj) {
  const push = (field, text, where) => {
    if (typeof text !== 'string') return
    checked++
    if (FIG_REF.test(text)) errors.push(`${file}: ${where}.${field} 引用了未提供的图：${text.slice(0, 60)}`)
  }
  for (const q of obj.questions || []) {
    push('q', q.q, q.id || q.no || 'paper-q')
    for (const [i, o] of (q.options || []).entries()) push(`options[${i}]`, o, q.id || q.no || 'paper-q')
  }
  for (const it of obj.items || []) {
    const where = it.id || it.no || 'item'
    push('stem', it.stem, where)
    for (const [i, o] of (it.options || []).entries()) push(`options[${i}]`, o, where)
  }
  for (const it of obj.quiz || []) push('q', it.q, 'quiz')
}
for (const p of walk(CONTENT).filter((f) => f.endsWith('.json'))) {
  let obj
  try { obj = JSON.parse(fs.readFileSync(p, 'utf8')) } catch { continue }
  collect(path.relative(CONTENT, p), obj)
}

if (!checked) errors.push('未扫描到任何题目，脚本失效')
if (errors.length) {
  console.error(`图片/图示一致性审计失败（${errors.length} 项）：`)
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log(`图片/图示一致性审计通过：已检查 ${checked} 个题干/选项；无自动配图组件，无引用缺失图。`)
