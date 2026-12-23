// 生成 V1.0 交付文档：01 初始诊断测试卷、02 完整知识点地图。
// 运行：node design/v1-src/build-docs.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const PRIMARY = path.join(ROOT, 'primary')
const DIAG = path.join(PRIMARY, 'src/content/grades/g2-t1/diagnosis')
const OUT = path.join(ROOT, 'design/v1')
fs.mkdirSync(OUT, { recursive: true })

const cn = JSON.parse(fs.readFileSync(path.join(DIAG, 'v1-chinese.json'), 'utf8'))
const ma = JSON.parse(fs.readFileSync(path.join(DIAG, 'v1-math.json'), 'utf8'))
const map = JSON.parse(fs.readFileSync(path.join(DIAG, 'v1-map.json'), 'utf8'))
const lessonFile = (subj, id) => JSON.parse(fs.readFileSync(path.join(PRIMARY, `src/content/grades/g2-t1/${id.startsWith('p-') ? 'papers' : subj}/${id}.json`), 'utf8'))

const kp = new Map(map.points.map((p) => [p.kpId, p]))
const lesson = new Map()
for (const p of map.points) {
  for (const c of p.chapters) {
    if (!lesson.has(c.id)) {
      const l = lessonFile(p.subject, c.id)
      lesson.set(c.id, { ...l, subject: p.subject })
    }
  }
}

function esc(s) {
  return String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ')
}

// ========== 01 诊断卷 ==========
const ERROR_TABLE = [
  ['K', '知识缺失', '不认识、没学过、完全不知道怎么下手', '「这个字/这个词你见过吗？在哪里见过？」', '回到教材或讲解，重新建立概念，再配 3 道同类题。'],
  ['U', '理解错误', '会背规则但理解反了（如「多 5 个」用减法、把「读作」写成数字）', '「为什么这样做？画图说说谁多谁少。」', '换图示或实物讲清关系；追问「谁和谁比」，再练变式。'],
  ['S', '技能不熟', '方法知道但算得慢、错、不稳定', '「再做一遍，这次能对吗？」', '少量多次练习，每天 5–10 分钟；记录正确率变化。'],
  ['M', '方法错误', '选错方法、步骤顺序错、不画图直接列式', '「你先想到什么？还有别的办法吗？」', '示范正确步骤（如五步分析法），让孩子复述步骤。'],
  ['R', '审题错误', '漏看条件、看错数字、答非所问', '「题目里还有哪个条件没用？问的是什么？」', '读题两遍、圈关键词；做完回头核对问题。'],
  ['E', '表达困难', '心里明白但说不清、写不完整', '「你能用一句话说给妈妈听吗？」', '给句式支架（谁 + 做什么 + 结果），先说后写。'],
  ['C', '偶发失误', '同一知识点其他题都对，只错这一题', '「刚才是不是急了？再独立做一遍。」', '不贴标签；隔天用同类题验证，连续两次对则不处理。'],
  ['T', '迁移困难', '原题会做、换个问法或情境就不会', '「这道题和刚才那道哪里不一样？」', '做变式对比练习（正向/反向、换情境），说清相同点。'],
]
const SCORE_TABLE = [
  ['90–100', '熟练', '保留间隔复习，适当安排迁移题（变式、开放题）'],
  ['80–89', '基本掌握', '针对薄弱点练变式，每周复测一次'],
  ['60–79', '部分掌握', '针对性讲解 + 专项训练，每天 10–15 分钟'],
  ['40–59', '掌握不足', '回到基础概念重新教学，用实物、画图、小棒'],
  ['0–39', '尚未建立', '检查前置知识，从更早的内容分步教，不急着刷题'],
]
const RECORD_COLS = ['题号', '所属知识点', '首次答案', '是否独立完成', '完成时间', '错误表现', '口头解释', '提示后表现', '诊断结论']

