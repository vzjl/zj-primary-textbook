#!/usr/bin/env node
/**
 * 拾阶内容工坊 · 零依赖课程包 JSON 校验器（v1.0 文理全兼容版）
 * 用法: node validate-pack.mjs <path/to/pack.json>
 *
 * 兼容规则：
 * - 支持 6 种交互组件：functionPlot / numberLine / ratioBar / timeline / stageCards / iframeRef
 * - 支持动态 2~4 个自测选项（及可选的逐项 feedback 长度校验）
 * - 容忍文科正文中的单个 "$" 符号（如 "$500亿"），仅发提示而不拦截报错
 * - 文科（subjectType: "humanities"）自动放宽变式数与 SymPy mathCheck 要求
 */
import fs from 'node:fs'
import path from 'node:path'

const filePath = process.argv[2]
if (!filePath) {
  console.error('用法: node validate-pack.mjs <path/to/pack.json>')
  process.exit(1)
}

const absPath = path.resolve(filePath)
if (!fs.existsSync(absPath)) {
  console.error(`❌ 文件不存在: ${absPath}`)
  process.exit(1)
}

let pack
try {
  pack = JSON.parse(fs.readFileSync(absPath, 'utf8').replace(/^\uFEFF/, ''))
} catch (err) {
  console.error(`❌ JSON 解析失败: ${err.message}`)
  process.exit(1)
}

const errors = []
const warnings = []

const req = (obj, key, ctx) => {
  if (obj == null || obj[key] === undefined || obj[key] === null || obj[key] === '') {
    errors.push(`${ctx}: 缺少必填字段 "${key}"`)
    return false
  }
  return true
}

const subjectType = pack?.meta?.subjectType || 'general'
const isHumanities = subjectType === 'humanities'

const checkDollarUsage = (text, ctx) => {
  if (typeof text !== 'string') return
  const stripped = text.replace(/\\\$/g, '')
  const count = (stripped.match(/\$/g) || []).length
  if (count % 2 !== 0) {
    // 容忍单 $（如历史/政治/地理中的 $500亿），提醒渲染器使用单 $ 纯文本兜底
    warnings.push(`${ctx}: 检测到奇数个 "$"（如货币符号），渲染器须启用单 $ 纯文本兜底（text.split('$').length % 2 === 0）以免 KaTeX 吞字`)
  }
}

const checkNoLongUnbrokenFormula = (text, ctx) => {
  if (typeof text !== 'string') return
  const stripped = text.replace(/\\\$/g, '')
  if ((stripped.match(/\$/g) || []).length % 2 !== 0) return
  const matches = stripped.match(/\$[^$]+\$/g) || []
  for (const m of matches) {
    if (m.length > 68) {
      warnings.push(`${ctx}: 单段行内公式较长 (${m.length} 字符)，320px 窄屏可能溢出，建议拆段: ${m.slice(0, 40)}...`)
    }
  }
}

// 1. 顶层检查
if (pack.schemaVersion !== '1.0') {
  errors.push(`root: schemaVersion 必须为 "1.0"，当前为 ${JSON.stringify(pack.schemaVersion)}`)
}

if (req(pack, 'meta', 'root')) {
  for (const k of ['id', 'title', 'subtitle', 'stage', 'subject', 'version']) {
    req(pack.meta, k, 'meta')
  }
  if (pack.meta.id && !/^[a-z0-9-]+$/.test(pack.meta.id)) {
    errors.push(`meta.id: 仅支持小写字母、数字和短横线，当前 "${pack.meta.id}"`)
  }
  if (pack.meta.subjectType && !['stem', 'humanities', 'general'].includes(pack.meta.subjectType)) {
    errors.push(`meta.subjectType: 须为 stem / humanities / general 之一`)
  }
}

