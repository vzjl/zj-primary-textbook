// 独立逻辑测试：数学实验室 8 个实验的状态机（已体验 / 已检测 / 已迁移）与备份校验。运行：node test-mathlab.mjs
import assert from 'node:assert/strict'
import {
  markLabUnit, mergeLabLevel, labSummary, LAB_LEVEL_NAME,
  isIndependentCorrect, isReviewIndependentPass,
} from './src/mathlabModel.ts'

const empty = { units: {}, measures: { zha: 12, bu: 50, jiao: 20 } }
const units = ['1', '2', '3', '4', '5', '6', '7', '8']

// 1) 8 个实验都遵循 practiced → checked → migrated，且互不干扰
let state = empty
for (const id of units) {
  state = markLabUnit(state, id, 'practiced')
  assert.equal(state.units[id], 'practiced')
  const same = markLabUnit(state, id, 'checked')
  assert.equal(same.units[id], 'checked')
  const again = markLabUnit(same, id, 'practiced')
  assert.equal(again, null, '不能从已检测退回已体验')
  const migrated = markLabUnit(same, id, 'migrated')
  assert.equal(migrated.units[id], 'migrated')
  assert.equal(markLabUnit(migrated, id, 'checked'), null, '已迁移不能降级')
  state = migrated
}
const summary = labSummary(state)
assert.equal(summary.migrated, 8)
assert.equal(summary.completed, 8)
assert.equal(summary.practiced, 0)
assert.equal(summary.total, 8)
assert.equal(LAB_LEVEL_NAME.migrated, '已迁移')

// 2) 只点操作（practiced）不算已检测；checked 后再 migrated 计入 completed
{
  const a = markLabUnit(empty, '2', 'practiced')
  const s1 = labSummary(a)
  assert.equal(s1.practiced, 1)
  assert.equal(s1.completed, 0)
  const b = markLabUnit(a, '2', 'checked')
  assert.equal(labSummary(b).completed, 1)
  const c = markLabUnit(b, '2', 'migrated')
  assert.equal(labSummary(c).completed, 1)
  assert.equal(labSummary(c).migrated, 1)
}

// 3) 嵌套对象不可变：不改原状态
{
  const a = { units: { 1: 'practiced' }, measures: { zha: 12, bu: 50, jiao: 20 } }
  const b = markLabUnit(a, '1', 'checked')
  assert.equal(a.units['1'], 'practiced')
  assert.notEqual(b, a)
  assert.equal(b.measures, a.measures)
}

// 4) merge 优先级
assert.equal(mergeLabLevel(undefined, 'practiced'), 'practiced')
assert.equal(mergeLabLevel('practiced', 'practiced'), null)
assert.equal(mergeLabLevel('practiced', 'checked'), 'checked')
assert.equal(mergeLabLevel('checked', 'practiced'), null)
assert.equal(mergeLabLevel('migrated', 'checked'), null)

// 4b) 独立检测判据：首答正确才算 checked；首答错误后提示/重试答对不算
assert.equal(isIndependentCorrect(0, true), true, '第一次尝试答对应独立通过')
assert.equal(isIndependentCorrect(1, true), false, '提示后答对不算独立通过')
assert.equal(isIndependentCorrect(0, false), false)
const answers = [0, 1, 0, 0]
assert.equal(isReviewIndependentPass({ 0: 0, 1: 1, 2: 0, 3: 0 }, answers, 4), true)
assert.equal(isReviewIndependentPass({ 0: 1, 1: 1, 2: 0, 3: 0 }, answers, 4), false, '首答错误不能通过复选补成独立通过')
assert.equal(isReviewIndependentPass({ 0: 0, 1: 1, 2: 0, 3: 0 }, answers, 4), true)
assert.equal(isReviewIndependentPass({ 0: 0, 1: 1, 2: 0 }, answers, 4), false, '未答完 4 题不能通过')

// 5) 进度层：保存/读取/备份保留三态与自定义测量值
const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
}
const p = await import('./src/progress.ts')
p.saveMathLab({ units: { 1: 'practiced', 2: 'checked', 3: 'migrated' }, measures: { zha: 13.5, bu: 48, jiao: 21 } })
const got = p.getMathLab()
assert.equal(got.units['1'], 'practiced')
assert.equal(got.units['3'], 'migrated')
const backup = JSON.parse(p.exportRecs())
assert.equal(backup.mathlab.units['3'], 'migrated')
p.resetMathLab()
p.importRecs(JSON.stringify(backup))
assert.equal(p.getMathLab().units['2'], 'checked')
assert.equal(p.getMathLab().units['3'], 'migrated')

console.log('test-mathlab: 全部通过')
