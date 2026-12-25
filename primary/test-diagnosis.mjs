// 独立逻辑测试：诊断层（掌握度/归因/复习调度/每日任务/旧备份兼容）。运行：node test-diagnosis.mjs
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
const d = await import('./src/diagnosis.ts')
let fail = 0
function ok(name, cond, extra = '') {
  if (cond) console.log('  ✓ ' + name)
  else {
    fail++
    console.log('  ✗ ' + name + (extra ? ' — ' + extra : ''))
  }
}

// 1) 本地日期
ok('localDate', d.localDate(new Date(2026, 11, 21)) === '2026-12-21')
ok('addDays 跨月', d.addDays('2026-12-30', 3) === '2027-01-02')
ok('diffDays', d.diffDays('2026-12-23', '2026-12-20') === 3)

// 2) 掌握度公式
const base = { score: 0, everTransferCorrect: false, touched: false }
let m = d.nextMastery(base, { correct: true, difficulty: 'basic', tags: { hinted: false, first: true, delayed: false, transfer: false } })
ok('首次基础答对 +12 → exposed', m.score === 12 && m.state === 'exposed', JSON.stringify(m))
m = d.nextMastery({ score: 80, everTransferCorrect: false, touched: true }, { correct: true, difficulty: 'transfer', tags: { hinted: false, first: true, delayed: true, transfer: true } })
ok('迁移+延迟答对增量 12*1.2*1*1.2*1.25=22 → 100 mastered', m.score === 100 && m.state === 'mastered' && m.everTransferCorrect)
m = d.nextMastery({ score: 95, everTransferCorrect: false, touched: true }, { correct: true, difficulty: 'basic', tags: { hinted: false, first: false, delayed: false, transfer: false } })
ok('未迁移过永不进入 mastered', m.state === 'proficient')
m = d.nextMastery({ score: 20, everTransferCorrect: false, touched: true }, { correct: false, difficulty: 'basic', tags: { hinted: false, first: true, delayed: false, transfer: false } })
ok('答错基础 −8', m.score === 12)
ok('提示后答对独立性打折', d.masteryDelta({ correct: true, difficulty: 'basic', tags: { hinted: true, first: true, delayed: false, transfer: false } }) === 7)
ok('分数下限 0', d.nextMastery({ score: 2, everTransferCorrect: false, touched: true }, { correct: false, difficulty: 'basic', tags: { hinted: false, first: true, delayed: false, transfer: false } }).score === 0)

// 2b) V1.3 证据驱动掌握度
{
  const ev = { independentQuestions: 2, independentDays: 2, independentTransfer: 1, correctQuestions: 2, totalAnswers: 2 }
  ok('证据：2题跨2天 → proficient', d.stateFromEvidence(72, ev, true, true) === 'proficient')
  ok('证据：分数≥90且独立迁移 → mastered', d.stateFromEvidence(95, ev, true, true) === 'mastered')
  ok('证据：单题重复高分不算基本掌握', d.stateFromEvidence(95, { ...ev, independentQuestions: 1, independentDays: 1 }, true, true) === 'learning')
  ok('证据：同一天刷两题不算跨天', d.stateFromEvidence(95, { ...ev, independentDays: 1 }, true, true) === 'learning')
  const hintedTransfer = d.nextMastery(
    { score: 80, everTransferCorrect: false, touched: true },
    { correct: true, difficulty: 'transfer', tags: { hinted: true, first: true, delayed: false, transfer: true } },
  )
  ok('提示后的迁移答对不记独立迁移', hintedTransfer.everTransferCorrect === false)
}

// 3) 归因决策树
const T = (o) => ({ hinted: false, first: true, delayed: false, transfer: false, ...o })
ok('延迟且上次对 → 记忆遗忘', d.classifyError({ subject: 'math', tier: 'basic', tags: T({ delayed: true }), prevState: 'proficient', lastCorrect: true }) === 'MEMORY_FADE')
ok('提示后仍错 → 方法不会', d.classifyError({ subject: 'chinese', tier: 'variant', tags: T({ hinted: true }), prevState: 'learning' }) === 'METHOD_GAP')
ok('审题漏看', d.classifyError({ subject: 'math', tier: 'basic', tags: T({}), prevState: 'proficient', readMiss: true }) === 'READ_MISS')
ok('迁移档且已基本掌握 → 迁移卡住', d.classifyError({ subject: 'chinese', tier: 'transfer', tags: T({}), prevState: 'proficient' }) === 'TRANSFER_BLOCK')
ok('基础档未接触 → 概念没懂', d.classifyError({ subject: 'math', tier: 'basic', tags: T({}), prevState: 'untouched' }) === 'CONCEPT_GAP')
ok('数学竖式错 → 算错抄错', d.classifyError({ subject: 'math', tier: 'variant', tags: T({}), prevState: 'proficient', calcCopy: true }) === 'CALC_COPY')
ok('语文造句错 → 表达不清', d.classifyError({ subject: 'chinese', tier: 'variant', tags: T({}), prevState: 'learning', expressWeak: true }) === 'EXPRESS_WEAK')
ok('兜底 → 习惯与速度', d.classifyError({ subject: 'math', tier: 'variant', tags: T({}), prevState: 'learning' }) === 'HABIT_SPEED')