// 2. 助教检查
const companionIds = new Set()
if (!Array.isArray(pack.companions) || pack.companions.length === 0) {
  errors.push('companions: 至少需要 1 位伴学助教')
} else {
  pack.companions.forEach((c, i) => {
    const ctx = `companions[${i}]`
    for (const k of ['id', 'name', 'personality', 'accentColor', 'badgeText']) req(c, k, ctx)
    if (c.id) {
      if (companionIds.has(c.id)) errors.push(`${ctx}: 重复的 companionId "${c.id}"`)
      companionIds.add(c.id)
    }
    if (c.accentColor && !/^#[0-9a-fA-F]{6}$/.test(c.accentColor)) {
      errors.push(`${ctx}: accentColor 必须是 6 位十六进制颜色，当前 "${c.accentColor}"`)
    }
  })
}

// 3. 分数/难度阶梯检查
const bandIds = new Set()
const allowedThemes = new Set(['mint', 'sky', 'peach', 'lavender', 'amber'])
if (!Array.isArray(pack.bands) || pack.bands.length === 0) {
  errors.push('bands: 至少需要 1 个分数/难度阶梯')
} else {
  pack.bands.forEach((b, i) => {
    const ctx = `bands[${i}]`
    for (const k of ['id', 'label', 'scoreRange', 'summary', 'colorTheme']) req(b, k, ctx)
    if (b.id) {
      if (bandIds.has(b.id)) errors.push(`${ctx}: 重复的 bandId "${b.id}"`)
      bandIds.add(b.id)
    }
    if (b.colorTheme && !allowedThemes.has(b.colorTheme)) {
      errors.push(`${ctx}: colorTheme 须为 ${[...allowedThemes].join('/')} 之一`)
    }
  })
}

// 4. 课程检查
const lessonIds = new Set()
const allowedWidgets = new Set(['functionPlot', 'numberLine', 'ratioBar', 'timeline', 'stageCards', 'iframeRef'])
let totalVariants = 0
let mathCheckedVariants = 0

