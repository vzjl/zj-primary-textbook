import assert from 'node:assert/strict'
import { createFlow, chooseOption, summarize } from './src/quizFlow.ts'

// 1) 首次答对
{
  const flow = createFlow(2)
  const r1 = chooseOption(flow, 0, 1, 1)
  assert.equal(r1.outcome, 'first')
  assert.equal(r1.justSolved, true)
  assert.equal(r1.complete, false)
  const r2 = chooseOption(r1.flow, 1, 0, 2)
  assert.equal(r2.showHint, true)
  assert.equal(r2.justSolved, false)
  assert.equal(r2.summary.first, 1)
  const r3 = chooseOption(r2.flow, 1, 2, 2)
  assert.equal(r3.outcome, 'hinted')
  assert.equal(r3.complete, true)
  assert.equal(r3.summary.first, 1)
  assert.equal(r3.summary.hinted, 1)
  assert.equal(r3.summary.missed, 0)
}

// 2) 两次都错 → 揭示答案（missed）
{
  const flow = createFlow(1)
  const r1 = chooseOption(flow, 0, 0, 2)
  assert.equal(r1.showHint, true)
  const r2 = chooseOption(r1.flow, 0, 1, 2)
  assert.equal(r2.outcome, 'missed')
  assert.equal(r2.justSolved, true)
  assert.equal(r2.complete, true)
  assert.equal(r2.summary.missed, 1)
}

// 3) 已完成的题不再响应；重复点同一个错误选项不消耗第二次机会
{
  const flow = createFlow(1)
  const r1 = chooseOption(flow, 0, 0, 2)
  const again = chooseOption(r1.flow, 0, 0, 2)
  assert.equal(again.showHint, true)
  assert.equal(again.flow.items[0].wrong.length, 1)
  const r2 = chooseOption(again.flow, 0, 1, 2)
  const locked = chooseOption(r2.flow, 0, 0, 2)
  assert.equal(locked.justSolved, false)
  assert.equal(locked.outcome, undefined)
  assert.equal(summarize(locked.flow).missed, 1)
}

console.log('test-quiz-flow: 全部通过')