function itemAnswer(it) {
  if (it.type === 'fill') {
    return (it.answers || []).map((alts) => alts.join(' / ')).join('；')
  }
  if (it.type === 'choice') {
    return `${'ABCD'[it.answer]}. ${it.options[it.answer]}`
  }
  if (it.levels) {
    return `参考答案：${it.answerText}\n  - 评分细则：` + it.levels.map((l) => `${l.label}（${l.points} 分）`).join('；')
  }
  return it.answerText || it.answer || ''
}

function renderPaper(paper) {
  const lines = []
  lines.push(`## ${paper.subject === 'chinese' ? '一' : '二'}、${paper.subject === 'chinese' ? '语文卷' : '数学卷'}（${paper.title}，建议 ${paper.estMin} 分钟，满分 100 分）`, '')
  lines.push(`> ${paper.intro}`, '')
  lines.push('| 模块 | 内容 | 分值 |', '| --- | --- | --- |')
  for (const m of paper.modules) lines.push(`| ${m.id} ${esc(m.name)} | ${esc(m.desc)} | ${m.points} |`)
  lines.push(`| 合计 |  | ${paper.modules.reduce((s, m) => s + m.points, 0)} |`, '')
  if (paper.passages?.length) {
    lines.push('### 阅读材料', '')
    for (const p of paper.passages) lines.push(`**${p.title}**（${p.id}）`, '', ...p.text.split(/\r?\n/).map((l) => `> ${l}`), '')
  }
  if (paper.observations?.length) {
    lines.push('### 朗读与口头表达观察（不计纸面分）', '')
    for (const o of paper.observations) {
      lines.push(`**${o.label}**　提示：${o.hint}`, '', '| 等级 | 表现 |', '| --- | --- |')
      o.levels.forEach((lv, i) => lines.push(`| ${i + 1} | ${esc(lv)} |`))
      lines.push('')
    }
  }
  const mods = paper.modules.map((m) => m.id)
  for (const mid of mods) {
    const items = paper.items.filter((it) => it.module === mid)
    const m = paper.modules.find((x) => x.id === mid)
    lines.push(`### 模块 ${mid}　${m.name}（${m.points} 分）`, '')
    for (const it of items) {
      const k = kp.get(it.kpId)
      const flags = [it.bLayer ? '经典版补齐内容，教材版本未确认前只作了解' : '', it.oral ? '口头作答' : '', it.evidence ? '需指出依据句' : ''].filter(Boolean)
      lines.push(`#### ${it.no}（${it.points} 分 · 知识点 ${it.kpId} ${k?.name ?? ''} · 约 ${it.estSec} 秒${flags.length ? ' · ' + flags.join('；') : ''}）`, '')
      if (it.passage) lines.push(`（阅读材料 ${it.passage}）`, '')
      lines.push(it.stem, '')
      if (it.type === 'fill') {
        lines.push(`- 答案：${esc(itemAnswer(it))}`)
        if (it.choices) lines.push(`- 可选项：${it.choices.map((c) => c.join(' / ')).join('；')}`)
      } else if (it.type === 'choice') {
        lines.push('- 选项：' + it.options.map((o, i) => `${'ABCD'[i]}. ${o}`).join('　'))
        lines.push(`- 答案：${esc(itemAnswer(it))}`)
      } else {
        lines.push(`- ${esc(itemAnswer(it)).replace(/\n  - /g, '\n- ')}`)
      }
      if (it.rubric) lines.push(`- 评分细则：${esc(it.rubric)}`)
      if (it.commonError) lines.push(`- 常见错误：${esc(it.commonError)}`)
      if (it.remedy) lines.push(`- 讲评与补救：${esc(it.remedy)}`)
      if (it.explain) lines.push(`- 讲解：${esc(it.explain)}`)
      if (it.probe) lines.push(`- 答错追问：${esc(it.probe)}`)
      lines.push('')
    }
  }
  return lines
}