// 4) 复习调度
ok('答错 → 明天重来 stage1', JSON.stringify(d.advanceReview({ stage: 3, dueDate: '2026-12-20' }, false, '2026-12-21')) === JSON.stringify({ stage: 1, dueDate: '2026-12-22' }))
ok('答对 stage1→2 (+3天)', JSON.stringify(d.advanceReview({ stage: 1, dueDate: '' }, true, '2026-12-21')) === JSON.stringify({ stage: 2, dueDate: '2026-12-24' }))
ok('答对 stage4→5 毕业', JSON.stringify(d.advanceReview({ stage: 4, dueDate: '' }, true, '2026-12-21')) === JSON.stringify({ stage: 5, dueDate: '' }))
ok('习惯与速度不进队列', d.applyAttributionToReview({ stage: 2, dueDate: '2026-12-22' }, 'HABIT_SPEED', '2026-12-21') === null)
ok('记忆遗忘回退一级', JSON.stringify(d.applyAttributionToReview({ stage: 3, dueDate: '2026-12-22' }, 'MEMORY_FADE', '2026-12-21')) === JSON.stringify({ stage: 2, dueDate: '2026-12-24' }))

// 5) 到期排序
const due = [
  { kpId: 'MA-NUM-001', subject: 'math', dueDate: '2026-12-21', overdueDays: 0, score: 20 },
  { kpId: 'CN-REA-004', subject: 'chinese', dueDate: '2026-12-19', overdueDays: 2, score: 60 },
  { kpId: 'MA-MUL-006', subject: 'math', dueDate: '2026-12-21', overdueDays: 0, score: 10 },
  { kpId: 'CN-WRD-001', subject: 'chinese', dueDate: '2026-12-21', overdueDays: 0, score: 10 },
]
const sorted = d.sortDue(due).map((x) => x.kpId)
ok('排序：逾期优先→分低→语文优先→ID', JSON.stringify(sorted) === JSON.stringify(['CN-REA-004', 'CN-WRD-001', 'MA-MUL-006', 'MA-NUM-001']), JSON.stringify(sorted))

// 6) 记录作答 → 掌握度/归因/复习/持久化
d.resetLayer()
const r1 = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-002', questionKey: 'q0', correct: false, difficulty: 'basic', estSec: 30, today: '2026-12-21', readMiss: true })
ok('首次答错 → exposed + READ_MISS + 复习 stage1', r1.mastery.state === 'exposed' && r1.errorTag === 'READ_MISS' && r1.review.stage === 1 && r1.review.dueDate === '2026-12-22', JSON.stringify(r1))
const r2 = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-002', questionKey: 'q1', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-22', reviewSessionId: 'rev-2026-12-22' })
ok('复习任务中答对（非首次、非延迟）→ 0.6 增量 + 复习推进', r2.mastery.score === Math.round(12 * 0.6) && r2.review && r2.review.stage === 2, JSON.stringify(r2))
const r3 = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-002', questionKey: 'q2', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-23', reviewSessionId: 'rev-2026-12-23' })
ok('上次答对且隔天 → delayed 加权 12*0.6*1.2', r3.mastery.score === Math.round(12 * 0.6) + Math.round(12 * 0.6 * 1.2), JSON.stringify(r3))
ok('首次答错分数不低于 0', r1.mastery.score === 0 && r1.mastery.state === 'exposed')
ok('写入 localStorage', JSON.parse(store.get('zj-primary-diag-v1')).answers.length === 3)
ok('allMastery 按年级过滤', d.allMastery('g2-t1').length === 1 && d.allMastery('g1-t1').length === 0)
ok('answersOf 按知识点过滤', d.answersOf('g2-t1', 'MA-NUM-002').length === 3)
ok('毕业：复习任务跨日答对 5 次 → stage5', (() => {
  d.resetLayer()
  const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']
  let last = null
  for (let i = 0; i < days.length; i++) last = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-MUL-006', questionKey: 'grad-' + i, correct: true, difficulty: 'basic', estSec: 30, today: days[i], reviewSessionId: 'rev-' + days[i] })
  return !!last.review && last.review.stage === 5 && last.review.dueDate === ''
})())