if (!Array.isArray(pack.lessons) || pack.lessons.length === 0) {
  errors.push('lessons: 至少需要 1 节课程')
} else {
  pack.lessons.forEach((l, i) => {
    const ctx = `lessons[${i}](${l?.id || '?'})`
    for (const k of ['id', 'bandId', 'title', 'tagline', 'keywords', 'companionId', 'intro', 'why', 'interactive', 'examWalkthrough', 'quiz']) {
      req(l, k, ctx)
    }
    if (l.id) {
      if (lessonIds.has(l.id)) errors.push(`${ctx}: 重复的 lessonId "${l.id}"`)
      lessonIds.add(l.id)
    }
    if (l.bandId && !bandIds.has(l.bandId)) errors.push(`${ctx}: 未知 bandId "${l.bandId}"`)
    if (l.companionId && !companionIds.has(l.companionId)) errors.push(`${ctx}: 未知 companionId "${l.companionId}"`)
    if (!Array.isArray(l.keywords) || l.keywords.length < 2) {
      errors.push(`${ctx}: keywords 至少包含 2 个检索关键词`)
    }

    checkDollarUsage(l.tagline, `${ctx}.tagline`)
    checkDollarUsage(l.intro, `${ctx}.intro`)

    if (l.why) {
      req(l.why, 'heading', `${ctx}.why`)
      req(l.why, 'text', `${ctx}.why`)
      checkDollarUsage(l.why.text, `${ctx}.why.text`)
      checkNoLongUnbrokenFormula(l.why.text, `${ctx}.why.text`)
    }

    if (l.interactive) {
      const itype = l.interactive.type
      if (!allowedWidgets.has(itype)) {
        errors.push(`${ctx}.interactive.type: 须为 ${[...allowedWidgets].join('/')} 之一`)
      }
      req(l.interactive, 'title', `${ctx}.interactive`)
      req(l.interactive, 'prompt', `${ctx}.interactive`)
      req(l.interactive, 'takeaway', `${ctx}.interactive`)
      const cfg = l.interactive.config || {}
      if (itype === 'functionPlot') {
        if (!Array.isArray(cfg.curves) || cfg.curves.length === 0) {
          errors.push(`${ctx}.interactive.config: functionPlot 必须提供 curves 数组`)
        }
        if (!Array.isArray(cfg.sliders) || cfg.sliders.length === 0) {
          warnings.push(`${ctx}.interactive.config: functionPlot 建议至少提供 1 个可拖动滑块`)
        }
      } else if (itype === 'timeline') {
        if (!Array.isArray(cfg.items) || cfg.items.length < 2) {
          errors.push(`${ctx}.interactive.config: timeline 必须提供至少 2 个时间节点 (items)`)
        } else {
          cfg.items.forEach((it, idx) => {
            for (const k of ['time', 'title', 'summary']) req(it, k, `${ctx}.interactive.config.items[${idx}]`)
          })
        }
      } else if (itype === 'stageCards') {
        if (!Array.isArray(cfg.cards) || cfg.cards.length < 2) {
          errors.push(`${ctx}.interactive.config: stageCards 必须提供至少 2 张切换卡片 (cards)`)
        } else {
          cfg.cards.forEach((cd, idx) => {
            for (const k of ['label', 'heading']) req(cd, k, `${ctx}.interactive.config.cards[${idx}]`)
            if (!Array.isArray(cd.points) || cd.points.length === 0) {
              errors.push(`${ctx}.interactive.config.cards[${idx}]: 缺少 points 要点数组`)
            }
          })
        }
      } else if (itype === 'iframeRef') {
        req(cfg, 'src', `${ctx}.interactive.config`)
        req(cfg, 'attribution', `${ctx}.interactive.config(复用开源模块必须标明许可署名)`)
      }
    }

    if (l.examWalkthrough) {
      const ew = l.examWalkthrough
      for (const k of ['source', 'difficulty', 'stem', 'steps', 'summary']) req(ew, k, `${ctx}.examWalkthrough`)
      checkDollarUsage(ew.stem, `${ctx}.examWalkthrough.stem`)
      checkNoLongUnbrokenFormula(ew.stem, `${ctx}.examWalkthrough.stem`)
      checkDollarUsage(ew.summary, `${ctx}.examWalkthrough.summary`)
      if (!Array.isArray(ew.steps) || ew.steps.length < 2) {
        errors.push(`${ctx}.examWalkthrough.steps: 至少拆成 2 个可视化步骤`)
      } else {
        ew.steps.forEach((s, si) => {
          req(s, 'title', `${ctx}.examWalkthrough.steps[${si}]`)
          req(s, 'content', `${ctx}.examWalkthrough.steps[${si}]`)
          checkDollarUsage(s.content, `${ctx}.examWalkthrough.steps[${si}].content`)
          checkNoLongUnbrokenFormula(s.content, `${ctx}.examWalkthrough.steps[${si}].content`)
        })
      }
    }

    if (l.quiz) {
      req(l.quiz, 'instruction', `${ctx}.quiz`)
      const vars = l.quiz.variants
      if (!Array.isArray(vars) || vars.length < 1) {
        errors.push(`${ctx}.quiz.variants: 每课至少需要 1 道自测题`)
      } else {
        if (!isHumanities && vars.length < 3) {
          warnings.push(`${ctx}.quiz.variants: 理科课程建议每课至少 3~5 组换数变式防背答案（当前 ${vars.length} 组）`)
        }
        const seenPrompts = new Set()
        vars.forEach((v, vi) => {
          totalVariants++
          const vctx = `${ctx}.quiz.variants[${vi}]`
          for (const k of ['id', 'prompt', 'options', 'hint', 'explanation']) req(v, k, vctx)
          if (seenPrompts.has(v.prompt)) errors.push(`${vctx}: 题干与同课其他变式重复`)
          seenPrompts.add(v.prompt)
          checkDollarUsage(v.prompt, `${vctx}.prompt`)
          checkDollarUsage(v.hint, `${vctx}.hint`)
          checkDollarUsage(v.explanation, `${vctx}.explanation`)
          if (!Array.isArray(v.options) || v.options.length < 2 || v.options.length > 4) {
            errors.push(`${vctx}.options: 动态支持 2~4 个选项，当前 ${v.options?.length ?? 0} 个`)
          } else {
            const uniqueOpts = new Set(v.options)
            if (uniqueOpts.size !== v.options.length) {
              errors.push(`${vctx}.options: 存在完全相同的重复选项`)
            }
            if (!Number.isInteger(v.answerIndex) || v.answerIndex < 0 || v.answerIndex >= v.options.length) {
              errors.push(`${vctx}.answerIndex: 越界 (${v.answerIndex})`)
            }
            if (v.feedback !== undefined) {
              if (!Array.isArray(v.feedback) || v.feedback.length !== v.options.length) {
                errors.push(`${vctx}.feedback: 若提供逐项反馈，长度 (${v.feedback?.length ?? 0}) 必须与 options (${v.options.length}) 一致`)
              }
            }
          }
          if (v.mathCheck && Array.isArray(v.mathCheck.checks) && v.mathCheck.checks.length > 0) {
            mathCheckedVariants++
          }
        })
      }
    }

    if (l.recall !== undefined) {
      for (const k of ['mode', 'prompt', 'answer', 'explanation']) req(l.recall, k, `${ctx}.recall`)
      if (l.recall.mode && !['numeric', 'keyword'].includes(l.recall.mode)) {
        errors.push(`${ctx}.recall.mode: 须为 numeric 或 keyword`)
      }
    }
  })

  // 前置课程引用检查
  pack.lessons.forEach((l) => {
    for (const pid of l.prereqIds || []) {
      if (!lessonIds.has(pid)) errors.push(`lesson(${l.id}).prereqIds: 未知前置课程 "${pid}"`)
      if (pid === l.id) errors.push(`lesson(${l.id}).prereqIds: 不能将自身设为前置课程`)
    }
  })
}