const doc1 = []
doc1.push('# 二年级上册语文、数学初始诊断测试卷 V1.0', '')
doc1.push('> 适用：小学二年级上册第一轮学情诊断（家庭使用）。数学卷与系统内 2025 新版人教二上编排的 26 节课程对应，其中 7 题标「经典版补齐」，用于了解孩子对经典版二上内容的接触情况。', '')
doc1.push('## 使用说明（家长先读）', '')
doc1.push('- **目的**：不是考试排名，是给孩子的语文、数学学习拍一张「起点照片」，用于安排接下来六周的教学与复测。')
doc1.push('- **方式**：可一次性完成，也可分 2–3 次（建议语文 50 分钟、数学 45 分钟，中间休息）。低年级一次坐不住很正常，分次不扣分。')
doc1.push('- **原则**：**诊断时不要急着纠正**。孩子答错时只记录，最多给一次提示；提示后答对和独立答对要分开记。')
doc1.push('- **四方式记录**：独立完成 / 口头解释 / 提示后完成 / 延迟复测（隔 1–3 天再做同类题）。')
doc1.push('- **先看知识点，再看总分**：单一题答错不能直接判「没掌握」，隔天加 1–2 道同类验证题再下结论。最终以知识点为单位诊断。')
doc1.push('- **配图与画图**：数学应用题请孩子先画图（圆圈、线段、小棒）再列式，图画在草稿纸上即可；口头解释请记录下来。')
doc1.push('')
doc1.push('### 每题记录项', '')
doc1.push('| 记录项 | 说明 |', '| --- | --- |')
doc1.push('| 题目编号 | 如 A1、B2、D3 |')
doc1.push('| 所属知识点 | 题后标注的编号与名称 |')
doc1.push('| 首次答案 | 孩子第一次说/写的答案（照实写，不帮他改） |')
doc1.push('| 是否独立完成 | 独立完成 / 提示后完成 / 未能完成 |')
doc1.push('| 完成时间 | 从读题到作答结束，按秒或分钟记录 |')
doc1.push('| 错误表现 | 具体错在哪（漏字、数位错、没画图、看错条件……） |')
doc1.push('| 口头解释 | 请孩子说出「怎么想的」，原话记录 |')
doc1.push('| 提示后表现 | 提示什么、提示后能不能做对 |')
doc1.push('| 诊断结论 | 掌握 / 部分掌握 / 未掌握 / 待复测（结合同类验证题） |')
doc1.push('')
doc1.push(...renderPaper(cn))
doc1.push(...renderPaper(ma))
doc1.push('## 三、评分与结果解释', '')
doc1.push('分数只用于**初步筛查**；最重要的产出是「每个知识点处于什么状态」。', '')
doc1.push('| 分数段 | 初步判断 | 建议动作 |', '| --- | --- | --- |')
for (const r of SCORE_TABLE) doc1.push(`| ${r[0]} | ${r[1]} | ${r[2]} |`)
doc1.push('')
doc1.push('**诊断结论的判定口径**：')
doc1.push('- **已掌握**：独立完成 + 能口头说清理由 + 隔天复测仍对。')
doc1.push('- **部分掌握**：独立完成但说不清，或需提示后完成，或复测对错各一。')
doc1.push('- **未掌握**：未能完成；或独立、提示后均错；或隔天复测仍错。')
doc1.push('- **待复测**：只错一题且属于「偶发失误」表现，隔 1–3 天用同类题验证后再定。')
doc1.push('')
doc1.push('## 四、错误归因表（八类标签）', '')
doc1.push('> 不要直接标「粗心」。孩子说「粗心」时，要追问到底是哪一类：是没看清条件（R）、算错了（S），还是关系没理解（U）。', '')
doc1.push('| 代码 | 名称 | 典型表现 | 判别追问 | 家长处理 |', '| --- | --- | --- | --- | --- |')
for (const r of ERROR_TABLE) doc1.push(`| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} | ${r[4]} |`)
doc1.push('')
doc1.push('## 五、记录表模板', '')
doc1.push('可直接打印，或抄成表格：', '')
doc1.push('| ' + RECORD_COLS.join(' | ') + ' |', '| ' + RECORD_COLS.map(() => '---').join(' | ') + ' |')
doc1.push('| A1 | 示例：CN-WRD-001 常用字认读 | bàng/shài/xián | 独立完成 | 35 秒 | 把「衔」读成 xián 声调错 | 「衔着树枝就是嘴里咬着树枝」 | 提示声调后读对 | 部分掌握 |')
for (let i = 0; i < 5; i++) doc1.push('| ' + RECORD_COLS.map(() => ' ').join(' | ') + ' |')
doc1.push('')
doc1.push('## 附录：诊断卷题目—知识点索引', '')
doc1.push('| 题号 | 模块 | 知识点 | 分值 | 对应能力 | 归因代码 |', '| --- | --- | --- | --- | --- | --- |')
for (const p of [cn, ma]) {
  for (const it of p.items) {
    doc1.push(`| ${p.subject === 'chinese' ? '语' : '数'}·${it.no} | ${it.module} | ${it.kpId} ${esc(kp.get(it.kpId)?.name ?? '')} | ${it.points} | ${it.ability || ''} | ${it.errorCode || ''} |`)
  }
}
doc1.push('')
fs.writeFileSync(path.join(OUT, '01-初始诊断测试卷-V1.0.md'), doc1.join('\n'), 'utf8')