// 6a) 普通练习/同题重复/同日重复不推进复习
{
  d.resetLayer()
  const wrong = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p0', correct: false, difficulty: 'basic', estSec: 20, today: '2026-12-21', readMiss: true })
  ok('普通练习答错仍入队（明天复习）', wrong.review && wrong.review.stage === 1 && wrong.review.dueDate === '2026-12-22', JSON.stringify(wrong.review))

  const practice = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p1', correct: true, difficulty: 'basic', estSec: 20, today: '2026-12-22' })
  ok('普通练习答对不推进复习阶段', practice.review === undefined && d.reviewOf('g2-t1').find((r) => r.kpId === 'MA-NUM-003').stage === 1, JSON.stringify(practice.review))

  const session = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p2', correct: true, difficulty: 'basic', estSec: 20, today: '2026-12-22', reviewSessionId: 'rev-A' })
  ok('计划复习任务答对才推进（1→2）', session.review && session.review.stage === 2, JSON.stringify(session.review))

  const sameDay = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p3', correct: true, difficulty: 'basic', estSec: 20, today: '2026-12-22', reviewSessionId: 'rev-A' })
  ok('同日已有复习记录不再推进', sameDay.review === undefined && d.reviewOf('g2-t1').find((r) => r.kpId === 'MA-NUM-003').stage === 2)

  const repeatQ = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p2', correct: true, difficulty: 'basic', estSec: 20, today: '2026-12-23', reviewSessionId: 'rev-B' })
  ok('同题重复答对不算新证据、不推进', repeatQ.review === undefined && d.reviewOf('g2-t1').find((r) => r.kpId === 'MA-NUM-003').stage === 2)

  const freshQ = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-003', questionKey: 'p4', correct: true, difficulty: 'basic', estSec: 20, today: '2026-12-23', reviewSessionId: 'rev-C' })
  ok('跨日新题复习答对继续推进（2→3）', freshQ.review && freshQ.review.stage === 3, JSON.stringify(freshQ.review))
}

// 6a-2) 孩子自评不计入掌握证据；家长确认可计入
{
  d.resetLayer()
  const self = d.recordAnswer({ gradeId: 'g2-t1', subject: 'chinese', kpId: 'CN-EXP-001', questionKey: 'self-1', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-21', evaluator: 'child' })
  ok('孩子自评不改掌握度', self.mastery.touched === false && self.mastery.score === 0 && d.reviewOf('g2-t1').length === 0, JSON.stringify(self.mastery))
  ok('孩子自评不计入证据', d.evidenceOf(d.getLayer().answers, 'g2-t1', 'CN-EXP-001').totalAnswers === 0)
  const p1 = d.recordAnswer({ gradeId: 'g2-t1', subject: 'chinese', kpId: 'CN-EXP-001', questionKey: 'parent-1', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-21', evaluator: 'parent' })
  ok('家长确认计入掌握证据', p1.mastery.touched === true && p1.mastery.score > 0, JSON.stringify(p1.mastery))
}

// 6b) 同一道题反复做对不再抬高掌握分；提示后迁移不写 everTransferCorrect
{
  d.resetLayer()
  for (let i = 0; i < 6; i++) {
    d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-NUM-002', questionKey: 'same-q', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-21' })
  }
  const rep = d.getMastery('g2-t1', 'MA-NUM-002')
  ok('同一题反复做对只加一次分', rep.score === 12 && rep.state === 'exposed', JSON.stringify(rep))

  d.resetLayer()
  const ht = d.recordAnswer({
    gradeId: 'g2-t1', subject: 'math', kpId: 'MA-MUL-006', questionKey: 't1',
    correct: true, difficulty: 'transfer', estSec: 30, today: '2026-12-21',
    tags: { hinted: true, transfer: true },
  })
  ok('提示后的迁移答对不算独立迁移（recordAnswer）', ht.mastery.everTransferCorrect === false)

  d.resetLayer()
  d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-MUL-006', questionKey: 'q1', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-21' })
  const second = d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-MUL-006', questionKey: 'q2', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-22' })
  const ev2 = d.evidenceOf(d.getLayer().answers, 'g2-t1', 'MA-MUL-006')
  ok('跨天两题：证据计数为 2 题 2 天', ev2.independentQuestions === 2 && ev2.independentDays === 2, JSON.stringify(ev2))
  ok('跨天两题但分数未到 70 → 仍为 learning/exposed', second.mastery.state !== 'proficient' && second.mastery.state !== 'mastered', second.mastery.state)
}