// 5. 路线检查
if (!Array.isArray(pack.routes) || pack.routes.length === 0) {
  errors.push('routes: 至少需要 1 条按目标选课短路线')
} else {
  const routeIds = new Set()
  pack.routes.forEach((r, i) => {
    const ctx = `routes[${i}]`
    for (const k of ['id', 'title', 'bandId', 'goal', 'lessonIds']) req(r, k, ctx)
    if (r.id) {
      if (routeIds.has(r.id)) errors.push(`${ctx}: 重复的 routeId "${r.id}"`)
      routeIds.add(r.id)
    }
    if (r.bandId && !bandIds.has(r.bandId)) errors.push(`${ctx}: 未知 bandId "${r.bandId}"`)
    if (!Array.isArray(r.lessonIds) || r.lessonIds.length === 0) {
      errors.push(`${ctx}: lessonIds 不能为空`)
    } else {
      for (const lid of r.lessonIds) {
        if (!lessonIds.has(lid)) errors.push(`${ctx}: 引用了不存在的 lessonId "${lid}"`)
      }
    }
  })
}

console.log(`📦 课程包: ${pack.meta?.title || '(未命名)'} (${pack.meta?.stage || '?'} · ${pack.meta?.subject || '?'} · 类型: ${subjectType})`)
console.log(`📊 统计: ${pack.bands?.length || 0} 个阶梯 | ${pack.routes?.length || 0} 条路线 | ${pack.lessons?.length || 0} 节课程 | ${totalVariants} 道自测题（${mathCheckedVariants} 道含 SymPy 验算项）`)

if (warnings.length > 0) {
  console.log(`\n⚠️  提示与优化建议 (${warnings.length}):`)
  warnings.forEach((w) => console.log(`  - ${w}`))
}

if (errors.length > 0) {
  console.error(`\n❌ 校验未通过，发现 ${errors.length} 处错误:`)
  errors.forEach((e) => console.error(`  - ${e}`))
  process.exit(1)
}

console.log('\n✅ JSON 结构、跨学科组件、2~4 选项规则与引用完整性校验全部通过！')
