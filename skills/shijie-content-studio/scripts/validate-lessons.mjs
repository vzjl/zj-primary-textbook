#!/usr/bin/env node
/**
 * 拾阶源码工程 · 跨学科数据与兼容性静态校验脚本（零第三方依赖）
 * 用法：node scripts/validate-lessons.mjs [--root <项目目录>]
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const rootIdx = args.indexOf('--root')
const root = path.resolve(rootIdx >= 0 && args[rootIdx + 1] ? args[rootIdx + 1] : process.cwd())

const errors = []
const warnings = []

function read(rel) {
  const p = path.join(root, rel)
  if (!fs.existsSync(p)) {
    errors.push(`缺少核心文件：${rel}`)
    return ''
  }
  return fs.readFileSync(p, 'utf8')
}

// 1. 检查 offline.mjs 的 </body> 替换顺序（防止开源仓白屏 Bug）
const offlineCode = read('offline.mjs')
if (offlineCode) {
  const bodyIdx = offlineCode.indexOf(".replace('</body>'")
  const scriptIdx = offlineCode.indexOf('.replace(/<script')
  if (bodyIdx >= 0 && scriptIdx >= 0 && bodyIdx > scriptIdx) {
    errors.push('offline.mjs 中 `.replace(\'</body>\', ...)` 位于注入 `<script>` 之后，公开克隆无 dist/ 时会导致 SyntaxError 白屏！请先调换顺序。')
  }
}

// 2. 检查 Foundation.tsx 是否已解除 3 选项硬编码与 Recall 强依赖
const foundationCode = read('src/Foundation.tsx')
if (foundationCode) {
  if (foundationCode.includes('const a=[0,1,2]')) {
    errors.push('src/Foundation.tsx 仍硬编码了 3 选项数组 `[0,1,2]`，文科 4 选项或 2 选项将异常或崩溃！')
  }
  if (!foundationCode.includes('hasRecall')) {
    warnings.push('src/Foundation.tsx 未检测到 `hasRecall` 保护，若新知识点未写进 recallData.ts，答对自测后可能触发崩溃。')
  }
}

// 3. 检查 ui.tsx 单 $ 防护
const uiCode = read('src/ui.tsx')
if (uiCode && !uiCode.includes('parts.length % 2 === 0')) {
  warnings.push('src/ui.tsx 的 Text 组件尚未加入奇数 `$` 纯文本回退保护，文科出现单个 `$` 时可能乱码。')
}

// 4. 解析 src/foundations.ts 里的所有 Lesson 对象
const foundationsCode = read('src/foundations.ts')
const catalog = fs.existsSync(path.join(root,'src/catalogData.ts')) ? 'src/catalogData.ts' : 'src/Trial.tsx'
const trialCode = read(catalog)
const visualCode = read('src/BasicVisual.tsx')
const recallPath = path.join(root,'src/recall')
const recallCode = fs.existsSync(recallPath)
  ? fs.readdirSync(recallPath).filter(name => name.endsWith('.ts')).map(name => read('src/recall/' + name)).join('\n')
  : read('src/recallData.ts')

let lessons = {}
if (foundationsCode) {
  if (fs.existsSync(path.join(root,'src/foundations/types.ts'))) {
    try {
      ;({ foundations: lessons } = await import(pathToFileURL(path.join(root,'src/foundations.ts'))))
    } catch {
      errors.push('不能加载拆分后的基础课程数据，请检查 foundations.ts 和各难度文件的导入。')
    }
  } else {
  const start = foundationsCode.indexOf('export const foundations')
  const eqIdx = foundationsCode.indexOf('={', start)
  if (start < 0 || eqIdx < 0) {
    errors.push('无法在 src/foundations.ts 中找到 `export const foundations` 定义。')
  } else {
    const objLiteral = foundationsCode.slice(eqIdx + 1).trim()
    try {
      lessons = new Function(`return (${objLiteral})`)()
    } catch (e) {
      errors.push(`解析 src/foundations.ts 数据对象失败：${e.message}`)
    }
  }
  }
}

// 解析 Trial.tsx 的 groups 注册白名单
const groupIds = new Set()
let groupStageCount = 0
if (trialCode) {
  const gMatch = trialCode.match(/const groups\s*=\s*(\[[\s\S]*?\])\s*satisfies/)
  if (gMatch) {
    try {
      const groups = new Function(`return (${gMatch[1]})`)()
      groupStageCount = groups.length
      for (const stageList of groups) {
        for (const [, ids] of stageList) {
          for (const id of ids) groupIds.add(id)
        }
      }
    } catch (e) {
      warnings.push(`未能静态解析 src/Trial.tsx 的 groups：${e.message}`)
    }
  }
}

const ids = Object.keys(lessons)
let missingVisual = 0
let missingRecall = 0
let oddDollarCount = 0

for (const id of ids) {
  const L = lessons[id]
  if (typeof L.stage !== 'number' || L.stage < 0 || (groupStageCount > 0 && L.stage >= groupStageCount)) {
    errors.push(`[${id}] stage=${L.stage} 越界（当前 groups 共 ${groupStageCount} 个阶段，合法索引 0~${groupStageCount - 1}）。`)
  }
  for (const field of ['name', 'aim', 'book', 'exam', 'intro', 'why', 'rule', 'ask', 'result', 'test']) {
    if (typeof L[field] !== 'string' || !L[field].trim()) {
      errors.push(`[${id}] 必填文本字段 \`${field}\` 缺失或为空。`)
    } else if (L[field].split('$').length % 2 === 0) {
      oddDollarCount++
      warnings.push(`[${id}].${field} 包含奇数个 \`$\` 符号，请确认是否为货币符号而非未闭合公式。`)
    }
  }
  if (!Array.isArray(L.hints) || L.hints.length < 1) {
    errors.push(`[${id}] hints 必须至少包含 1 条提示。`)
  }
  if (!Array.isArray(L.options) || L.options.length < 2 || L.options.length > 4) {
    errors.push(`[${id}] options 必须是 2～4 个选项，当前为 ${L.options?.length ?? 0} 个。`)
  }
  if (!Array.isArray(L.feedback) || L.feedback.length !== (L.options?.length ?? -1)) {
    errors.push(`[${id}] feedback 数量（${L.feedback?.length ?? 0}）必须与 options 数量（${L.options?.length ?? 0}）一致。`)
  }
  if (typeof L.correct !== 'number' || L.correct < 0 || L.correct >= (L.options?.length ?? 0)) {
    errors.push(`[${id}] correct 下标（${L.correct}）超出 options 范围。`)
  }
  if (groupIds.size > 0 && !groupIds.has(id)) {
    errors.push(`[${id}] 未注册到 ${catalog} 的 groups 中，首页目录将无法显示该知识点！`)
  }
  if (visualCode && !visualCode.includes(`'${id}'`) && !visualCode.includes(`"${id}"`)) {
    missingVisual++
  }
  if (recallCode && !new RegExp(`\\b${id}\\s*:`).test(recallCode)) {
    missingRecall++
  }
}

console.log('=== 拾阶源码 · 跨学科数据校验报告 ===')
console.log(`已扫描基础知识点：${ids.length} 节 | ${catalog} 已注册 ID：${groupIds.size} 个 | 阶段数：${groupStageCount}`)
console.log(`自定义互动图覆盖：${ids.length - missingVisual}/${ids.length} | 数值/年份复习题覆盖：${ids.length - missingRecall}/${ids.length}（文科无数值复习属正常）`)
if (oddDollarCount > 0) console.log(`奇数 $ 提醒：${oddDollarCount} 处（已加 Text 保护则按纯文本安全显示）`)

if (warnings.length) {
  console.log('\n⚠️ 提醒：')
  for (const w of warnings.slice(0, 15)) console.log('  - ' + w)
  if (warnings.length > 15) console.log(`  ... 其余 ${warnings.length - 15} 条提醒略`)
}
if (errors.length) {
  console.log('\n❌ 发现必须修复的错误：')
  for (const e of errors) console.log('  - ' + e)
  process.exit(1)
}
console.log('\n✅ 全部静态结构校验通过（0 错误）！')