// ========== 02 知识点地图 ==========
const doc2 = []
const nameOf = (id) => {
  const p = kp.get(id)
  return p ? `${p.name}（${id}）` : id
}
doc2.push('# 二年级语文、数学完整知识点地图 V1.0', '')
doc2.push('> 数据源：`primary/src/content/grades/g2-t1/diagnosis/v1-map.json`（由 `design/v1-src/build-map.mjs` 从 115 个知识点目录、两份教学大纲与 61 节课程生成）。教材以人教版 2024 修订版二年级上册为主，标注「二下」「前置（一上）」「补齐」的条目表示不在系统现有 26+35 节课内。', '')
doc2.push('## 一、总览', '')
doc2.push('| 学科 | 领域 | 知识点数 | 能力要求 | 教学优先顺序 |', '| --- | --- | --- | --- | --- |')
for (const subj of ['chinese', 'math']) {
  for (const d of map.domains[subj]) {
    const pts = map.points.filter((p) => p.subject === subj && p.domain === d.name)
    doc2.push(`| ${subj === 'chinese' ? '语文' : '数学'} | ${d.no} ${d.name} | ${pts.length} | ${esc(d.desc)} | ${esc(d.priority)} |`)
  }
}
doc2.push('')
doc2.push('**图例**：能力层级为「认识 / 理解 / 运用 / 迁移」四档；语文按大纲 §8.2 二上等级映射（0 未接触→二下，1 初步接触→认识，2 正在掌握→理解，3 基本掌握→运用，4 熟练迁移→迁移）。重难点分为「重点」「难点」「重点·难点」。数学「状态」：已有 = 系统现有课程覆盖；补齐 = 经典版二上内容，系统内暂无对应课时，学校教材版本确认前诊断只作了解；二下 = 下一学期；衔接 = 一年级前置。', '')
for (const subj of ['chinese', 'math']) {
  doc2.push(`## ${subj === 'chinese' ? '二' : '三'}、${subj === 'chinese' ? '语文' : '数学'}知识点地图`, '')
  for (const d of map.domains[subj]) {
    const pts = map.points.filter((p) => p.subject === subj && p.domain === d.name)
    doc2.push(`### ${subj === 'chinese' ? '语' : '数'} ${d.no} ${d.name}（${pts.length} 点）`, '')
    doc2.push(`能力要求：${d.desc}。`, '')
    doc2.push('| 知识点 | 教材 | 能力 | 状态 | 前置知识 | 承载课时 | 重难点 | 常见错误 | 补救建议 |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const p of pts) {
      const pre = p.prerequisites.length ? p.prerequisites.map((x) => kp.get(x)?.name ?? x).join('、') : '—'
      const ch = p.chapters.length ? p.chapters.map((c) => `${c.title}（${c.id}）`).join('、') : '—'
      doc2.push(`| ${esc(p.name)}（${p.kpId}） | ${p.textbook} | ${p.ability} | ${p.status || '—'} | ${esc(pre)} | ${esc(ch)} | ${p.importance} | ${esc(p.commonError)} | ${esc(p.remedy)} |`)
    }
    doc2.push('')
  }
}
doc2.push('## 四、章节索引（课时 → 覆盖知识点）', '')
doc2.push('| 学科 | 课时 | 知识点 |', '| --- | --- | --- |')
const lessonOrder = { chinese: [], math: [] }
for (const p of map.points) {
  for (const c of p.chapters) {
    if (!lessonOrder[subjOf(c.id)].includes(c.id)) lessonOrder[subjOf(c.id)].push(c.id)
  }
}
function subjOf(id) { return id.startsWith('c') ? 'chinese' : 'math' }
for (const subj of ['chinese', 'math']) {
  const ids = new Set(Object.keys(JSON.parse(fs.readFileSync(path.join(PRIMARY, 'src/content/grades/g2-t1/diagnosis/lessons-kp.json'), 'utf8'))[subj]))
  for (const p of map.points) if (p.subject === subj) for (const c of p.chapters) ids.add(c.id)
  const list = [...ids].sort()
  for (const lid of list) {
    let l = lesson.get(lid)
    if (!l) {
      try { l = lessonFile(subj, lid) } catch { l = null }
    }
    const title = l?.title || lid
    const page = l?.page ? `第 ${l.page} 页` : (lid.startsWith('p-') ? '数学闯关卷' : '')
    const pts = map.points.filter((p) => p.chapters.some((c) => c.id === lid))
    doc2.push(`| ${subj === 'chinese' ? '语文' : '数学'} | ${title}（${lid}${page ? '，' + page : ''}） | ${pts.map((p) => `${p.name}（${p.kpId}）`).join('；')} |`)
  }
}
doc2.push('')
doc2.push('## 五、前置依赖关系', '')
doc2.push('箭头 A → B 表示「学 B 之前应先掌握 A」。同一领域内优先补齐前置；跨领域依赖已一并列出。', '')
for (const subj of ['chinese', 'math']) {
  doc2.push(`### ${subj === 'chinese' ? '语文' : '数学'}`, '')
  for (const d of map.domains[subj]) {
    const pts = map.points.filter((p) => p.subject === subj && p.domain === d.name)
    doc2.push(`**${d.name}**`, '')
    for (const p of pts) {
      if (!p.prerequisites.length) doc2.push(`- （起点）${p.name}（${p.kpId}）`)
      else doc2.push(`- ${p.prerequisites.map((x) => `${kp.get(x)?.name ?? x}（${x}）`).join(' + ')} → ${p.name}（${p.kpId}）`)
    }
    doc2.push('')
  }
}
doc2.push('## 六、教材版本与边界说明', '')
doc2.push('- **语文**：六域 54 点，全部来自 2024 修订版人教二上 8 个单元 + 语文园地。凡二上未涉及的写话/复述高阶能力标注「二下」，不作二上达标要求。')
doc2.push(`- **数学**：2025 新版人教二上系统课程为 26 节（分类、1–6 乘除、方向、厘米米、身体尺、7–9 乘除、复习与关联），另有 4 套闯关卷覆盖 100 以内加减法；大纲共列 63 点，其中 43 点「已有」（26 节课或 4 套试卷承载）、8 点「补齐」（${map.points.filter((p) => p.status === '补齐').map((p) => p.kpId).join('、')}：经典版二上的角、观察物体、认识时间、搭配、倍数、估算验算，系统内暂无讲解课）、10 点「二下」、2 点「衔接（一上）」。诊断卷标「经典版补齐」的题（MA-NUM-008 及 8 个补齐知识点对应的题）**在学校教材版本确认前只作了解，不计入薄弱项**。`)
doc2.push('- **不超前**：地图只用于定位与补漏，不要求二上孩子提前学二下内容；「迁移」层级通过变式题体现，而不是加难度、加题量。')
doc2.push('')
fs.writeFileSync(path.join(OUT, '02-知识点地图-V1.0.md'), doc2.join('\n'), 'utf8')

console.log('wrote docs:', fs.readdirSync(OUT).join(', '))