// 7) 每日任务：到期优先、预算 15–20 分钟、语文权重
d.resetLayer()
const catalog = [
  { kpId: 'CN-REA-004', subject: 'chinese', name: '提取信息' },
  { kpId: 'MA-NUM-002', subject: 'math', name: '100以内数' },
  { kpId: 'CN-WRD-001', subject: 'chinese', name: '生字认读' },
]
const profile = { gradeId: 'g2-t1', syncLesson: { chinese: 'c01', math: 'm01' }, subjectWeight: { chinese: 1.5, math: 1 }, dailyBudgetSec: 1080, weeklyReports: [] }
const plan = [{ kpId: 'MA-NUM-002', gradeId: 'g2-t1', subject: 'math', stage: 1, dueDate: '2026-12-21', lastCorrectDate: '2026-12-20', overdue: false }]
const masteries = {}
const daily = d.buildDailyPlan({ gradeId: 'g2-t1', today: '2026-12-21', profile, mastery: masteries, plan, catalog, syncLesson: profile.syncLesson })
ok('到期任务排第一', daily.tasks[0].track === 'review' && daily.tasks[0].kpId === 'MA-NUM-002')
ok('总时长在 15–20 分钟', daily.totalSec >= 900 && daily.totalSec <= 1200, String(daily.totalSec))
ok('补漏语文优先', daily.tasks.filter((t) => t.track === 'gap').every((t) => t.subject === 'chinese'))
ok('含同步任务', daily.tasks.some((t) => t.track === 'sync'))

// 8) 备份兼容：旧备份（无 diagnosis）仍可导入；diagnosis 清洗
const p = await import('./src/progress.ts')
const oldBackup = JSON.stringify({ format: 'zj-primary-progress', version: 2, exportedAt: '2026-12-20T00:00:00Z', records: { m01: { hands: true, done: true, score: 3 } }, wrong: [] })
ok('旧备份 preview 通过', p.previewRecs(oldBackup).records === 1)
p.importRecs(oldBackup)
ok('旧备份导入成功', p.getRec('m01').done === true)
const dirty = { answers: [{ kpId: 'bad', correct: true }, { kpId: 'CN-REA-004', subject: 'chinese', correct: true, difficulty: 'basic', at: '2026-12-21', tags: {} }], mastery: { x: { kpId: 'MA-NUM-002', score: 120, gradeId: 'g2-t1' } }, reviewPlan: [{ kpId: 'MA-NUM-002', subject: 'math', dueDate: '2026-99-99' }], profile: {} }
const cleaned = d.cleanLayer(dirty)
ok('清洗非法作答', cleaned.answers.length === 1)
ok('清洗 mastery 上限 100', cleaned.mastery['g2-t1|MA-NUM-002'].score === 100)
ok('清洗非法 dueDate', cleaned.reviewPlan.length === 0)
ok('周报中性统计', (() => { d.resetLayer(); d.recordAnswer({ gradeId: 'g2-t1', subject: 'chinese', kpId: 'CN-REA-004', correct: true, difficulty: 'basic', estSec: 60, today: '2026-12-21', at: '2026-12-21T09:00:00.000Z' }); const w = d.buildWeeklyReport('g2-t1', '2026-12-21', catalog); return w.totals.chinese === 1 && w.totals.math === 0 && w.byState.untouched === 2 && w.byState.exposed === 1 })())

function throws2(name, fn, part) {
  try { fn(); fail++; console.log('  ✗ ' + name + ' — 未抛错') }
  catch (e) { ok(name, String(e.message).includes(part), '实际：' + e.message) }
}

// 9) 备份导出/导入包含诊断层（v3），旧备份 v2 仍可导入且不清空诊断层
d.resetLayer()
d.recordAnswer({ gradeId: 'g2-t1', subject: 'math', kpId: 'MA-MUL-006', correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-21' })
const raw3 = p.exportRecs()
const parsed3 = JSON.parse(raw3)
ok('导出 v3 含 diagnosis', parsed3.version === 3 && parsed3.diagnosis && parsed3.diagnosis.answers.length === 1)
d.resetLayer()
ok('清空诊断层', d.getLayer().answers.length === 0)
p.importRecs(raw3)
ok('导入恢复诊断层', d.getLayer().answers.length === 1 && d.getMastery('g2-t1', 'MA-MUL-006')?.score === 12)
const raw2 = JSON.stringify({ format: 'zj-primary-progress', version: 2, exportedAt: '2026-12-20T00:00:00Z', records: { m01: { done: true } }, wrong: [] })
ok('v2 旧备份预览通过', p.previewRecs(raw2).records === 1)
p.importRecs(raw2)
ok('v2 导入不清空诊断层', d.getLayer().answers.length === 1)
throws2('含非法诊断结构被拒', () => p.previewRecs(JSON.stringify({ format: 'zj-primary-progress', version: 3, records: { m01: {} }, diagnosis: [] })), '诊断数据格式不对')

console.log(fail === 0 ? '\n结果：通过 ✓（0 失败）' : `\n结果：未通过 ✗（${fail} 失败）`)
if (fail) process.exit(1)
