// 独立逻辑测试：测评卷判分、动手题家长确认/待确认/重做语义（不依赖浏览器）。运行：node test-paper.mjs
import assert from 'node:assert/strict'
import {
  gradePaper,
  itemState,
  judgeQuestion,
  paperAnswerText,
  roundScore,
} from './src/paperGrading.ts'

const fill = { type: 'fill', q: '填一填', answers: [['3'], ['4']], score: 4, explain: '3 和 4' }
const choice = { type: 'choice', q: '选一选', options: ['A', 'B'], answer: 1, score: 6, explain: '选 B' }
const draw = { type: 'draw', q: '画一画', score: 10, explain: '家长确认' }
const paper = { id: 'p-test', subject: 'math' }
const items = [
  { q: fill, key: '0-0' },
  { q: choice, key: '0-1' },
  { q: draw, key: '0-2' },
]

// 1) 客观题：部分答对按空计分；答错进错题本
{
  const g = gradePaper(items, { '0-0': ['3', '5'], '0-1': 0 }, paper, 'g2-t1', 'full')
  assert.equal(g.score, 2)
  assert.equal(g.scoredTotal, 10)
  assert.equal(g.total, 20)
  assert.equal(g.newWrongs.length, 2)
  assert.equal(g.newWrongs[0].answer, '3、4')
  assert.equal(g.newWrongs[0].mine, '3、5')
  assert.equal(g.pendingConfirm + g.pendingRedo + g.pendingBlank, 1) // 没做的画图题算未开始
  assert.equal(g.newWrongs.some((w) => w.key === '0-2'), false, '动手题未开始不能进错题本')
  assert.equal(g.incomplete, true)
}

// 2) 孩子点「我做完了」但家长未确认：不判错、不计分、不进错题本，也不算已确认得分
{
  const ans = { '0-0': ['3', '4'], '0-1': 1, '0-2': 'done' }
  const g = gradePaper(items, ans, paper, 'g2-t1', 'full')
  assert.equal(g.score, 10)
  assert.equal(g.scoredTotal, 10, '待确认动手题不计入计分分母')
  assert.equal(g.total, 20)
  assert.equal(g.pendingConfirm, 1)
  assert.equal(g.newWrongs.length, 0, '待确认不是答错')
  assert.equal(g.incomplete, true)
  const item = items[2]
  assert.equal(itemState(item.q, 'done'), 'pending')
  assert.equal(judgeQuestion(item.q, 'done')[0], 0)
  assert.equal(paperAnswerText(item.q, 'done').includes('待家长确认'), true)
}

// 3) 家长确认后计分
{
  const ans = { '0-0': ['3', '4'], '0-1': 1, '0-2': 'confirmed' }
  const g = gradePaper(items, ans, paper, 'g2-t1', 'full')
  assert.equal(g.score, 20)
  assert.equal(g.scoredTotal, 20)
  assert.equal(g.pendingConfirm, 0)
  assert.equal(g.incomplete, false)
  assert.equal(g.newWrongs.length, 0)
}

// 4) 家长要求重做/未开始：不判错、不计分
for (const [value, state] of [['redo', 'redo'], [null, 'blank']]) {
  const g = gradePaper(items, { '0-0': ['3', '4'], '0-1': 1, '0-2': value }, paper, 'g2-t1', 'full')
  assert.equal(itemState(draw, value), state)
  assert.equal(g.score, 10)
  assert.equal(g.scoredTotal, 10)
  assert.equal(g.newWrongs.length, 0)
  assert.equal(g.incomplete, true)
  assert.equal(g.pendingConfirm, 0)
  assert.equal(state === 'redo' ? g.pendingRedo : g.pendingBlank, 1)
}

// 5) 错题重做：答对记 fixedKeys；待确认动手题既不固定也不算错
{
  const g = gradePaper(items, { '0-0': ['3', '4'], '0-1': 1, '0-2': 'done' }, paper, 'g2-t1', 'wrong')
  assert.deepEqual(g.fixedKeys, ['0-0', '0-1'])
  assert.equal(g.newWrongs.length, 0)
  assert.equal(g.pendingConfirm, 1)
}

// 6) 非整除部分得分：5 分 3 空，答对 1 空得 5/3，按两位小数显示不强制舍入到 0.5 分
{
  const fill3 = { type: 'fill', q: '三空题', answers: [['1'], ['2'], ['3']], score: 5, explain: '' }
  const g1 = gradePaper([{ q: fill3, key: '0-0' }], { '0-0': ['1', '', ''] }, paper, 'g2-t1', 'full')
  assert.equal(g1.score, 5 / 3)
  assert.equal(roundScore(g1.score), 1.67)
  const g2 = gradePaper([{ q: fill3, key: '0-0' }], { '0-0': ['1', '2', ''] }, paper, 'g2-t1', 'full')
  assert.equal(roundScore(g2.score), 3.33)
  assert.equal(g2.newWrongs.length, 1, '部分答对仍进入错题本')
  assert.equal(g2.scoredTotal, 5)
  // 5 分 5 空，答对 2 空得 2 分整，不出现浮点误差
  const fill5 = { type: 'fill', q: '五空题', answers: [['1'], ['2'], ['3'], ['4'], ['5']], score: 5, explain: '' }
  const g5 = gradePaper([{ q: fill5, key: '0-0' }], { '0-0': ['1', '2', '', '', ''] }, paper, 'g2-t1', 'full')
  assert.equal(roundScore(g5.score), 2)
}

console.log('test-paper: 全部通过')
