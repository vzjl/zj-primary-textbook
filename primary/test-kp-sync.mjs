// 独立逻辑测试：知识点映射与同步掌握度隔离。运行：node test-kp-sync.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}

const { kpInLessons } = await import('./src/kpSync.ts')
const v1 = await import('./src/v1Diag.ts')
const diag = await import('./src/diagnosis.ts')

const diagnosisDir = path.join(here, 'src/content/grades/g2-t1/diagnosis')
const lessonsKp = JSON.parse(fs.readFileSync(path.join(diagnosisDir, 'lessons-kp.json'), 'utf8'))
const v1Map = JSON.parse(fs.readFileSync(path.join(diagnosisDir, 'v1-map.json'), 'utf8'))
const kpCatalog = new Set(
  JSON.parse(fs.readFileSync(path.join(diagnosisDir, 'kp-catalog.json'), 'utf8')).points.map((k) => k.kpId),
)

// 1) 所有课时映射里的知识点都存在；补充点（数学）确实不在课时映射中
const mapped = new Set([...Object.values(lessonsKp.chinese).flat(), ...Object.values(lessonsKp.math).flat()])
for (const id of mapped) assert.equal(kpCatalog.has(id), true, `映射了不存在的知识点 ${id}`)
const mathSupplement = v1Map.points.filter((p) => p.subject === 'math' && p.track === 'supplement')
assert.ok(mathSupplement.length > 0, '应有数学补充知识点')
for (const p of mathSupplement) assert.equal(kpInLessons(p.kpId), false, `补充点 ${p.kpId} 不应映射到同步课时`)

// 2) 课时检测题引用的 kpId 必须在课时映射内（否则会静默丢失同步证据）
const contentRoot = path.join(here, 'src/content/grades/g2-t1')
for (const subject of ['math', 'chinese']) {
  for (const file of fs.readdirSync(path.join(contentRoot, subject))) {
    const lesson = JSON.parse(fs.readFileSync(path.join(contentRoot, subject, file), 'utf8'))
    for (const q of lesson.quiz || []) {
      if (q.kpId) assert.equal(kpInLessons(q.kpId), true, `${lesson.id} 检测题引用了未映射知识点 ${q.kpId}`)
    }
  }
}

// 3) V1 初诊卷：已映射题进入同步轨道；补充点进入独立的 supplement 轨道（保留掌握度/作答/复习），不进入同步统计
const mappedKp = Object.values(lessonsKp.math).flat()[0]
const supplementKp = mathSupplement[0].kpId
const baseRec = {
  paperId: 'v1-math', itemId: 'i-mapped', no: '1', module: 'A', kpId: mappedKp,
  at: '2026-12-28T02:00:00.000Z', firstAnswer: '57', correctAnswer: '57', got: 2, points: 2,
  independent: true, hintCount: 0, elapsedSec: 30, conclusion: '掌握', phase: 'initial', difficulty: 'basic',
}
const supRec = { ...baseRec, itemId: 'i-sup', no: '2', kpId: supplementKp }
v1.recordV1Run({
  id: 'run-sync-test', paperId: 'v1-math', subject: 'math', gradeId: 'g2-t1', at: '2026-12-28T02:00:00.000Z',
  phase: 'initial', total: 4, max: 4, modules: [{ id: 'A', name: '数的认识与数位', got: 4, max: 4 }],
  items: [baseRec, supRec],
})
const layer = diag.getLayer()
const masteryKeys = Object.keys(layer.mastery)
assert.equal(masteryKeys.includes(`g2-t1|${mappedKp}`), true, '映射知识点应写入掌握度')
assert.equal(masteryKeys.includes(`g2-t1|${supplementKp}`), false, '补充知识点不得进入同步掌握度')
assert.equal(layer.answers.some((a) => a.kpId === supplementKp), false, '补充知识点不得进入同步作答记录')
assert.equal(layer.reviewPlan.some((r) => r.kpId === supplementKp), false, '补充知识点不得进入同步复习队列')
assert.equal(!!layer.supplement, true, '应有独立补充轨道')
assert.equal(layer.supplement.mastery[`g2-t1|${supplementKp}`]?.kpId, supplementKp, '补充点应有独立掌握度')
assert.equal(layer.supplement.answers.some((a) => a.kpId === supplementKp), true, '补充点应有独立作答记录')
assert.equal(layer.supplement.answers.some((a) => a.kpId === mappedKp), false, '同步点不得混入补充轨道')
const saved = v1.getV1()
assert.equal(saved.runs[0].items.length, 2, 'V1 卷面结果本身仍保留补充点记录')

// 4) 任意调用方直接写补充点：统一由 recordAnswer 分流，不写入同步掌握度/作答/复习
{
  diag.resetLayer()
  const r = diag.recordAnswer({
    gradeId: 'g2-t1', subject: 'math', kpId: supplementKp, questionKey: 'sup-wrong-1',
    correct: false, difficulty: 'basic', estSec: 30, today: '2026-12-28',
  })
  assert.equal(r.mastery.kpId, supplementKp)
  const l = diag.getLayer()
  assert.equal(diag.getMastery('g2-t1', supplementKp), undefined, 'getMastery 只返回同步掌握度')
  assert.equal(diag.allMastery('g2-t1').some((m) => m.kpId === supplementKp), false)
  assert.equal(l.answers.some((a) => a.kpId === supplementKp), false, '存入补充轨道，不得写入同步作答')
  assert.equal(l.reviewPlan.some((p) => p.kpId === supplementKp), false, '存入补充轨道，不得写入同步复习')
  assert.equal(l.supplement.answers.some((a) => a.kpId === supplementKp), true)
  assert.equal(l.supplement.reviewPlan.some((p) => p.kpId === supplementKp), true, '补充点也有独立复习计划')
  assert.equal(l.supplement.mastery[`g2-t1|${supplementKp}`]?.touched, true)
  // 同步周报只读同步轨道：补充轨道里的错题不应出现在同步作答/复习里
  assert.equal(diag.answersOf('g2-t1').some((a) => a.kpId === supplementKp), false)
  assert.equal(diag.reviewOf('g2-t1').some((p) => p.kpId === supplementKp), false)
  // D0 开放题自评（evaluator=child）与九步教学走同一写入边界：补充点仍只进 supplement，不写同步作答
  const cnSup = 'CN-REA-008'
  assert.equal(kpInLessons(cnSup), false, '测试前提：CN-REA-008 是未映射补充点')
  diag.recordAnswer({
    gradeId: 'g2-t1', subject: 'chinese', kpId: cnSup, questionKey: 'd0-open-self', correct: true,
    difficulty: 'basic', estSec: 30, today: '2026-12-28', evaluator: 'child',
  })
  const before = diag.getLayer()
  assert.equal(before.answers.some((a) => a.kpId === cnSup), false, 'D0 自评补充点不得进入同步作答')
  assert.equal(before.mastery[`g2-t1|${cnSup}`], undefined, 'D0 自评补充点不得进入同步掌握度')
  assert.equal(before.supplement.answers.some((a) => a.kpId === cnSup && a.evaluator === 'child'), true)
}

// 5) 旧数据兼容：旧版把补充点混在顶层的记录，清洗时迁到 supplement；新备份导出/导入双轨保留
{
  const legacy = {
    answers: [
      { kpId: mappedKp, subject: 'math', correct: true, difficulty: 'basic', at: '2026-12-28T02:00:00.000Z', tags: {} },
      { kpId: supplementKp, subject: 'math', correct: true, difficulty: 'basic', at: '2026-12-28T02:00:00.000Z', tags: {} },
    ],
    mastery: {
      [`g2-t1|${mappedKp}`]: { kpId: mappedKp, gradeId: 'g2-t1', score: 30, state: 'exposed', everTransferCorrect: false, touched: true, updatedAt: '2026-12-28T02:00:00.000Z' },
      [`g2-t1|${supplementKp}`]: { kpId: supplementKp, gradeId: 'g2-t1', score: 30, state: 'exposed', everTransferCorrect: false, touched: true, updatedAt: '2026-12-28T02:00:00.000Z' },
    },
    reviewPlan: [],
    profile: {},
  }
  const cleaned = diag.cleanLayer(legacy)
  assert.equal(!!cleaned.mastery[`g2-t1|${mappedKp}`], true)
  assert.equal(!!cleaned.mastery[`g2-t1|${supplementKp}`], false, '旧数据清洗后同步层不再含补充点')
  assert.equal(!!cleaned.supplement.mastery[`g2-t1|${supplementKp}`], true, '旧补充点迁入 supplement 不丢弃')
  assert.equal(cleaned.answers.some((a) => a.kpId === supplementKp), false)
  assert.equal(cleaned.supplement.answers.some((a) => a.kpId === supplementKp), true)
}

// 6) 备份导出/导入：补充轨道完整往返，且不污染同步层；只有补充数据的诊断也算有效数据
{
  diag.resetLayer()
  diag.recordAnswer({
    gradeId: 'g2-t1', subject: 'math', kpId: supplementKp, questionKey: 'sup-backup-1',
    correct: false, difficulty: 'basic', estSec: 30, today: '2026-12-28',
  })
  diag.recordAnswer({
    gradeId: 'g2-t1', subject: 'math', kpId: mappedKp, questionKey: 'sync-backup-1',
    correct: true, difficulty: 'basic', estSec: 30, today: '2026-12-28',
  })
  const prog = await import('./src/progress.ts')
  const raw = prog.exportRecs()
  assert.equal(JSON.parse(raw).diagnosis.supplement.answers.length, 1)
  diag.resetLayer()
  prog.importRecs(raw)
  const l = diag.getLayer()
  assert.equal(l.answers.some((a) => a.kpId === supplementKp), false, '导入后同步作答不含补充点')
  assert.equal(l.answers.some((a) => a.kpId === mappedKp), true)
  assert.equal(l.supplement.answers.some((a) => a.kpId === supplementKp), true, '导入后补充轨道完整还原')
  assert.equal(l.supplement.mastery[`g2-t1|${supplementKp}`]?.touched, true)
  assert.equal(l.supplement.reviewPlan.some((p) => p.kpId === supplementKp), true)
  assert.equal(l.supplement.answers.some((a) => a.kpId === mappedKp), false, '补充轨道不含同步点')
  // 只有补充数据、没有普通课时记录：previewRecs 应通过（不误判为空备份）
  const supOnly = {
    format: 'zj-primary-progress', version: 3, exportedAt: new Date().toISOString(),
    records: {}, wrong: [], diagnosis: { answers: [], mastery: {}, reviewPlan: [], profile: {}, supplement: JSON.parse(raw).diagnosis.supplement },
  }
  const info = prog.previewRecs(JSON.stringify(supOnly))
  assert.equal(info.records, 0)
  // 只有非法 supplement 结构、没有任何有效数据时，按空备份拒绝
  const badSup = { ...supOnly, diagnosis: { ...supOnly.diagnosis, supplement: { answers: 'x', mastery: [], reviewPlan: {} } } }
  assert.throws(() => prog.previewRecs(JSON.stringify(badSup)), /没有学习进度记录/)
}

console.log('test-kp-sync: 全部通过')
